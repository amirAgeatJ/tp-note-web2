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

const participants = new Map<string, Participant>();

function pseudoPris(pseudo: string): boolean {
  for (const p of participants.values()) {
    if (p.pseudo === pseudo) return true;
  }
  return false;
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

  socket.on("disconnect", () => {
    participants.delete(socket.id);
    console.log("Déconnecté :", pseudo, socket.id);
  });
});
