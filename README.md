# Mazezha Healthcare Pharmacy Network (`Maz/`)

Full-stack healthcare & pharmacy prescription network built with **Next.js (TypeScript)**, **Express (TypeScript)**, **Prisma + PostgreSQL / Supabase**, **JWT httpOnly cookie authentication**, **secure document storage**, and **WhatsApp Business API** integration.

## Architecture

- `Maz/backend` — Express + TypeScript REST API (`/api/*`), Prisma ORM (`prisma/schema.prisma`), PostgreSQL/Supabase, secure file storage (`uploads/`), WhatsApp Cloud API service, and database seeder (`prisma/seed.ts`).
- `Maz/frontend` — Next.js App Router + TypeScript frontend styled with the Mazezha design system (`tokens.css`, `components.css`, `styles.css`), proxying `/api/:path*` to the backend so frontend and backend API routes match 1:1.

## Roles & Access Control

1. **Hospital (`HOSPITAL`)**: Register (verified by Admin), manage hospital info, register/affiliate & authorize doctors, manage patients, view prescription activities.
2. **Doctor (`DOCTOR`)**: Register (verified by Admin or affiliated Hospital), create & issue digital prescriptions (strictly restricted to verified & authorized doctors), manage patient prescriptions.
3. **Pharmacy (`PHARMACY`)**: Register (verified by Admin), manage profile, manage medicine inventory & availability, receive shared prescriptions, verify, confirm stock, respond to patients, update status (`PENDING`, `VERIFIED`, `AVAILABLE`, `UNAVAILABLE`, `COMPLETED`).
4. **Patient (`PATIENT`)**: Register & login, view digital prescriptions, search pharmacies by location and medicine availability, securely share prescriptions with pharmacies, track statuses, receive in-app & WhatsApp notifications.
5. **Administrator (`ADMIN`)**: **No public registration.** Provisioned via `prisma/seed.ts` using environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, etc.). Separate login at `/admin/login`.

## Setup

### 1. Backend
```bash
cd Maz/backend
cp .env.example .env
# Update DATABASE_URL (PostgreSQL or Supabase) and JWT_SECRET in .env
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev
```

### 2. Frontend
```bash
cd Maz/frontend
cp .env.example .env.local
npm install
npm run dev
```
Open `http://localhost:3000`. Admin login is at `http://localhost:3000/admin/login`.
