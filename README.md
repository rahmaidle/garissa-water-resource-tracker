# Garissa Water Resource Tracker (GWRT)

A full-stack system for monitoring, managing, and reporting on water resources
in Garissa County, Kenya.

## Stack

- **Frontend:** React + Vite + TypeScript + Tailwind CSS + React Router + Recharts + Leaflet
- **Backend:** Node.js + Express (REST API)
- **Database:** PostgreSQL
- **Auth:** JWT (access + refresh tokens) with bcrypt password hashing and role-based access control

## What's implemented

- Full auth flow: register, login, refresh tokens, email verification, forgot/reset password
- Role-based access control for **Administrator**, **Field Officer**, and **Public User**
- Water Points module: CRUD, search, filter, pagination, image uploads, nearby search (Haversine), field-officer status updates
- Complaints module: submission, reference-number tracking, assignment, status workflow, image uploads
- Maintenance module: scheduling, cost tracking, status updates, auto-sync with water point status
- Notifications: in-app notifications generated on key events (complaint submitted, assigned, resolved, account approved)
- Announcements: admin-published, publicly viewable
- Dashboard & Analytics: summary stats, 7+ chart endpoints, recent activity feed
- Reports: PDF / Excel / CSV export for water usage, complaints, and maintenance
- Security: JWT auth, RBAC, bcrypt hashing, input validation (express-validator), rate limiting, Helmet, XSS sanitization, parameterized SQL (injection-safe), audit logging on all sensitive actions
- Fully normalized PostgreSQL schema with constraints, indexes, and triggers (auto reference numbers, auto `updated_at`)

## Getting started

### Option A — Docker (recommended)

```bash
cp backend/.env.example backend/.env      # edit secrets as needed
docker compose up --build
```

Then, in a separate terminal, run migrations and seed data against the running containers:

```bash
docker compose exec backend npm run migrate
docker compose exec backend npm run seed
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api
- Health check: http://localhost:5000/api/health

### Option B — Manual local setup

**1. Database**
Create a PostgreSQL database and user matching your `.env` values.

**2. Backend**
```bash
cd backend
cp .env.example .env     # fill in DB credentials and JWT secrets
npm install
npm run migrate          # applies migrations/001_init_schema.sql
npm run seed             # loads seed/seed.sql (demo data)
npm run dev               # starts on http://localhost:5000
```

**3. Frontend**
```bash
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                # starts on http://localhost:5173
```

## Testing

**Backend (Jest + Supertest)** — `cd backend && npm install`

| Command | What it runs |
|---|---|
| `npm test` | Unit tests (mocked DB) + smoke tests. No database required. |
| `npm run test:watch` | Same, in watch mode. |
| `npm run test:coverage` | Same, with a coverage report in `backend/coverage/`. |

Unit tests (`tests/unit/`) exercise every controller and middleware function directly, with
`src/config/db.js` replaced by an in-memory queue mock (`tests/helpers/mockDb.js`) — no real
Postgres needed, and they run in milliseconds. Smoke tests (`tests/smoke/`) boot the real Express
app and check routing, security headers, and validation on routes that never touch the database.

Integration tests (`tests/integration/`) hit a **real** Postgres instance end-to-end and are
skipped by default so `npm test` works with zero infrastructure. To run them:

```bash
cd backend
docker compose -f docker-compose.test.yml up -d
DB_NAME=gwrt_test_db npm run migrate
DB_NAME=gwrt_test_db npm run seed
RUN_INTEGRATION_TESTS=true DB_NAME=gwrt_test_db npm test -- integration
docker compose -f docker-compose.test.yml down -v   # tear down when done
```

**Frontend (Vitest + React Testing Library)** — `cd frontend && npm install`

| Command | What it runs |
|---|---|
| `npm test` | All component/hook tests once. |
| `npm run test:watch` | Same, in watch mode. |
| `npm run test:coverage` | Same, with a coverage report. |

Covers role-based routing (`ProtectedRoute`), the auth flow and post-login redirects
(`LoginPage`, `AuthContext`), and presentational components (`StatusBadge`). `src/lib/api` and
`react-router-dom`'s `useNavigate` are mocked so tests never hit a real network or browser
navigation.

**CI** — `.github/workflows/ci.yml` runs backend unit tests, backend integration tests against a
real Postgres service container, and frontend tests on every push/PR to `main`.

## Demo accounts (after seeding)

All seeded accounts use the password: **Password123!**

| Role           | Email                   |
|----------------|-------------------------|
| Administrator  | admin@gwrt.go.ke        |
| Field Officer  | officer1@gwrt.go.ke     |
| Public User    | public1@gwrt.go.ke      |

## Project structure

```
gwrt/
├── backend/
│   ├── migrations/          # SQL schema, applied in order by src/config/migrate.js
│   ├── seed/                # Demo data
│   ├── src/
│   │   ├── config/          # env, db pool, migration/seed runners
│   │   ├── controllers/     # business logic per module
│   │   ├── middleware/      # auth, RBAC, validation, error handling, uploads
│   │   ├── routes/          # Express routers per module
│   │   ├── utils/           # ApiError, ApiResponse, audit logging, pagination, mailer
│   │   ├── uploads/         # uploaded images (gitignored)
│   │   ├── app.js           # Express app assembly
│   │   └── server.js        # entrypoint
│   ├── tests/
│   │   ├── unit/             # controller & middleware tests, mocked DB
│   │   ├── smoke/            # real Express app, DB-free routes only
│   │   ├── integration/      # real Postgres, opt-in via RUN_INTEGRATION_TESTS
│   │   └── helpers/          # mockDb, mockExpress, env setup
│   ├── docker-compose.test.yml  # disposable Postgres for integration tests
│   ├── jest.config.js
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # layout, waterpoints, complaints, dashboard building blocks
│   │   ├── context/         # AuthContext
│   │   ├── lib/              # axios client with token refresh interceptor
│   │   ├── pages/            # admin/, officer/, public/, auth/
│   │   ├── routes/           # ProtectedRoute (role-based)
│   │   ├── types/            # shared TypeScript interfaces
│   │   ├── test/setup.ts     # Vitest + jest-dom global setup
│   │   ├── **/*.test.tsx     # co-located with the component/page they test
│   │   ├── App.tsx           # route tree
│   │   └── main.tsx
│   ├── Dockerfile
│   └── package.json
├── .github/workflows/ci.yml
└── docker-compose.yml
```

## API overview

All endpoints are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

| Module | Base path | Notes |
|---|---|---|
| Auth | `/auth` | register, login, refresh, verify-email, forgot/reset-password, me |
| Users | `/users` | admin-only management + self-service profile/password |
| Water Points | `/water-points` | public read, admin write, field-officer status/image updates, `/nearby` |
| Complaints | `/complaints` | submit, list (role-scoped), assign, status updates, `/track/:referenceNumber` |
| Maintenance | `/maintenance` | admin + field-officer |
| Notifications | `/notifications` | per-user, mark read |
| Announcements | `/announcements` | public read, admin write |
| Dashboard | `/dashboard` | admin-only stats + chart endpoints |
| Reports | `/reports/export` | admin-only PDF / Excel / CSV export |

## Next steps / extension points

This build covers the full architecture end-to-end (all 10 database tables wired
to working endpoints and UI) plus an automated test suite. If you want to extend it further:

- Add WebSocket or polling-based live notifications instead of on-demand fetch
- Add a "backup and restore" admin tool (`pg_dump`/`pg_restore` wrapper)
- Add dark mode toggle (Tailwind `dark:` classes are easy to layer onto the existing token system)
- Harden file uploads further (virus scanning, image resizing/thumbnails)
