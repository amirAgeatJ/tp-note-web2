import "dotenv/config";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import type { Participant } from "./types";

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
