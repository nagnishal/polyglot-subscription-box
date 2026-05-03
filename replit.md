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
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod v4, generated from OpenAPI spec via Orval
- **Charts**: Recharts
- **Animations**: Framer Motion available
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

## Pages (all fully implemented)

| Route | Page | Description |
|-------|------|-------------|
| `/` | Dashboard | Overview: next box, stats, subscriptions, trending |
| `/boxes` | Box History | Grid of past/upcoming boxes, click for product detail |
| `/subscriptions` | Subscriptions | Manage plans: pause, skip, cancel |
| `/quiz` | Preference Quiz | Per-box-type dynamic questionnaire |
| `/recommendations` | Recommendations | AI-powered + trending product grid |
| `/reviews` | Reviews | Community reviews with rating summary |
| `/gifts` | Gift Subscriptions | Send/manage gift boxes |
| `/billing` | Billing Portal | Payment history + active plan billing |
| `/vendor` | Vendor Portal | Partner submissions, approve/reject |
| `/analytics` | Analytics | Revenue charts, inventory forecast, churn |

## API Routes (all implemented)

- `GET /api/healthz` — health check
- `GET/POST /api/customers` — customer management
- `GET/PATCH /api/customers/:id` — individual customer
- `GET/POST /api/customers/:id/addresses` — addresses
- `GET/POST /api/subscriptions` — subscriptions
- `GET/PATCH/DELETE /api/subscriptions/:id` — manage subscription
- `POST /api/subscriptions/:id/pause` — pause with resume date
- `POST /api/subscriptions/:id/cancel` — cancel
- `POST /api/subscriptions/:id/skip` — skip a month
- `GET/PUT /api/customers/:id/preferences` — preferences
- `GET /api/questionnaire/:boxType` — dynamic quiz questions
- `GET /api/boxes` — box history
- `GET /api/boxes/:id` — box detail with products
- `GET /api/products` — product catalog
- `GET /api/recommendations/:customerId` — personalized recs
- `GET /api/products/trending` — trending products
- `GET/POST /api/reviews` — reviews
- `GET/POST /api/gifts` — gift subscriptions
- `GET /api/customers/:id/payments` — billing history
- `GET/POST /api/vendors` — vendor management
- `GET/PATCH /api/vendors/:id` — vendor detail
- `GET /api/analytics/dashboard` — platform metrics
- `GET /api/analytics/inventory-forecast` — stock forecasting
- `GET /api/analytics/churn` — churn analysis
- `GET /api/analytics/box-ratings` — rating trends

## Database Schema (8 tables)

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

## Current Demo User

- Customer ID: 1 (Alex Johnson, alex.johnson@email.com)
- Has 2 active subscriptions: Beauty Monthly + Books Monthly
- 9 boxes seeded (6 beauty, 2 books, 1 fitness)
- 5 reviews, 9 payments, 1 pending gift

## Important Notes

- `lib/api-zod/src/index.ts` must only export from `./generated/api` (no `.schemas` sub-file)
- `CURRENT_CUSTOMER_ID = 1` is hardcoded in all frontend pages (no auth implemented)
- Vendor POST uses `SubmitVendorBody` (not `CreateVendorBody`) from Zod — matches OpenAPI
- `SESSION_SECRET` env var available (for future auth integration)
