const socket = io(SERVER_URL);
const statusEl = document.querySelector("#status");

socket.on("connect", () => {
  statusEl.textContent = "connecté";
  statusEl.className = "status ok";
});

socket.on("disconnect", () => {
  statusEl.textContent = "déconnecté";
  statusEl.className = "status ko";
});
