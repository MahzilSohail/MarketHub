# MarketHub: Multi-Vendor Marketplace with Escrow Payments

A full-stack multi-vendor marketplace in which buyers purchase from independent vendor stores and payments are held in escrow until the order is completed. The platform provides Buyer, Vendor and Admin roles, Stripe payments and background job processing.

Developed for the **IT-Simplera Solutions Full Stack Development Internship (Batch 02), Project 02**.

- **Live demo:** https://market-hub-7np6.vercel.app
- **Repository:** https://github.com/MahzilSohail/MarketHub

## Features

- **Buyer:** product browsing and search, cart, checkout, order history, reviews
- **Vendor:** onboarding, product management, order handling, payouts
- **Admin:** management of users, vendors, products, orders, disputes, payouts and ledger
- **Escrow payments:** funds are held and released only after order completion
- **Authentication:** JWT access and refresh tokens, bcrypt hashing, password reset by email
- **Background jobs:** BullMQ workers on Redis for emails and payouts

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Zustand, Stripe.js |
| Backend | Node.js, Express.js |
| Database | PostgreSQL, Prisma ORM |
| Payments | Stripe (Payment Intents) |
| Jobs | BullMQ, Redis |
| Email | Nodemailer |
| Uploads | Multer |
| DevOps | Docker, Docker Compose |

## Getting Started

### Prerequisites

- Docker Desktop, **or** Node.js 20+ with PostgreSQL and Redis
- A Stripe account (test keys)

### Run with Docker

```bash
git clone https://github.com/MahzilSohail/MarketHub.git
cd MarketHub
cp server/.env.example server/.env    # fill in the values
docker compose up --build
docker compose exec server node prisma/seed.js
```

- Client: http://localhost:5173
- API health check: http://localhost:5000/api/health

Migrations are applied automatically when the server container starts.

### Run without Docker

Start PostgreSQL and Redis (`docker compose -f docker-compose.dev.yml up -d`), then:

```bash
cd server
npm install
cp .env.example .env                  # fill in the values
npx prisma migrate deploy
node prisma/seed.js
npm run dev                           # http://localhost:5000
```

In a second terminal:

```bash
cd client
npm install
npm run dev                           # http://localhost:5173
```

## Environment Variables

Configured in `server/.env`. Real values must never be committed.

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Redis connection |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Secrets for signing tokens |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_test_...`) |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (`pk_test_...`) |
| `CLIENT_URL` | Frontend URL (CORS and email links) |
| `PORT` | API port (default `5000`) |

See `server/.env.example` for the complete list.

## Demo Credentials

Created by `prisma/seed.js`.

| Role | Email | Password |
|---|---|---|
| Admin | admin@marketplace.local | Admin@1234 |
| Buyer | buyer@marketplace.local | Buyer@1234 |
| Vendor | techvault@marketplace.local | Vendor@1234 |

Stripe is in test mode. Use card `4242 4242 4242 4242`, any future expiry date and any CVC.

## Project Structure

```
client/    React + Vite frontend (pages for buyer, vendor and admin)
server/    Express API, Prisma schema and migrations, BullMQ jobs
docker-compose.yml        Full stack: PostgreSQL, Redis, API, client
docker-compose.dev.yml    PostgreSQL and Redis only
```

## Author

Mahzil Sohail, Software Engineering student,
GitHub: [MahzilSohail](https://github.com/MahzilSohail)