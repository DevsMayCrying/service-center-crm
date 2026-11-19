# ServicePhone API

Express 4 + TypeScript strict API backed by PostgreSQL 16 and Prisma. The API listens on `PORT` (default 3000); the browser frontend should use `/api` as its base path or set `VITE_API_URL` to the backend origin.

## Setup

1. Copy `.env.example` to `.env`, set a random `JWT_SECRET` of at least 32 characters, and configure `DATABASE_URL`, `TELEGRAM_BOT_TOKEN`, `CORS_ORIGIN`, and `ADMIN_TELEGRAM_IDS`.
2. Install and initialize: `npm ci && npm run migrate && npm run seed`.
3. Run `npm run dev`. `GET /healthz` is a DB-independent liveness check.

`npm run build`, `npm test`, `npm run smoke`, `npm run migrate`, and `npm run seed` are also available. Tests use mocked Prisma calls and do not require a running database. Seed an administrator by setting `SEED_ADMIN_TELEGRAM_ID`; role assignment at Telegram login is controlled by `ADMIN_TELEGRAM_IDS`.

## REST surface

- `POST /api/auth/telegram`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET/POST /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id` and `PATCH /api/orders/:id/status`
- `GET/POST /api/stock`, `PATCH /api/stock/:id`, `GET/POST /api/stock/:id/transactions`
- `GET/POST /api/feedback`
- `POST /api/links`, `POST /api/links/consume`
- `GET /api/public/orders/:number?phone=...`, `POST /api/public/status`

Authentication issues a signed, HTTP-only `access_token` cookie (also accepts bearer JWTs for API clients). Public status lookup requires both order number and exact phone. Link tokens are hashed in storage, short-lived, single-use, and scoped to an order verified by number and phone. Order status transitions are enforced server-side and stock writes update inventory and transaction ledger atomically.
