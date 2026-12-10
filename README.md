# Ringdo Fleet

A responsive Bengali and English fleet workspace built with React Router Framework mode, React 19 and TypeScript. Its interface follows the [Fleet UI/UX decision index](./docs/FLEET_UI_UX_DECISION_INDEX.md). Company operations run in an explicitly selected preview. Personal profile and support use the authenticated routes in the [backend contract](./BACKEND_CONTRACT.md).

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
cp .env.example .env
# Set a unique SESSION_SECRET and your staging API_BASE_URL in .env.
npm run dev
```

Open the URL printed by Vite. `/?preview=1` opens the interactive sample workspace without credentials. Preview edits stay in memory and reset on reload; they do not send bookings, messages or money. No real customer data is needed to review the design. The non-preview application uses authenticated server loaders and an allowlisted same-origin backend proxy.

## Fleet preview

Open `/?preview=1` for the Dhaka Transport Co. owner workspace. Use the company selector for Gazipur Freight, a sample dispatcher membership with delivery and cargo access. Switching companies discards the previous company's in-memory changes. Category filters carry across related pages. Language and Light, Dark or System appearance are saved on the device.

| Area | What you can review |
| --- | --- |
| Operations | Overview totals, bookings, dispatch, resource schedules and a task-scoped map with observation times and a list alternative. Open an accepted booking on the dispatch board and save a compatible resource plan to see the schedule and overview update. |
| People and assets | Registration drafts, worker consent, vehicle usage rights, approved relationships, service windows and safety restrictions. New drafts await review. |
| Business | Operating expenses, settlements, private payroll, profitability and performance reports. Filter the historical sample statements and open a reference to inspect the figures. Missing evidence stays visible. |
| Oversight | Compliance, delegated access and advisory insights link back to the affected resources. Notification read state and sample support cases stay within the selected company. |

The snapshot uses 10 December 2026 in Asia/Dhaka. Illustrative financial statements use BDT minor units. Preview actions never contact the backend, change a real assignment, send a message or move funds.

## Live account

The live surface provides sign-in, personal profile updates and the account holder's support tickets. A company membership, permission set and operational API are required before company data or mutations can be enabled. Live GPS, notification delivery, financial execution and market release still need independent backend and staging verification.

## Checks

```sh
npm run typecheck
npm test
npm run build
npm run smoke
npm start
```

Tests run against local fixtures and a local mock API. They cover company scope, shared resource conflicts, approval boundaries, financial reconciliation, alerts and personal account routes. GitHub Actions repeats typecheck, tests, production build and SSR smoke checks. Review the staging checks in the integration contract before enabling real operations.

## Deploy

The existing Dockerfile builds and serves the SSR application on Node 24. Configure `API_BASE_URL`, a unique random `SESSION_SECRET` of at least 32 characters, `PORT=3000` and HTTPS at the reverse proxy. Keep the same signing secret across instances of this portal. Disable preview with `PORTAL_ENABLE_PREVIEW=false` when appropriate. `.env` files are ignored; no keys belong in browser-exposed Vite environment variables.

The fleet preview map uses a local schematic with sample observations. It does not request device location, contact a map provider or subscribe to live tracking.

The backend is maintained separately. See [BACKEND_CONTRACT.md](./BACKEND_CONTRACT.md) for the existing routes, pending organization APIs, security boundaries and backend handoff.
