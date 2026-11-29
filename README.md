# PharmaLink — Smart Pharmacy Platform

CSCI313 Software Engineering · Nile University · Phase 1

PharmaLink shows which pharmacy has a medicine right now, how many packs are left and when the
stock was last updated, and lets customers reserve it before they go.

## Tech stack

React 19 + TypeScript + Tailwind CSS (Vite) on the frontend, Express on the backend, in one
Node.js project.

## Run it

You need Node.js 22.13 or newer (the LTS from https://nodejs.org).

```bash
npm install
npm run dev
```

Open http://localhost:3000. `GET /api/health` answers `{ "ok": true }`.

## How the team works

- Every task is a GitHub issue on the project board.
- One branch per issue (`feature/...`, `fix/...`), Conventional Commit messages.
- Every pull request is reviewed and merged by a teammate.
