# Points-Only Color Prediction Web App

A full-stack color prediction game using **Next.js + Tailwind** (frontend), **Node.js + Express** (backend), and **SQLite** (database).

> This app is for points only. It does **not** involve real money.

## Features

- 60-second rounds controlled by admin start/stop.
- Users submit one prediction per round: `red`, `green`, or `violet`.
- Round results are generated server-side using Node's cryptographically secure random generator.
- SQLite persistence for rounds and user predictions.
- Automatic points awarding (`10` points for correct prediction).
- Leaderboard page sorted by total points.
- Admin page to start/stop rounds and inspect recent rounds.

## Project Structure

- `backend/` - Express API + SQLite game logic.
- `frontend/` - Next.js app with Tailwind UI.

## Setup

### 1) Install dependencies

From repo root:

```bash
npm install
npm run install:all
```

### 2) Run in development

```bash
npm run dev
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000`

### 3) Optional environment variable

The frontend defaults to `http://localhost:4000` for API calls.
Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` if needed:

```bash
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Production-like run

```bash
npm run build
npm run start
```

## Useful Scripts

- Root:
  - `npm run install:all` - install backend + frontend dependencies
  - `npm run dev` - run backend and frontend together
  - `npm run dev:backend` - backend only
  - `npm run dev:frontend` - frontend only
  - `npm run build` - Next.js production build
  - `npm run start` - run backend + Next.js production server

- Backend:
  - `npm --prefix backend run dev`
  - `npm --prefix backend run start`

- Frontend:
  - `npm --prefix frontend run dev`
  - `npm --prefix frontend run build`
  - `npm --prefix frontend run start`

## API Endpoints (backend)

- `GET /api/state` - current game and round state.
- `POST /api/predict` - submit `{ username, color }`.
- `GET /api/leaderboard` - points leaderboard.
- `GET /api/rounds` - recent rounds.
- `POST /api/admin/start` - start rounds.
- `POST /api/admin/stop` - stop rounds.

## Notes

- SQLite database file is created at `backend/game.db`.
- Each user can only submit one prediction per round.
