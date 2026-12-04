# Sondage en direct — TP

## Lancement

```
docker compose up --build -d
```

- Client (participants + animateur) : http://localhost:3000
  - Participant : http://localhost:3000/index.html
  - Animateur : http://localhost:3000/admin.html
- Serveur (socket.io) : http://localhost:4000

## Token animateur de test

Voir `.env` (copié depuis `.env.example`) :

```
ADMIN_TOKEN=secret123
```

## Dépôt Git

(lien à ajouter)

## État d'avancement

- [x] Mise en place du projet (serveur Express + socket.io, client statique, Docker)
- [ ] F1 — Connexion avec pseudo
- [ ] F2 — Salles
- [ ] F3 — Liste des présents
- [ ] F4 — Espace animateur protégé par token
- [ ] F5 — Ouverture d'un sondage
- [ ] F6 — Clôture d'un sondage
- [ ] F7 — Réception du sondage par la salle
- [ ] F8 — Vote avec réponse directe
- [ ] F9 — Résultats en direct
- [ ] F10 — Un seul vote par pseudo
- [ ] Bonus B1 — Reprise après coupure
- [ ] Bonus B2 — Durée du sondage
- [ ] Bonus B3 — Compteur présents/votants côté animateur
- [ ] Bonus B4 — Message privé de l'animateur

## Événements socket.io

(à documenter au fur et à mesure)
