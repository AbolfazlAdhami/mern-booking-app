# mern-booking-app

MERN booking application organized as an npm workspaces monorepo.

## Structure

```
.
├── apps/
│   ├── backend/     # Express + TypeScript + MongoDB API
│   └── frontend/    # Vite + React + TypeScript SPA
├── packages/        # shared packages (add as needed)
├── data/            # seed data
└── package.json     # workspace root
```

## Requirements

- Node.js >= 20 (Node 24 recommended)
- npm >= 10
- A MongoDB connection string

## Setup

Install every workspace's dependencies from the repository root:

```bash
npm install
```

Environment files live next to each app and are not committed:

- `apps/backend/.env`
- `apps/frontend/.env`

## Commands

Run from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Start backend and frontend together |
| `npm run dev:backend` | Start only the API (port 8000) |
| `npm run dev:frontend` | Start only the web app (port 5174) |
| `npm run build` | Build backend, then frontend |
| `npm start` | Run the built backend (serves `apps/frontend/dist`) |
| `npm run typecheck` | Type-check every workspace |
| `npm run lint` | Lint the frontend |

## Workspaces

Each app is a workspace with its own `package.json`:

- `@mern-booking/backend`
- `@mern-booking/frontend`

Target a single workspace directly with npm:

```bash
npm run <script> -w @mern-booking/backend
```

Shared code can be added under `packages/` and imported by both apps via its package name.
