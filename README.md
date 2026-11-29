# Multi-Vendor Marketplace with Escrow Payments

A full-stack multi-vendor marketplace built for the IT-Simplera Full Stack Internship — Project 02.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Zustand, Stripe.js |
| Backend | Node.js, Express.js |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT (Access + Refresh tokens), bcrypt |
| Payments | Stripe (Payment Intents + Webhooks) |
| Background Jobs | BullMQ + Redis |
| Email | Nodemailer (Mailtrap for local dev) |
| File Upload | Multer |

---

## Quick Start (Local)

### Prerequisites
- Node.js v18+
- PostgreSQL running locally
- Redis running locally
- Stripe account (sandbox keys)
- Mailtrap account (free email testing)

### 1. Clone & Install

```bash
# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### 2. Configure Environment

```bash
# Server
cd server
cp .env.example .env
# Edit .env — fill in DB, JWT, Stripe, and email credentials
```

### 3. Set up the Database

```bash
cd server

# Run migrations (creates all tables)
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# Create the first admin user
node prisma/seed.js
```

### 4. Run the App

**Terminal 1 — Backend:**
```bash
cd server
npm run dev
# → Server on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
# → Client on http://localhost:5173
```

### 5. Open in Browser

- **Storefront:** http://localhost:5173
- **Admin Panel:** http://localhost:5173/admin
- **API Health:** http://localhost:5000/api/health

Default admin login (after seed):
- Email: `admin@marketplace.local`
- Password: `Admin@1234`

---

## Project Structure

```
├── client/                  # React + Vite frontend
│   └── src/
│       ├── pages/
│       │   ├── auth/        # Login, Register, ForgotPassword, ResetPassword
│       │   ├── buyer/       # Home, Products, ProductDetail, Cart, Checkout, Orders
│       │   ├── vendor/      # Dashboard, Products, Orders, Payouts, Onboarding
│       │   └── admin/       # Dashboard, Users, Vendors, Products, Orders, Disputes, Payouts, Ledger
│       ├── components/layout/  # BuyerLayout, VendorLayout, AdminLayout, AuthLayout
│       ├── services/        # Axios API service layer
│       └── context/store.js # Zustand (auth + cart state)
│
└── server/                  # Express.js backend
    ├── prisma/
    │   ├── schema.prisma    # Full DB schema
    │   └── seed.js          # Admin user seeder
    └── src/
        ├── controllers/     # auth, user, vendor, product, cart, order, payment, admin, review
        ├── routes/          # All API routes
        ├── middlewares/     # auth (JWT), error, upload (multer)
        ├── jobs/            # BullMQ queue + email/payout workers
        └── utils/           # prisma, redis, logger, email, jwt
```
