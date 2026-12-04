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
let pollIdCounter = 0;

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
  });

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
    ack({ ok: true, poll });
  });

  socket.on("disconnect", () => {
    console.log("Admin déconnecté :", socket.id);
  });
});
