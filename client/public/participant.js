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
const pollSectionEl = document.querySelector("#poll-section");
const pollNoneEl = document.querySelector("#poll-none");
const pollEl = document.querySelector("#poll");
const pollQuestionEl = document.querySelector("#poll-question");
const pollResultsEl = document.querySelector("#poll-results");
const pollChoicesEl = document.querySelector("#poll-choices");
const pollVoteResultEl = document.querySelector("#poll-vote-result");

let pollCourant = null;

function voter(pollId, choice) {
  socket.emit("vote", { pollId, choice }, (res) => {
    if (res.ok) {
      pollVoteResultEl.textContent = "Vote enregistré";
      pollVoteResultEl.className = "";
      pollChoicesEl.innerHTML = "";
    } else {
      pollVoteResultEl.textContent = res.reason;
      pollVoteResultEl.className = "error";
    }
  });
}

function afficherSondage(poll, results) {
  pollCourant = poll;
  pollSectionEl.style.display = "block";
  pollNoneEl.style.display = "none";
  pollEl.style.display = "block";
  pollQuestionEl.textContent = poll.question;
  pollResultsEl.innerHTML = "";
  for (const choice of poll.choices) {
    const li = document.createElement("li");
    li.textContent = `${choice} : ${results[choice] ?? 0}`;
    pollResultsEl.appendChild(li);
  }
  pollVoteResultEl.textContent = "";
  pollChoicesEl.innerHTML = "";
  if (poll.open) {
    for (const choice of poll.choices) {
      const btn = document.createElement("button");
      btn.textContent = choice;
      btn.addEventListener("click", () => voter(poll.id, choice));
      pollChoicesEl.appendChild(btn);
    }
  }
}

function aucunSondage() {
  pollCourant = null;
  pollSectionEl.style.display = "block";
  pollNoneEl.style.display = "block";
  pollEl.style.display = "none";
}

function mettreAJourResultats(pollId, results) {
  if (!pollCourant || pollCourant.id !== pollId) return;
  pollResultsEl.innerHTML = "";
  for (const choice of pollCourant.choices) {
    const li = document.createElement("li");
    li.textContent = `${choice} : ${results[choice] ?? 0}`;
    pollResultsEl.appendChild(li);
  }
}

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
    aucunSondage();
  });

  socket.on("poll:opened", ({ poll, results }) => {
    afficherSondage(poll, results);
  });

  socket.on("poll:closed", ({ poll, results }) => {
    afficherSondage({ ...poll, open: false }, results);
    pollVoteResultEl.textContent = "Sondage clos";
  });

  socket.on("poll:results", ({ pollId, results }) => {
    mettreAJourResultats(pollId, results);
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
