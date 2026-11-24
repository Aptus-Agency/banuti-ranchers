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
