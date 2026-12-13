# TalentOrbit

Internal talent mobility and career development system (university HRM semester project).

**Stack:** React + TypeScript (Vite), React Router, Lucide icons, plain CSS, Node.js + Express + TypeScript, PostgreSQL (`pg`), JWT, bcrypt.
Backend: see `server/API.md`. Frontend: 14 pages for the three roles (see below).

## First-time setup

```bash
# 1. Create the empty database once
psql -U postgres -c "CREATE DATABASE talentorbit;"

# 2. Backend
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

Open `server/.env` and set:
- `DATABASE_URL` - your PostgreSQL password
- `JWT_SECRET` - run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste the result

```bash
npm run db:setup          # creates the 9 tables
npm run db:seed           # adds departments, skills and the 3 demo accounts

# 3. Frontend (new terminal)
cd client
npm install
```

## Run (two terminals)

```bash
cd server && npm run dev      # http://localhost:4000
cd client && npm run dev      # http://localhost:5173
```

## Frontend (client/)

- Pages: Landing, Login, Sign up; Employee (dashboard, profile & skills, jobs, job details, applications);
  Manager (dashboard, team, reviews, review detail); HR Admin (dashboard, employees, jobs, job form, applications, application detail).
- Styling: plain CSS files in `client/src/styles/` (`variables.css` holds the colors).
- API calls: `client/src/api/` (one file per role). The token is kept in `localStorage`.
- Optional setting: `client/.env.example` (backend address for the dev proxy; default `http://localhost:4000`).
- `npm run dev` / `npm run build` / `npm run typecheck`.

## Demo accounts (fictional, from `npm run db:seed`)

| Role | Email | Password |
|---|---|---|
| HR_ADMIN | hr@talentorbit.test | Hr@12345 |
| MANAGER | manager@talentorbit.test | Manager@123 |
| EMPLOYEE | employee@talentorbit.test | Employee@123 |

## Server scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start with auto-reload |
| `npm run db:setup` | Create tables (safe to repeat) |
| `npm run db:seed` | Add demo data (safe to repeat) |
| `npm run db:reset` | **Delete all data** and recreate empty tables (then run `db:seed`) |
| `npm run test:match` | Unit test of the skill-match formula |
| `npm run test:api` | Full workflow + security test (server must be running) |
| `npm run typecheck` | TypeScript check |
| `npm run build` / `npm start` | Compile to `dist/` and run it |
