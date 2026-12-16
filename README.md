# Beram Delivery Management Console

An operations console for creating delivery orders, assigning riders by distance, and monitoring delivery progress.

## Stack and architecture

- React, Vite, Axios, Leaflet and OpenStreetMap in `frontend/`.
- Express, JWT, bcryptjs and Zod in `backend/`.
- PostgreSQL with Prisma models for users, rider profiles, stores and orders.
- A backend worker cancels stale placed orders and advances assigned riders once per second. PostgreSQL remains the source of truth; the UI polls the API every two seconds.

Request flow: React page → Axios request → Express route → JWT and role middleware → controller validation → service business rules → Prisma → PostgreSQL. The response returns through the same route to the page. Rider coordinates and status changes made by the worker are persisted, then appear on the next poll.

## Local setup

1. Install Node.js 20 or later.
2. In `backend/`, install dependencies with `npm ci`.
3. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` and a long random `JWT_SECRET`.
4. Apply the existing migration with `npx prisma migrate deploy` from `backend/`.
5. Run `npm run db:seed` to add the repeatable demo records. The seed preserves existing records and requires `SEED_ADMIN_PASSWORD` and `SEED_RIDER_PASSWORD` in production.
6. Start the API with `npm run dev` from `backend/`.
7. In `frontend/`, run `npm ci`, copy `.env.example` to `.env.local`, set `VITE_API_URL` to the API origin, and start with `npm run dev`.

The seed creates 5 stores, 10 riders and 200 demo orders. For local development its demo credentials are `admin@beram.com` / `Admin@12345` and `rider1@beram.com` / `Rider@12345`. Change these passwords before using a shared environment.

## API

- `POST /api/auth/login` is the public login endpoint. The request is `{ "email", "password", "role": "ADMIN" | "RIDER" }`.
- Every other API requires `Authorization: Bearer <token>`.
- `GET /api/health` checks API availability for authenticated users.
- `GET /api/stores` returns active stores.
- `GET /api/orders` lists orders; optional `status`, `search`, and `limit` query parameters are supported. Riders only see their own orders.
- `POST /api/orders` (admin) creates an order with `storeId`, `customerName`, `customerAddress`, `customerLat`, `customerLng`, and `amount`.
- `PATCH /api/orders/:id/status` (admin) accepts or cancels eligible orders; assigned riders can submit sequential status updates.
- `GET /api/orders/stats` (admin) returns status totals and rider workloads.

Admin acceptance finds the nearest active rider with fewer than two active orders. Rider movement heads to the store, marks the order picked up, then heads to the customer and marks it delivered. A placed order not accepted within two minutes is cancelled by the server worker.

## Commands

```powershell
# Backend
npm test
npx prisma validate
npm run db:seed

# Frontend
npm run build
npm run lint
```

## Deployment status

The frontend can be hosted on Vercel and the API on a Node service such as Render, with Neon PostgreSQL. Set `VITE_API_URL`, `FRONTEND_URL`, `DATABASE_URL`, `JWT_SECRET`, and the production seed passwords in the respective service settings. Deployment has not been completed or verified. The configured Neon database could not be reached from this environment when the seed command was attempted, so the seed contents have only passed unit checks and must be run in an environment with database access.

No public frontend or backend URL is configured yet. Socket.IO dependencies are present, but the current live experience uses authenticated HTTP polling.
