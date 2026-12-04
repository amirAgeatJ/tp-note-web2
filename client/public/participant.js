const statusEl = document.querySelector("#status");
const form = document.querySelector("#pseudo-form");
const input = document.querySelector("#pseudo-input");
const errorEl = document.querySelector("#pseudo-error");
const okEl = document.querySelector("#pseudo-ok");
const pseudoValueEl = document.querySelector("#pseudo-value");

let socket = null;

function connecter(pseudo) {
  if (socket) socket.disconnect();

  socket = io(SERVER_URL, { auth: { pseudo } });

  socket.on("connect", () => {
    statusEl.textContent = "connecté";
    statusEl.className = "status ok";
    errorEl.textContent = "";
    form.style.display = "none";
    okEl.style.display = "block";
    pseudoValueEl.textContent = pseudo;
  });

  socket.on("connect_error", (err) => {
    statusEl.textContent = "déconnecté";
    statusEl.className = "status ko";
    errorEl.textContent = err.message;
  });

  socket.on("disconnect", () => {
    statusEl.textContent = "déconnecté";
    statusEl.className = "status ko";
    form.style.display = "block";
    okEl.style.display = "none";
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  connecter(input.value.trim());
});
