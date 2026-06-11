# Sync backend

[json-server](https://github.com/typicode/json-server) backing the Offline Nurse
Assistant sync engine (Module 4). Serves three REST resources matching the
mobile app's SQLite schema: `/patients`, `/visits`, `/vitals`.

## Run locally

```bash
npm install
npm start          # serves on http://localhost:3000
```

The `PORT` env var overrides the default (Railway injects this).

## Deploy

Auto-deploys from this folder when you push to `main`.
Set Railway's **Root Directory** to `server` so it builds from here, not the repo root.

## Endpoints

| Method | Path                | Purpose                              |
|--------|---------------------|--------------------------------------|
| GET    | `/patients`         | List all patient records             |
| GET    | `/patients/:id`     | Fetch a single patient by id         |
| POST   | `/patients`         | Insert (id in body)                  |
| PUT    | `/patients/:id`     | Upsert (replaces the whole row)      |
| DELETE | `/patients/:id`     | Hard-delete (mobile app uses tombstones via PUT instead) |

Same shape for `/visits` and `/vitals`.

## Note on persistence

`db.json` is the source of truth. On Railway's free tier, the filesystem is
**ephemeral** — data is wiped on every redeploy (i.e. every `git push`).
For real persistence, attach Railway's PostgreSQL add-on and swap json-server
for a small Express+pg server. Out of scope for this iteration.
