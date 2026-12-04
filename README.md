lien repo git: https://github.com/amirAgeatJ/tp-note-web2

## Lancement

docker compose up --build -d

Participant : http://localhost:3000/index.html
Animateur : http://localhost:3000/admin.html
Serveur : http://localhost:4000

## Token animateur de test

ADMIN_TOKEN=secret123

(valeur par défaut, utilisée même sans fichier .env ; modifiable en créant un .env à partir de .env.example)

## Avancement

F1 à F10 : faites
B1, B2, B3, B4 : pas faites

## Événements socket.io

Namespace par défaut (participant)

- rooms:list : serveur vers client, à la connexion, liste des salles
- room:join : client vers serveur, nom de la salle à rejoindre
- room:joined : serveur vers client, nom de la salle rejointe
- room:presence : serveur vers client, liste des pseudos présents dans la salle
- poll:opened : serveur vers client, { poll, results } quand un sondage s'ouvre dans la salle, ou à l'arrivée dans une salle où un sondage est déjà ouvert
- poll:closed : serveur vers client, { poll, results } quand le sondage de la salle est clos
- poll:results : serveur vers client, { pollId, results } après chaque vote accepté
- vote : client vers serveur, { pollId, choice }, réponse par ack { ok, reason? }

Connexion : auth.pseudo au handshake. Refus (pseudo vide ou déjà pris) renvoyé via connect_error.

Namespace /admin (animateur)

- rooms:list : serveur vers client, à la connexion, liste des salles
- poll:open : client vers serveur, { room, question, choices }, réponse par ack { ok, poll?, reason? }
- poll:close : client vers serveur, { room }, réponse par ack { ok, reason? }
- poll:results : serveur vers client, { pollId, room, results } après chaque vote accepté

Connexion : auth.token au handshake, comparé à ADMIN_TOKEN. Refus renvoyé via connect_error.
