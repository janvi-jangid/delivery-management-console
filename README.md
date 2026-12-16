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

Deployment configuration is prepared in the root `render.yaml` and `frontend/vercel.json`. The Render blueprint uses `backend/`, runs `npm ci && npx prisma generate`, starts with `npm start`, and checks `/healthz`. Configure the secret `DATABASE_URL`, the eventual Vercel origin as `FRONTEND_URL`, and production seed passwords in Render. Vercel uses `frontend/` as its project root, `npm run build`, `dist`, and `VITE_API_URL` set to the Render service URL.

The Render blueprint currently selects the free web plan to avoid creating a paid service without a budget approval. Free Render web services can spin down after 15 minutes without inbound traffic, so the in-process two-minute cancellation and one-second rider worker pause while the service is asleep. Choose a continuously running paid plan for production delivery timing. [Render documents this free-plan spin-down behavior](https://render.com/docs/free).

Deployment has not been completed or verified because Render and Vercel CLIs and authenticated deployment credentials are not available in this environment. No public URLs are configured yet. Neon connectivity and seed creation were verified during this session; a previous transient connection failure also occurred, and the API’s local HTTP smoke test was blocked by the sandbox's localhost socket restriction.

No public frontend or backend URL is configured yet. Socket.IO dependencies are present, but the current live experience uses authenticated HTTP polling.
