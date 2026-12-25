# ShopTrack API

The ShopTrack Inventory Management API — a NestJS-based backend for point-of-sale inventory tracking, sales management, automated low-stock alerts, and receipt generation via email.

> **API Base URL:** `http://localhost:3000/api/v1`  
> **Swagger Docs:** `http://localhost:3000/api` (auto-generated)

---

## Problem Statement & Solution

### The Problem

Small-to-medium retail shops face several persistent operational challenges:

1. **Stock-Out Risk**: Shop owners rely on manual checks or gut instinct to know when inventory is low. A product runs out while the attendant is away from the counter — resulting in lost sales, customer dissatisfaction, and no record of the missed opportunity.

2. **No Audit Trail**: Manual or spreadsheet-based tracking means sales records are fragmented. When an item goes missing or a dispute arises about a transaction, there's no reliable chain of evidence. Returns are handled informally, and restocking is never properly accounted for in cost-of-goods-sold calculations.

3. **Communication Gaps**: Critical events like low stock or daily sales summaries are communicated verbally or via ad-hoc messages. This leads to delayed reordering, missed procurement windows, and lost revenue.

4. **Inefficient Receipts**: Generating receipts requires printing equipment or manual note-taking. Customers often leave without proof of purchase, complicating returns or warranty claims.

5. **Scalability Ceiling**: Basic scripts or monolithic applications that work for a single counter cannot scale to multiple attendants or locations. There's no role-based access control, no concurrency protection, and no mechanism to handle simultaneous sales without corrupting stock levels.

### The Solution — ShopTrack

ShopTrack provides a **robust, scalable, and automated** backend that addresses every pain point above:

- **Real-Time Low-Stock Alerts**: Every sale automatically decrements stock in a database transaction. When stock falls at or below a configurable threshold (default: 5 units), an email notification is instantly enqueued and sent to all administrators — ensuring nobody misses a reordering opportunity.

- **Tamper-Proof Audit Trail**: Every sale, return, and restock is recorded with user attribution, timestamps, unit cost tracking, and total amount computation. The Prisma ORM transaction model guarantees ACID compliance — stock levels and sale records never diverge, even under concurrent access.

- **Automated Communication Pipeline**: Sales trigger asynchronous PDF receipt generation and email delivery via BullMQ queues with a circuit-protected Resend integration. Daily sales summaries can be generated on-demand or scheduled, complete with HTML-formatted reports including revenue, cost, and gross profit breakdowns.

- **Role-Based Access Control**: Two roles — `Admin` and `Attendant` — with fine-grained endpoint permissions. Admins manage users and products; attendants record sales. Every request is protected by JWT authentication with configurable token expiration.

- **Extensible Notification System**: A dedicated `Notification` model tracks the full lifecycle of every communication — from creation through sending, delivery, and failure — with retry logic and dead-letter queue support. This provides observability into every message sent by the system and a foundation for future in-app or push notification channels.

