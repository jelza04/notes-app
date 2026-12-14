# Notes App

A simple Node.js (Express) web app that stores notes in MongoDB.

- **CI:** GitHub Actions (`.github/workflows/ci.yml`). On every push: install deps, build check, tests, Docker build.
- **Image:** `jiyajabi/notes-app` on Docker Hub
- **Run with Docker Compose** (app + MongoDB, private network, persistent volume):

```
docker compose up -d
```

Then open http://localhost:3000.

| Endpoint | Purpose |
|---|---|
| `GET /` | Web page: list and add notes |
| `POST /notes` | Add a note (`text`) |
| `GET /api/notes` | All notes as JSON |
| `GET /health` | Status + whether MongoDB is connected |

Local development without Docker: `npm install`, `npm test`, `npm start`. The app needs MongoDB at `MONGO_URL` (default `mongodb://localhost:27017/notesdb`).
