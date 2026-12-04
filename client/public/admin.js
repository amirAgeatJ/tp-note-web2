const statusEl = document.querySelector("#status");
const form = document.querySelector("#token-form");
const input = document.querySelector("#token-input");
const errorEl = document.querySelector("#token-error");
const pollOpenEl = document.querySelector("#poll-open");
const pollRoomEl = document.querySelector("#poll-room");
const pollFormEl = document.querySelector("#poll-open-form");
const pollQuestionEl = document.querySelector("#poll-question");
const pollChoicesEl = document.querySelector("#poll-choices");
const pollResultEl = document.querySelector("#poll-open-result");
const pollCloseBtnEl = document.querySelector("#poll-close-btn");
const pollCloseResultEl = document.querySelector("#poll-close-result");
const pollLiveResultsEl = document.querySelector("#poll-live-results");

let socket = null;
let pollActuel = null;

function afficherResultatsDirect(poll, results) {
  pollLiveResultsEl.innerHTML = "";
  for (const choice of poll.choices) {
    const li = document.createElement("li");
    li.textContent = `${choice} : ${results[choice] ?? 0}`;
    pollLiveResultsEl.appendChild(li);
  }
}

function connecter(token) {
  if (socket) socket.disconnect();

  socket = io(`${SERVER_URL}/admin`, { auth: { token } });

  socket.on("connect", () => {
    statusEl.textContent = "connecté";
    statusEl.className = "status ok";
    errorEl.textContent = "";
    form.style.display = "none";
    pollOpenEl.style.display = "block";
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
    pollOpenEl.style.display = "none";
  });

  socket.on("rooms:list", (rooms) => {
    pollRoomEl.innerHTML = "";
    for (const room of rooms) {
      const option = document.createElement("option");
      option.value = room;
      option.textContent = room;
      pollRoomEl.appendChild(option);
    }
  });

  socket.on("poll:results", ({ pollId, results }) => {
    if (pollActuel && pollActuel.id === pollId) {
      afficherResultatsDirect(pollActuel, results);
    }
  });
}

pollFormEl.addEventListener("submit", (e) => {
  e.preventDefault();
  const room = pollRoomEl.value;
  const question = pollQuestionEl.value.trim();
  const choices = pollChoicesEl.value
    .split("\n")
    .map((c) => c.trim())
    .filter(Boolean);

  socket.emit("poll:open", { room, question, choices }, (res) => {
    if (res.ok) {
      pollResultEl.textContent = `Sondage ouvert dans ${res.poll.room} : ${res.poll.question}`;
      pollResultEl.className = "";
      pollFormEl.reset();
      pollActuel = res.poll;
      afficherResultatsDirect(pollActuel, Object.fromEntries(pollActuel.choices.map((c) => [c, 0])));
    } else {
      pollResultEl.textContent = res.reason;
      pollResultEl.className = "error";
    }
  });
});

pollCloseBtnEl.addEventListener("click", () => {
  const room = pollRoomEl.value;
  socket.emit("poll:close", { room }, (res) => {
    if (res.ok) {
      pollCloseResultEl.textContent = `Sondage clos dans ${room}`;
      pollCloseResultEl.className = "";
      pollActuel = null;
      pollLiveResultsEl.innerHTML = "";
    } else {
      pollCloseResultEl.textContent = res.reason;
      pollCloseResultEl.className = "error";
    }
  });
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  connecter(input.value.trim());
});
