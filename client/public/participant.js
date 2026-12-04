const statusEl = document.querySelector("#status");
const form = document.querySelector("#pseudo-form");
const input = document.querySelector("#pseudo-input");
const errorEl = document.querySelector("#pseudo-error");
const okEl = document.querySelector("#pseudo-ok");
const pseudoValueEl = document.querySelector("#pseudo-value");
const roomsEl = document.querySelector("#rooms");
const roomsListEl = document.querySelector("#rooms-list");
const roomCurrentEl = document.querySelector("#room-current");
const roomPresenceEl = document.querySelector("#room-presence");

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
    roomsEl.style.display = "none";
  });

  socket.on("rooms:list", (rooms) => {
    roomsListEl.innerHTML = "";
    for (const room of rooms) {
      const btn = document.createElement("button");
      btn.textContent = room;
      btn.addEventListener("click", () => socket.emit("room:join", room));
      roomsListEl.appendChild(btn);
    }
    roomsEl.style.display = "block";
  });

  socket.on("room:joined", (room) => {
    roomCurrentEl.textContent = room;
  });

  socket.on("room:presence", (pseudos) => {
    roomPresenceEl.innerHTML = "";
    for (const p of pseudos) {
      const li = document.createElement("li");
      li.textContent = p;
      roomPresenceEl.appendChild(li);
    }
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  connecter(input.value.trim());
});
