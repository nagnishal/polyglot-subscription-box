# PersonaBox — Subscription Box Platform

## Overview

Full-stack subscription box e-commerce platform with personalized recommendations, collaborative filtering, and a comprehensive management dashboard. Built as a pnpm workspace monorepo.

## Architecture

```
artifacts/subbox/          # React + Vite frontend (port 24988, previewPath: /)
artifacts/api-server/      # Express 5 API server (port 8080, path: /api)
lib/db/                    # Drizzle ORM schema + PostgreSQL migrations
lib/api-client-react/      # Auto-generated React Query hooks (via Orval)
lib/api-zod/               # Auto-generated Zod validators (via Orval)
lib/api-spec/              # OpenAPI 3.0 spec (source of truth for codegen)
```

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: v24
- **Frontend**: React 19, Vite 7, Wouter (routing), Tailwind v4, shadcn/ui
- **API**: Express 5, TypeScript, esbuild bundle
- **Auth**: express-session + connect-pg-simple + bcryptjs (session stored in PostgreSQL `session` table)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod v4, generated from OpenAPI spec via Orval
- **Charts**: Recharts
- **Forms**: react-hook-form + Zod

## Design System

- **Palette**: Warm plum/violet primary (#8B5CF6 family), cream background, amber/gold accent
- **Typography**: Playfair Display (serif headings) + Inter (sans body)
- **Theme**: CSS custom properties in `artifacts/subbox/src/index.css`

## Key Commands

```bash
pnpm run typecheck                                    # Full typecheck
pnpm --filter @workspace/api-spec run codegen         # Regenerate API hooks + Zod schemas
pnpm --filter @workspace/db run push                  # Push schema changes to DB (dev)
pnpm --filter @workspace/db run seed                  # Seed sample data
```

## Authentication

- **Login**: `POST /api/auth/login` (email + password)
- **Register**: `POST /api/auth/register` (email, password, role: customer|vendor, firstName, lastName, companyName?)
- **Logout**: `POST /api/auth/logout`
- **Current user**: `GET /api/auth/me`
- Sessions stored in PostgreSQL `session` table via `connect-pg-simple`
- `SESSION_SECRET` env var required
- Role-based routing: customers see Customer Portal; vendors see Vendor Portal

### Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Customer | alex@demo.com | demo123 |
| Vendor | vendor@demo.com | demo123 |

## Pages (all fully implemented with real auth)

| Route | Role | Page | Description |
|-------|------|------|-------------|
| `/login` | public | Login | Email + password sign-in |
| `/register` | public | Register | Role selector (Customer/Vendor) + signup form |
| `/` | customer | Dashboard | Overview: next box, stats, subscriptions, trending |
| `/boxes` | customer | Box History | Grid of past/upcoming boxes, click for product detail |
| `/subscriptions` | customer | Subscriptions | Manage plans: pause, skip, cancel |
| `/quiz` | customer | Preference Quiz | Per-box-type dynamic questionnaire |
| `/recommendations` | customer | Recommendations | AI-powered + trending product grid |
| `/reviews` | customer | Reviews | Community reviews with rating summary |
| `/gifts` | customer | Gift Subscriptions | Send/manage gift boxes |
| `/billing` | customer | Billing Portal | Payment history + active plan billing |
| `/vendor` | both | Vendor Portal | Partner submissions, approve/reject |
| `/analytics` | both | Analytics | Revenue charts, inventory forecast, churn |

## Database Schema (9 tables)

- `users` — auth accounts (email, passwordHash, role, customerId|vendorId FK)
- `session` — express-session storage (connect-pg-simple)
- `customers` — subscriber accounts
- `addresses` — shipping addresses
- `plans` — subscription plan catalog
- `subscriptions` — active/paused/cancelled subscriptions
- `products` — product catalog with vendor + attributes
- `vendors` — vendor/partner accounts
- `boxes` — shipped box records with ratings
- `box_products` — junction: which products in each box
- `preferences` — per-customer per-box-type quiz answers
- `reviews` — product reviews from subscribers
- `gift_subscriptions` — gift purchases
- `payments` — billing/payment history

## Important Notes

- `lib/api-zod/src/index.ts` must only export from `./generated/api` (no `.schemas` sub-file)
- Vendor POST uses `SubmitVendorBody` (not `CreateVendorBody`) from Zod — matches OpenAPI
- `SESSION_SECRET` env var is set in environment secrets
- Session table must exist in DB before server starts (created via `CREATE TABLE IF NOT EXISTS "session"`)
- All customer pages use `useAuth()` to get `user.customerId` dynamically (no hardcoded IDs)
