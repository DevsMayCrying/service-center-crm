# ServicePhone API

Express + TypeScript API using Prisma and a local SQLite database. The default database URL is `file:../data/servicephone.db`; Prisma resolves this path from `prisma/schema.prisma`, so the data file is stored in `backend/data`. No PostgreSQL service or network connection is required.

## Local setup

```bash
npm ci
cp .env.example .env
npm run build
npm run migrate
npm run seed
npm run dev
```

`npm run start:demo` applies migrations, seeds demo users/data, and starts the compiled API. The root command `npm run demo` also builds and serves the frontend on port 3000.

Initial demo credentials are controlled by `DEMO_ADMIN_*`, `DEMO_TECHNICIAN_*`, and `DEMO_CUSTOMER_*` environment variables. The seed does not overwrite existing users or their passwords on restart. New registrations always receive the `CUSTOMER` role. Email confirmation is intentionally disabled for the offline presentation; passwords are stored as scrypt hashes.

## REST surface

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET/POST /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id` and `PATCH /api/orders/:id/status`
- `GET/POST /api/stock`, `PATCH /api/stock/:id`, `GET/POST /api/stock/:id/transactions`
- `GET/POST /api/feedback`
- `POST /api/links`, `POST /api/links/consume`
- `GET /api/public/orders/:number?phone=...`, `POST /api/public/status`
- `GET /healthz`

Authentication issues a signed HTTP-only cookie and a JWT for the frontend API client. Public order status lookup requires both order number and exact phone. Order status transitions are enforced server-side, and stock changes update inventory and the transaction ledger atomically.

## Commands

```bash
npm run build
npm test
npm run smoke
npm run migrate
npm run seed
```

API tests use mocked Prisma calls and do not require a live database.
