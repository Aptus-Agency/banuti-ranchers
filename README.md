# Banuti Ranchers — Frontend

Next.js 16 web app for the Banuti Ranchers demo system (Aswa Ranch, Gulu).
Built on the Pulse UI admin template — React 19, shadcn/ui, Tailwind CSS 4, Recharts.

## Quick start

```bash
npm install
cp .env.local.example .env.local   # or keep the included .env.local
npm run dev
```

Open http://localhost:3000 — the app expects the backend at
`NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).

### Demo credentials (create via the backend seed)

| Role | Username | Password |
|---|---|---|
| Owner (full permissions on all resources) | `owner` | `owner123` |
| Farm manager | `manager` | `manager123` |
| Vet doctor | `vet` | `vet123` |
| Farm worker | `worker` | `worker123` |

## Pages

- **Dashboard** — whole-herd view: KPIs, herd strength, SickBay countdown, open alerts, revenue vs expenses
- **Herds** — 4 main herds (never mixed) + temporary pens with live counts; drill into any herd
- **Animals** — searchable list; record movements, open sick cases, record sales/deaths; full event timeline per animal
- **SickBay** — 4-day clearance board with overdue highlighting
- **Sales & Expenses** — revenue captured from cow sales, expense log, void/correct for owner & manager
- **Reports** — monthly financials, births, mortality, movement audit trail + CSV export
- **Alerts** — anomalies (sickbay overdue, count mismatch, mortality spike, low sale price) with resolve action
- **Users** — owner-only user management

## Role behavior

- Sidebar entries and actions follow the signed role matrix (owner sees everything; workers record movements/births/counts/expenses; vets own health cases).
- The API enforces the same matrix — the UI is not the only line of defense.

## Notes

- Demo template pages (eCommerce, chatbox, calendar, charts gallery, etc.) were removed; the `components/ui` kit is retained.
- Offline sync hooks are already in place: every write endpoint accepts a `client_uuid`, so a PWA sync queue can be added without schema changes.

## Built-in API routes (Vercel deployment)

The app ships with a full TypeScript replica of the FastAPI backend under
`src/app/api/*` (27 route handlers), talking to the same **Neon Postgres**
database through Drizzle ORM. This is what runs in production on Vercel —
same-origin, no CORS, no separate backend.

- **Business rules ported 1:1**: MAIN→MAIN movement block (also enforced by a
  Postgres trigger created by the backend's Alembic migration), 4-day SickBay
  clearance, sale/void semantics, auto-registration on birth/purchase, the
  5-rule anomaly scanner (runs instantly after head-counts).
- **Same API contract**: identical paths/shapes/status codes, same JWT claims —
  passwords hashed by the Python seed are verified with bcryptjs.
- **Role matrix enforced server-side** exactly like FastAPI (owner full access).

### Database setup (one-time, from banuti-backend)

```bash
export DATABASE_URL="postgresql+psycopg2://USER:PASSWORD@HOST/DBNAME?sslmode=require"
python -m app.seed            # creates tables + Aswa Ranch demo data
python -m alembic upgrade head  # adds the MAIN→MAIN Postgres trigger
```

### Vercel env vars

`DATABASE_URL` (Neon, `postgresql://…`) and `JWT_SECRET`. Leave
`NEXT_PUBLIC_API_URL` unset so the app uses its own `/api` routes.

### Local development

- **Vercel-mode** (recommended): `npm run dev` with `DATABASE_URL` + `JWT_SECRET`
  in `.env.local` — UI + API routes + Neon, exactly what deploys.
- **FastAPI-mode** (offline demo): set `NEXT_PUBLIC_API_URL=http://localhost:8000`
  and run the backend with its SQLite database.
