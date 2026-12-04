import "dotenv/config";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";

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

io.on("connection", (socket) => {
  console.log("Connecté :", socket.id);

  socket.on("disconnect", () => {
    console.log("Déconnecté :", socket.id);
  });
});
