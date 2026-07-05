# 📦 Polyglot Subscription Box Platform (PersonaBox)

[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org)
[![React](https://img.shields.io/badge/React-19.0-61dafb)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-24.0-green)](https://nodejs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15%2B-blue)](https://www.postgresql.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-6.0-green)](https://www.mongodb.com)
[![Drizzle ORM](https://img.shields.io/badge/ORM-Drizzle-yellow)](https://orm.drizzle.team)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An enterprise-grade, full-stack subscription box platform utilizing a polyglot database architecture to deliver highly personalized product recommendations. Built as a monorepo, the application demonstrates how a relational SQL database and a document NoSQL database can co-exist to solve structured transaction tracking and unstructured user profiling at scale.

The platform coordinates a multi-role ecosystem (customers and vendors) by enforcing rigorous schema validation and automated type safety across the entire stack. This architecture ensures transactional ACID compliance for subscriptions and billing while enabling highly flexible schema designs for dynamic quiz preferences and product metadata.

---

## 🏗️ System Architecture & Data Flow

```mermaid
graph TD
    Client[React 19 Frontend] <-->|JSON REST API| Server[Express 5 Backend]
    Server <-->|Drizzle ORM| Postgres[(PostgreSQL DB)]
    Server <-->|Mongoose| Mongo[(MongoDB)]
    
    subgraph pg_schema ["Postgres Schema (ACID Transactional)"]
        users[Users Table]
        customers[Customers Table]
        subscriptions[Subscriptions Table]
        payments[Payments Table]
    end
    
    subgraph mongo_collections ["MongoDB Collections (Flexible Meta)"]
        preferences[Customer Preferences]
        attributes[Product Attributes]
    end
    
    Client -->|API Requests validated by Zod| Server
    Server -->|Retrieves profile & quiz responses| Mongo
    Server -->|Calculates recommendations & runs billing| Postgres
```

### Architectural Decisions
* **Polyglot Persistence**: 
  * **PostgreSQL** handles structured, highly relational data requiring strict ACID compliance (user accounts, subscriptions, payments, and billing cycles).
  * **MongoDB** manages highly variable, semi-structured data (quiz questions/answers and dynamic product attributes) which differ significantly based on the box category (beauty, snacks, fitness, books).
* **Automated Type Safety**: The codebase serves as a single source of truth using an OpenAPI 3.0 specification (`lib/api-spec/openapi.yaml`). The client hooks and Zod validators are automatically compiled from this specification using Orval.

---

## ✨ Key Features

* **🔄 Polyglot Data Synchronization**: Seamlessly merges data across PostgreSQL (identities, plans) and MongoDB (custom configurations, reviews) using shared integer identifiers.
* **🛡️ End-to-End Type Safety & Validation**: Auto-generates client-side React Query hooks and server-side Zod validators directly from the OpenAPI spec, eliminating API contract mismatch bugs.
* **💳 Automated Subscription Billing**: Implements structured billing portals tracking payments, card information, and active subscription plans with full referential integrity.
* **📊 Role-Based Analytics Dashboards**: Displays interactive revenue tracking, product inventory forecasts, and subscription churn analysis built with Recharts for both customers and vendors.

---

## 📂 Project Structure

```
├── artifacts/
│   ├── subbox/          # React 19 + Vite 7 frontend (port 24988, Tailwind v4, shadcn/ui)
│   ├── api-server/      # Express 5 + TypeScript API server (port 8080)
│   └── mobile-app/      # React Native expo mobile client
├── lib/
│   ├── db/              # Drizzle ORM schemas & PostgreSQL migrations
│   ├── api-client-react/# Auto-generated React Query hooks (via Orval)
│   ├── api-zod/         # Auto-generated Zod validators (via Orval)
│   └── api-spec/        # OpenAPI 3.0 spec (source of truth for codegen)
```

---

## ⚙️ Installation & Execution

### Prerequisites
* Node.js v24+
* pnpm v9+
* Running PostgreSQL and MongoDB instances

### Setup
1. Clone the repository and install dependencies:
   ```bash
   pnpm install
   ```
2. Configure your environment variables. Create a `.env` file in the root:
   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/dbname
   MONGODB_URI=mongodb://localhost:27017/dbname
   SESSION_SECRET=your_super_secret_key
   ```
3. Generate database migrations and seed sample data:
   ```bash
   # Push schema to PostgreSQL database
   pnpm --filter @workspace/db run push
   
   # Run both PostgreSQL and MongoDB seeders
   pnpm --filter @workspace/db run seed
   ```
4. Start the development servers:
   ```bash
   pnpm run dev
   ```
   The React frontend will be available at `http://localhost:24988` and the Express API at `http://localhost:8080`.
