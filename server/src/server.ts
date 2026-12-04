import "dotenv/config";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import type { Participant, Poll } from "./types";

const app = express();
app.use(cors({ origin: "*" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const PORT = Number(process.env.PORT) || 4000;
const server = app.listen(PORT, () => {
  console.log(`Serveur HTTP sur http://localhost:${PORT}`);
});

const io = new Server(server, {
  cors: { origin: "*" },
});

const ROOMS = ["Salle A", "Salle B", "Salle C"];

const participants = new Map<string, Participant>();
const openPolls = new Map<string, Poll>();
const pollVotes = new Map<number, Record<string, number>>();
const pollVoters = new Map<number, Set<string>>();
let pollIdCounter = 0;

function resultats(poll: Poll): Record<string, number> {
  return pollVotes.get(poll.id) ?? Object.fromEntries(poll.choices.map((c) => [c, 0]));
}

function pseudoPris(pseudo: string): boolean {
  for (const p of participants.values()) {
    if (p.pseudo === pseudo) return true;
  }
  return false;
}

function presents(room: string): string[] {
  const list: string[] = [];
  for (const p of participants.values()) {
    if (p.room === room) list.push(p.pseudo);
  }
  return list;
}

function diffuserPresents(room: string) {
  io.to(room).emit("room:presence", presents(room));
}

io.use((socket, next) => {
  const pseudo = socket.handshake.auth.pseudo;
  if (typeof pseudo !== "string" || pseudo.trim() === "") {
    return next(new Error("Pseudo requis"));
  }
  if (pseudoPris(pseudo)) {
    return next(new Error("Pseudo déjà pris"));
  }
  socket.data.pseudo = pseudo;
  next();
});

io.on("connection", (socket) => {
  const pseudo = socket.data.pseudo as string;
  participants.set(socket.id, { pseudo, room: null });
  console.log("Connecté :", pseudo, socket.id);

  socket.emit("rooms:list", ROOMS);

  socket.on("room:join", (room: string) => {
    if (!ROOMS.includes(room)) return;
    const participant = participants.get(socket.id);
    if (!participant) return;
    const ancienneSalle = participant.room;
    if (ancienneSalle) socket.leave(ancienneSalle);
    socket.join(room);
    participant.room = room;
    socket.emit("room:joined", room);
    diffuserPresents(room);
    if (ancienneSalle && ancienneSalle !== room) diffuserPresents(ancienneSalle);

    const poll = openPolls.get(room);
    if (poll) socket.emit("poll:opened", { poll, results: resultats(poll) });
  });

  socket.on(
    "vote",
    (input: { pollId?: unknown; choice?: unknown }, ack: (res: { ok: boolean; reason?: string }) => void) => {
      const participant = participants.get(socket.id);
      if (!participant) {
        ack({ ok: false, reason: "Participant inconnu" });
        return;
      }

      const poll = [...openPolls.values()].find((p) => p.id === input.pollId);
      if (!poll) {
        ack({ ok: false, reason: "Sondage clos" });
        return;
      }
      if (participant.room !== poll.room) {
        ack({ ok: false, reason: "Vous n'êtes pas dans cette salle" });
        return;
      }
      const choice = input.choice;
      if (typeof choice !== "string" || !poll.choices.includes(choice)) {
        ack({ ok: false, reason: "Choix inconnu" });
        return;
      }
      const voters = pollVoters.get(poll.id) ?? new Set<string>();
      if (voters.has(participant.pseudo)) {
        ack({ ok: false, reason: "Vous avez déjà voté" });
        return;
      }
      voters.add(participant.pseudo);
      pollVoters.set(poll.id, voters);

      const counts = pollVotes.get(poll.id) ?? {};
      counts[choice] = (counts[choice] ?? 0) + 1;
      pollVotes.set(poll.id, counts);

      io.to(poll.room).emit("poll:results", { pollId: poll.id, results: counts });
      admin.emit("poll:results", { pollId: poll.id, room: poll.room, results: counts });

      ack({ ok: true });
    }
  );

  socket.on("disconnect", () => {
    const participant = participants.get(socket.id);
    participants.delete(socket.id);
    console.log("Déconnecté :", pseudo, socket.id);
    if (participant?.room) diffuserPresents(participant.room);
  });
});

const admin = io.of("/admin");

admin.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (token !== process.env.ADMIN_TOKEN) {
    return next(new Error("Token invalide"));
  }
  next();
});

type OuvrirSondageInput = { room?: unknown; question?: unknown; choices?: unknown };
type OuvrirSondageResponse = { ok: boolean; poll?: Poll; reason?: string };

admin.on("connection", (socket) => {
  console.log("Admin connecté :", socket.id);

  socket.emit("rooms:list", ROOMS);

  socket.on("poll:open", (input: OuvrirSondageInput, ack: (res: OuvrirSondageResponse) => void) => {
    const { room, question, choices } = input;

    if (typeof room !== "string" || !ROOMS.includes(room)) {
      ack({ ok: false, reason: "Salle inconnue" });
      return;
    }
    if (openPolls.has(room)) {
      ack({ ok: false, reason: "Un sondage est déjà ouvert dans cette salle" });
      return;
    }
    if (typeof question !== "string" || question.trim() === "") {
      ack({ ok: false, reason: "Question requise" });
      return;
    }
    if (
      !Array.isArray(choices) ||
      choices.length < 2 ||
      choices.length > 4 ||
      choices.some((c) => typeof c !== "string" || c.trim() === "")
    ) {
      ack({ ok: false, reason: "Il faut entre 2 et 4 choix" });
      return;
    }

    const poll: Poll = {
      id: ++pollIdCounter,
      room,
      question: question.trim(),
      choices: (choices as string[]).map((c) => c.trim()),
      open: true,
    };
    openPolls.set(room, poll);
    pollVotes.set(poll.id, Object.fromEntries(poll.choices.map((c) => [c, 0])));
    io.to(room).emit("poll:opened", { poll, results: resultats(poll) });
    ack({ ok: true, poll });
  });

  socket.on("poll:close", (input: { room?: unknown }, ack: (res: { ok: boolean; reason?: string }) => void) => {
    const room = input?.room;
    if (typeof room !== "string") {
      ack({ ok: false, reason: "Salle invalide" });
      return;
    }
    const poll = openPolls.get(room);
    if (!poll) {
      ack({ ok: false, reason: "Aucun sondage ouvert dans cette salle" });
      return;
    }
    poll.open = false;
    openPolls.delete(room);
    io.to(room).emit("poll:closed", { poll, results: resultats(poll) });
    ack({ ok: true });
  });

  socket.on("disconnect", () => {
    console.log("Admin déconnecté :", socket.id);
  });
});