- **Cloud-Native Architecture**: Designed for containerized deployment with PostgreSQL, Redis (queuing + caching), and optional Prometheus/Grafana monitoring. Horizontal scaling is achieved through stateless application pods behind a load balancer.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Prerequisites](#prerequisites)
3. [Installation & Setup](#installation--setup)
4. [Configuration](#configuration)
5. [Endpoint Reference](#endpoint-reference)
6. [Database Schema](#database-schema)
7. [Async Processing (Queues)](#async-processing-queues)
8. [Testing](#testing)
9. [Deployment](#deployment)
10. [Development Guidelines](#development-guidelines)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Client (Web/Mobile/Postman)              │
└────────────┬────────────────────────────────────────────────┘
             ▼
┌─────────────────────────────────────────────────────────────┐
│      NestJS App (stateless, x N replicas behind LB)         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ HTTP Controllers                                     │   │
│  │ Auth · Users · Products · Sales · Restocks · Health  │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Redis (Cache + BullMQ Queues)                        │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────┬────────────────────────────────────────────────┘
             ▼
┌─────────────────────────────────────────────────────────────┐
│                  PostgreSQL (Primary Store)                 │
│  Users · Products · Sales · Restocks · Notifications           │
└────────────┬────────────────────────────────────────────────┘
             ▼
┌─────────────────────────────────────────────────────────────┐
│              Background Workers (BullMQ)                   │
│  Email Worker · Low-Stock Alert Worker · Receipt Worker      │
└─────────────────────────────────────────────────────────────┘
```

### Key Patterns
- **Event-Driven Side Effects**: Sales trigger async queue jobs for receipts and low-stock alerts (no blocking on email I/O).
- **Caching**: Admin lists cached in Redis (10-min TTL) to reduce DB lookups during transactional paths.
- **Circuit Breaker**: Email service uses `opossum` to fail fast when Resend API is degraded.
- **Rate Limiting**: Auth endpoints protected with `@nestjs/throttler` (10 req/min per IP).

---

## Prerequisites

| Tool | Minimum Version |
|---|---|
| Node.js | 22.x |
| npm | 10.x |
| PostgreSQL | 15.x |
| Redis | 7.x |
| Docker & Docker Compose | 24.x+ |

---

## Installation & Setup

### Option 1: Docker Compose (Recommended for local dev)

```bash
git clone <repo-url>
cd shoptrack
cp .env.example .env

docker compose up -d
# App starts on http://localhost:3000/api
# Swagger UI at http://localhost:3000/api
```

### Option 2: Local Development

```bash
npm install

# Ensure PostgreSQL and Redis are running
# Update DATABASE_URL and REDIS_URL in .env

npx prisma migrate dev          # Creates DB schema
npm run start:dev               # Hot-reload mode
```

---

## Configuration

All configuration via `.env` file at project root:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | JWT signing secret (must not be default in prod) |
| `RESEND_API_KEY` | Yes | Resend API key for email delivery |
| `EMAIL_FROM` | No | Sender email address |
| `PORT` | No | App port (default: 3000) |
| `REDIS_URL` | Yes | Redis connection URL for queues and caching |

---

## Endpoint Reference

All endpoints are prefixed with `/api/v1`.

### Auth Module (`auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/auth/setup` | No (once) | Bootstrap first admin account |
| POST | `/api/v1/auth/login` | No | Authenticate and receive JWT |
| POST | `/api/v1/auth/forgot-password` | No | Send password reset token |
| POST | `/api/v1/auth/reset-password` | No | Reset password using token |
| GET | `/api/v1/auth/status` | No | Check if admin setup is required |

**Request examples:**

```bash
# Setup (first admin only)
curl -X POST http://localhost:3000/api/v1/auth/setup \
  -H "Content-Type: application/json" \
  -d '{"name":"Super Admin","username":"adminMaster","email":"admin@example.com","password":"SecurePassword123!"}'

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"adminMaster","password":"SecurePassword123!"}'
```

### Users Module (`users`) — Admin only

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/users` | Admin | List users (filter by `search`, `role`) |
| GET | `/api/v1/users/:id` | Admin | Get user details |
| POST | `/api/v1/users` | Admin | Create a new staff account |
| PATCH | `/api/v1/users/:id` | Admin | Update user details |
| DELETE | `/api/v1/users/:id` | Admin | Delete user (last admin protected) |

### Catalogue Module (`products`, `categories`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/products` | `products:view` | Search/filter catalogue; `page` defaults to 1 and `limit` to 20 (max 100) |
| GET | `/api/v1/products/low-stock` | `products:view` | List active products below stock threshold (default: 5) |
| GET | `/api/v1/products/:id` | `products:view` | Get a product by ID, including inactive products |
| POST | `/api/v1/products` | `products:create` | Create an item with `name`, `categoryId`, `unitOfMeasure`, and selling `price`; SKU, description, reorder level, and active status are optional |
| PATCH | `/api/v1/products/:id` | `products:update` | Update catalogue item details |
| PATCH | `/api/v1/products/:id/deactivate` | `products:delete` | Deactivate a product |
| DELETE | `/api/v1/products/:id` | `products:delete` | Delete only if no sales or stock movement history exists |
| GET | `/api/v1/categories` | `products:view` | List categories, including inactive records |
| POST | `/api/v1/categories` | `products:create` | Create a category |
| PATCH | `/api/v1/categories/:id` | `products:update` | Rename a category |
| PATCH | `/api/v1/categories/:id/deactivate` | `products:delete` | Deactivate a category |

Product listing accepts `search` (name, SKU, or category), `categoryId` or category-name filter, and `isActive=true|false`. Product and category lists both accept validated `page` and `limit` parameters (`page=1`, `limit=20` by default; `limit` max 100).

The catalogue migration creates managed categories from existing product category values (blank values become **Uncategorized**) and preserves the existing products, sales, restocks, and stock quantities. Legacy product stock and cost fields remain available to the current sale/restock workflows.

### Sales Module (`sales`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/sales` | Admin, Attendant | Record a new sale (triggers async receipt + alert) |
| GET | `/api/v1/sales` | Admin, Attendant | List all sales (Admin: all; Attendant: own) |
| GET | `/api/v1/sales/summary` | Admin | Overall revenue, cost, profit |
| GET | `/api/v1/sales/summary/by-product` | Admin | Sales breakdown per product |
| GET | `/api/v1/sales/:id/receipt` | Admin, Attendant | Get receipt details |
| DELETE | `/api/v1/sales/:id` | Admin | Delete sale (restores stock) |
| POST | `/api/v1/sales/:id/return` | Admin, Attendant | Process return/refund |

### Restocks Module (`restocks`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/restocks` | Admin, Attendant | List all restock records |
| POST | `/api/v1/restocks` | Admin, Attendant | Add inventory to a product |

### Notifications Module (`notifications`) — Admin primarily

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/notifications` | Admin | Create a notification |
| GET | `/api/v1/notifications` | Admin | List notifications (filter by type, status, channel, recipient, date) |
| GET | `/api/v1/notifications/unread/:recipientId` | Admin, Attendant | Get unread count for a user |
| GET | `/api/v1/notifications/:id` | Admin | Get notification by ID |
| PATCH | `/api/v1/notifications/:id/mark-sent` | Admin | Mark as sent (optional providerId query param) |
| PATCH | `/api/v1/notifications/:id/mark-read` | Admin, Attendant | Mark as delivered/read |
| PATCH | `/api/v1/notifications/:id/mark-failed` | Admin | Mark as failed with error body |
| DELETE | `/api/v1/notifications/:id` | Admin | Delete notification |

### Health Module (`health`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/health` | No | Service health check (database connectivity, uptime) |

---

## Database Schema

### Models

| Model | Table | Description |
|-------|-------|-------------|
| **User** | `users` | Staff accounts with Admin/Attendant roles |
| **Product** | `products` | Catalogue items with SKU, managed category, unit of measure, selling price, and active status |
| **Category** | `categories` | Managed, deactivatable catalogue categories |
| **Sale** | `sales` | Completed sale transactions |
| **Restock** | `restocks` | Inventory replenishment records |
| **Notification** | `notifications` | Email/in-app/push notification records |

### Enums

| Enum | Values |
|------|--------|
| `Role` | `Admin`, `Attendant` |
| `NotificationType` | `SaleReceipt`, `LowStockAlert`, `DailyReport`, `SystemAlert` |
| `NotificationStatus` | `Pending`, `Sent`, `Delivered`, `Failed` |
| `NotificationChannel` | `Email`, `InApp`, `Push` |

### Indexes

| Table | Index | Purpose |
|-------|-------|---------|
| `users` | `idx_users_email` | Fast email lookups |
| `users` | `idx_users_reset_token_expiry` | Password reset token queries |
| `products` | `idx_products_name` | Product name search |
| `products` | `idx_products_category_id` | Category filtering |
| `products` | `idx_products_active_quantity` | Low-stock queries |
| `sales` | `idx_sales_created_at` | Time-range queries |
| `restocks` | `idx_restock_created_at` | Time-range queries |
| `notifications` | `idx_notif_type`, `idx_notif_status`, `idx_notif_recipient`, `idx_notif_created_at` | Notification queries |

---

## Async Processing (Queues)

ShopTrack uses **BullMQ** (Redis-backed) for background job processing:

### Queues

| Queue | Purpose | Retry Policy |
|-------|---------|--------------|
| `email` | Generic email sending | 3 attempts, exponential backoff (5s→10s→20s) |
| `low-stock-alerts` | Low stock notification emails | 3 attempts |
| `receipts` | PDF receipt generation + email delivery | 3 attempts |

### Dead-Letter Queue

Failed jobs (after 3 retries) are moved to dead-letter queues for manual inspection.

### Worker Service

`EmailWorkerService` (`src/queues/email-worker.service.ts`) processes all three queues concurrently. Each job includes:
- Structured logging
- Error handling with automatic retry
- Dead-letter queue on permanent failure

---

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:cov

# Run end-to-end tests
npm run test:e2e
```

Current coverage: 50 tests across auth, users, sales, and email modules.

---

## Deployment

### Docker

```bash
docker build -t shoptrack .
docker run -p 3000:3000 --env-file .env shoptrack
```

### Docker Compose (Full Stack)

```bash
docker compose up -d
```

Includes: app, PostgreSQL, Redis, Prometheus, Grafana.

### Environment Requirements

| Service | Port | Purpose |
|---------|------|---------|
| App | 3000 | HTTP API |
| PostgreSQL | 5438 | Primary database |
| Redis | 6379 | Queues + caching |
| Prometheus | 9090 | Metrics (optional) |
| Grafana | 3001 | Dashboards (optional) |

---

## Development Guidelines

### Project Structure

```
src/
├── app.module.ts              # Root module
├── app.controller.ts          # Root controller
├── main.ts                    # Bootstrap
├── prisma/                    # Prisma ORM module
├── redis/                     # Redis connection wrapper
├── auth/                      # Auth: JWT, guards, roles, DTOs
├── users/                     # User management
├── products/                  # Product inventory
├── sales/                     # Sales transactions
├── restocks/                  # Inventory restocking
├── pdf/                       # PDF receipt generation (PDFKit)
├── email/                     # Email service (Resend)
├── notifications/             # Notification CRUD + tracking
├── queues/                    # BullMQ queues + background workers
├── cache/                     # Redis-based caching layer
├── health/                    # Health check endpoint
└── common/                    # Shared: filters, interceptors, validation
```

### Code Standards

- **NestJS** with TypeScript
- **Prisma ORM** for database access
- **JWT** authentication via Passport strategy
- **BullMQ** for async job processing
- **opossum** for circuit breaking
- **class-validator** + **class-transformer** for input validation
- **Swagger** for API documentation
- Rate limiting via `@nestjs/throttler`
- Structured JSON logging (not console.log)

### Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/your-feature`)
3. Write tests for new functionality
4. Run `npm run lint && npm run build && npm test` before pushing
5. Open a PR with a clear description
