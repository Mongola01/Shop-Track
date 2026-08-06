# ShopTrack

**Enterprise Point of Sale & Inventory Management System**

ShopTrack is a full-stack, production-ready platform for retail operations — combining a NestJS backend with a React frontend to deliver real-time inventory tracking, sales management, automated alerts, and receipt generation.

---

## Table of Contents

1. [What ShopTrack Solves](#what-shoptrack-solves)
2. [System Architecture](#system-architecture)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Database Schema](#database-schema)
6. [Backend Modules](#backend-modules)
7. [Frontend Application](#frontend-application)
8. [Authentication & Authorization](#authentication--authorization)
9. [Async Processing & Queues](#async-processing--queues)
10. [Getting Started](#getting-started)
11. [Configuration](#configuration)
12. [API Reference](#api-reference)
13. [Frontend Routes](#frontend-routes)
14. [Deployment](#deployment)
15. [Development](#development)

---

## What ShopTrack Solves

Small-to-medium retail shops face persistent operational challenges that manual tracking cannot solve at scale:

- **Stock-Out Risk**: Relying on manual checks means products run out unnoticed, resulting in lost sales and customer dissatisfaction.
- **No Audit Trail**: Spreadsheet-based tracking fragments sales records. When items go missing or disputes arise, there is no reliable chain of evidence.
- **Communication Gaps**: Critical events like low stock or daily summaries are communicated verbally or via ad-hoc messages, leading to delayed reordering.
- **Inefficient Receipts**: Generating receipts requires printing equipment or manual note-taking. Customers often leave without proof of purchase.
- **Scalability Ceiling**: Basic scripts or monolithic applications cannot scale to multiple attendants or locations. There is no role-based access control, no concurrency protection, and no mechanism to handle simultaneous sales without corrupting stock levels.

ShopTrack addresses every pain point with a robust, scalable, and automated platform.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Client Layer                               │
│  ┌─────────────────────────┐    ┌──────────────────────────────┐   │
│  │   React Frontend        │    │   API Consumers              │   │
│  │   (Vite + Tailwind)     │    │   (Postman, Mobile, etc.)    │   │
│  └─────────────────────────┘    └──────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      NestJS Backend API                             │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Controllers                                                 │  │
│  │  Auth · Users · Products · Sales · Restocks · Health         │  │
│  └──────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Services & Guards                                            │  │
│  │  JWT Auth · Role-Based Access · Validation · Throttling      │  │
│  └──────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Background Processing                                        │  │
│  │  BullMQ Queues · PDF Generation · Email Delivery             │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   PostgreSQL    │ │     Redis       │ │   Resend API    │
│   (Primary DB)  │ │ (Cache + Queues)│ │   (Email)       │
│                 │ │                 │ │                 │
│ Users · Products │ │ BullMQ Workers  │ │ PDF Receipts    │
│ Sales · Restocks │ │ Session Cache   │ │ Low-Stock Alerts│
│ Notifications   │ │ Rate Limit      │ │ Daily Reports   │
└─────────────────┘ └─────────────────┘ └─────────────────┘
```

### Key Design Patterns

- **Event-Driven Side Effects**: Sales trigger async queue jobs for receipts and low-stock alerts without blocking the HTTP response.
- **Caching**: Admin lists cached in Redis (10-min TTL) to reduce database load during transactional paths.
- **Circuit Breaker**: Email service uses `opossum` to fail fast when the Resend API is degraded.
- **Rate Limiting**: Auth endpoints protected with `@nestjs/throttler` (10 requests/minute per IP).
- **ACID Compliance**: Prisma ORM transaction model guarantees stock levels and sale records never diverge, even under concurrent access.

---

## Technology Stack

### Backend

| Component | Technology |
|-----------|-----------|
| Framework | NestJS v11 |
| Language | TypeScript |
| ORM | Prisma |
| Database | PostgreSQL 16 |
| Cache & Queues | Redis 7 (ioredis + BullMQ) |
| Authentication | JWT + Passport |
| Email | Resend API |
| PDF Generation | PDFKit |
| API Docs | Swagger |
| Validation | class-validator + class-transformer |
| Rate Limiting | @nestjs/throttler |
| Circuit Breaker | opossum |

### Frontend

| Component | Technology |
|-----------|-----------|
| Framework | React 19 |
| Build Tool | Vite |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Routing | React Router DOM v7 |
| HTTP Client | Axios |
| Charts | Recharts |
| Icons | Lucide React |
| PWA | vite-plugin-pwa |

---

## Project Structure

```
Shop-Track/
├── docker-compose.yml          # PostgreSQL + Redis containers
├── prisma.config.ts            # Prisma configuration
├── backend/                    # NestJS API server
│   ├── src/
│   │   ├── auth/               # Authentication, JWT, guards, roles
│   │   ├── users/              # User management
│   │   ├── products/           # Product inventory CRUD
│   │   ├── sales/              # Sales transactions + returns
│   │   ├── restocks/           # Inventory replenishment
│   │   ├── pdf/                # PDF receipt generation
│   │   ├── email/              # Email service (Resend)
│   │   ├── notifications/      # Notification tracking
│   │   ├── queues/             # BullMQ background workers
│   │   ├── cache/              # Redis caching layer
│   │   ├── health/             # Health check endpoint
│   │   ├── redis/              # Redis connection wrapper
│   │   ├── prisma/             # Prisma ORM module
│   │   └── common/             # Filters, interceptors, validation
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   └── seed.ts             # Database seeding
│   └── .env.example            # Backend environment template
└── frontend/                   # React SPA
    ├── src/
    │   ├── pages/              # Route pages (Dashboard, Products, Sales, etc.)
    │   ├── components/         # Reusable UI components
    │   │   ├── layout/         # AppLayout, Navigation, TopBar
    │   │   └── ui/             # Button, Input, Modal, Badge, Spinner
    │   ├── context/            # React Context (Auth, Theme, Toast)
    │   ├── lib/                # API clients, utilities, config
    │   ├── types/              # TypeScript interfaces
    │   └── assets/             # Logos, images
    └── index.html              # Entry point with font imports
```

---

## Database Schema

### Models

| Model | Description |
|-------|-------------|
| **User** | Staff accounts with Admin/Attendant roles, password reset tokens |
| **Product** | Inventory items with name, price, unit cost, quantity, category, active status |
| **Sale** | Completed transactions with unit price, unit cost, total amount, return tracking |
| **Restock** | Inventory replenishment records with quantity and unit cost |
| **Notification** | Email/in-app/push notification records with lifecycle tracking |

### Enums

| Enum | Values |
|------|--------|
| `Role` | `Admin`, `Attendant` |
| `NotificationType` | `SaleReceipt`, `LowStockAlert`, `DailyReport`, `SystemAlert` |
| `NotificationStatus` | `Pending`, `Sent`, `Delivered`, `Failed` |
| `NotificationChannel` | `Email`, `InApp`, `Push` |

### Key Relationships

- A `User` can create many `Sales`, `Restocks`, and `Notifications`
- A `Product` can have many `Sales` and `Restocks`
- A `Sale` can be returned (linked to the user who processed the return)
- A `Product` tracks who last updated it via `updatedById`

---

## Backend Modules

### Auth Module
- Initial admin setup (one-time bootstrap)
- Username/email + password login
- JWT token generation (24h expiry)
- Forgot password / reset password via email token
- Password hashing with bcrypt

### Users Module
- CRUD operations for staff accounts
- Role-based access (Admin/Attendant)
- Admin-only user management endpoints

### Products Module
- Full CRUD for inventory items
- Search by name, category, or description
- Category filtering with dynamic category support
- Low-stock threshold queries (configurable, default: 5 units)
- Soft delete via deactivation

### Sales Module
- Record new sales (auto-decrements stock in transaction)
- Sales history (Admin sees all, Attendant sees own)
- Sales summary (revenue, cost, gross profit)
- Sales by product breakdown
- Receipt generation and retrieval
- Return/refund processing (restores stock)
- Sale deletion with stock restoration

### Restocks Module
- Record inventory additions with unit cost tracking
- View restock history with product details
- Cost calculation for incoming stock

### PDF Module
- Receipt generation using PDFKit
- Printable transaction receipts

### Notifications Module
- Full notification lifecycle tracking
- Support for Email, In-App, and Push channels
- Filtering by type, status, channel, recipient, and date
- Unread count tracking per user

### Queues Module
- BullMQ integration for async email processing
- Low-stock alert queue
- Receipt generation and delivery queue
- Dead-letter queue for failed jobs
- Circuit breaker protection for external email service

### Cache Module
- Redis-based caching for frequently accessed data
- Configurable TTL policies

### Health Module
- Service health check endpoint
- Database connectivity verification

---

## Frontend Application

### Pages

| Route | Access | Description |
|-------|--------|-------------|
| `/login` | Public | Authentication with username/email |
| `/setup` | Public | Initial admin account creation |
| `/forgot-password` | Public | Password reset request |
| `/reset-password` | Public | Password reset with token |
| `/dashboard` | Protected | KPI overview, recent transactions, low-stock alerts |
| `/products` | Protected | Product inventory management with search/filter |
| `/sales` | Protected | New sale recording + transaction history with returns |
| `/alerts` | Protected | Low-stock warnings and system notifications |
| `/restocks` | Protected | Inventory replenishment tracking |
| `/users` | Admin only | Staff management and role assignment |

### Features

- **Responsive Design**: Desktop sidebar navigation + mobile bottom navigation
- **Dark/Light Theme**: System-wide theme toggle with CSS custom properties
- **Real-time Updates**: Auto-refresh after CRUD operations
- **Toast Notifications**: Context-based toast system for user feedback
- **Search & Filter**: Client-side search with debounced input
- **Modal Forms**: Clean modal-based create/edit flows
- **PWA Support**: Installable as a Progressive Web App
- **Offline Caching**: Service worker for API response caching

---

## Authentication & Authorization

- **JWT-based authentication** with Bearer tokens
- **Role-based access control** via NestJS guards and decorators
- **Two roles**:
  - `Admin`: Full access to all endpoints
  - `Attendant`: Can view products, record sales, process returns, view own sales
- **Protected routes** on frontend with redirect logic
- **401 handling**: Automatic token cleanup and redirect to login
- **Password reset** via time-limited email tokens

---

## Async Processing & Queues

ShopTrack uses **BullMQ** (Redis-backed) for background job processing:

### Queues

| Queue | Purpose | Retry Policy |
|-------|---------|--------------|
| `email` | Generic email sending | 3 attempts, exponential backoff |
| `low-stock-alerts` | Low stock notification emails | 3 attempts |
| `receipts` | PDF receipt generation + delivery | 3 attempts |

### Dead-Letter Queue

Failed jobs (after 3 retries) are moved to dead-letter queues for manual inspection and reprocessing.

### Worker Service

The `EmailWorkerService` processes all queues concurrently with structured logging, error handling, and automatic retry logic.

---

## Getting Started

### Prerequisites

| Tool | Minimum Version |
|------|-----------------|
| Node.js | 22.x |
| npm | 10.x |
| PostgreSQL | 15.x |
| Redis | 7.x |
| Docker & Docker Compose | 24.x+ |

### Option 1: Docker Compose (Recommended)

```bash
# Clone the repository
git clone <repo-url>
cd Shop-Track

# Start infrastructure
docker compose up -d

# Install backend dependencies
cd backend
cp .env.example .env
npm install

# Run migrations and seed
npx prisma migrate dev
npx prisma db seed

# Start backend
npm run start:dev

# In another terminal, start frontend
cd frontend
npm install
npm run dev
```

### Option 2: Local Development

```bash
# Ensure PostgreSQL and Redis are running locally
# Update DATABASE_URL and REDIS_URL in backend/.env

# Backend
cd backend
npm install
npx prisma migrate dev
npm run start:dev

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

---

## Configuration

### Backend Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | JWT signing secret (must not be default in production) |
| `RESEND_API_KEY` | Yes | Resend API key for email delivery |
| `EMAIL_FROM` | No | Sender email address |
| `PORT` | No | App port (default: 3000) |
| `REDIS_URL` | Yes | Redis connection URL for queues and caching |

### Frontend Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_CURRENCY_CODE` | `MWK` | Currency symbol displayed in UI |
| `VITE_TAX_RATE` | `0.05` | Sales tax rate (5%) |
| `VITE_LOW_STOCK_THRESHOLD` | `5` | Units below which stock is considered low |
| `VITE_PRODUCT_LIMIT` | `200` | Default product fetch limit |
| `VITE_MIN_USERNAME_LENGTH` | `8` | Minimum username length |
| `VITE_MIN_PASSWORD_LENGTH` | `6` | Minimum password length |
| `VITE_DEFAULT_ROLE` | `Attendant` | Default role for new users |

---

## API Reference

Base URL: `http://localhost:3000/api/v1`

Swagger Documentation: `http://localhost:3000/api`

### Authentication Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/auth/setup` | No (once) | Bootstrap first admin account |
| POST | `/api/v1/auth/login` | No | Authenticate and receive JWT |
| POST | `/api/v1/auth/forgot-password` | No | Send password reset token |
| POST | `/api/v1/auth/reset-password` | No | Reset password using token |
| GET | `/api/v1/auth/status` | No | Check if admin setup is required |

### User Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/users` | Admin | List users (filter by search, role) |
| GET | `/api/v1/users/:id` | Admin | Get user details |
| POST | `/api/v1/users` | Admin | Create staff account |
| PATCH | `/api/v1/users/:id` | Admin | Update user details |
| DELETE | `/api/v1/users/:id` | Admin | Delete user |

### Product Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/products` | Admin, Attendant | List products (search, category, pagination) |
| GET | `/api/v1/products/low-stock` | Admin, Attendant | List products below threshold |
| GET | `/api/v1/products/:id` | Admin, Attendant | Get product details |
| POST | `/api/v1/products` | Admin | Create product |
| PATCH | `/api/v1/products/:id` | Admin | Update product |
| PATCH | `/api/v1/products/:id/deactivate` | Admin | Deactivate product |
| DELETE | `/api/v1/products/:id` | Admin | Delete product |

### Sales Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/sales` | Admin, Attendant | Record new sale |
| GET | `/api/v1/sales` | Admin, Attendant | List sales (Admin: all, Attendant: own) |
| GET | `/api/v1/sales/summary` | Admin | Revenue, cost, profit summary |
| GET | `/api/v1/sales/summary/by-product` | Admin | Sales breakdown per product |
| GET | `/api/v1/sales/:id/receipt` | Admin, Attendant | Get receipt details |
| DELETE | `/api/v1/sales/:id` | Admin | Delete sale (restores stock) |
| POST | `/api/v1/sales/:id/return` | Admin, Attendant | Process return/refund |

### Restock Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/restocks` | Admin, Attendant | List restock records |
| POST | `/api/v1/restocks` | Admin, Attendant | Add inventory to product |

### Notification Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/notifications` | Admin | Create notification |
| GET | `/api/v1/notifications` | Admin | List notifications (filterable) |
| GET | `/api/v1/notifications/unread/:recipientId` | Admin, Attendant | Get unread count |
| GET | `/api/v1/notifications/:id` | Admin | Get notification by ID |
| PATCH | `/api/v1/notifications/:id/mark-sent` | Admin | Mark as sent |
| PATCH | `/api/v1/notifications/:id/mark-read` | Admin, Attendant | Mark as read |
| PATCH | `/api/v1/notifications/:id/mark-failed` | Admin | Mark as failed |
| DELETE | `/api/v1/notifications/:id` | Admin | Delete notification |

### Health Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/health` | No | Service health check |

---

## Frontend Routes

| Route | Access | Page |
|-------|--------|------|
| `/login` | Public | Authentication |
| `/setup` | Public | Initial admin setup |
| `/forgot-password` | Public | Password reset request |
| `/reset-password` | Public | Password reset |
| `/dashboard` | Protected | Daily overview with KPIs |
| `/products` | Protected | Product inventory management |
| `/sales` | Protected | New sale + transaction history |
| `/alerts` | Protected | Low-stock warnings |
| `/restocks` | Protected | Restock records |
| `/users` | Admin only | Staff management |

---

## Deployment

### Docker

```bash
docker build -t shoptrack ./backend
docker run -p 3000:3000 --env-file backend/.env shoptrack
```

### Docker Compose

```bash
docker compose up -d
```

### Environment Requirements

| Service | Port | Purpose |
|---------|------|---------|
| Backend API | 3000 | HTTP API |
| PostgreSQL | 5438 | Primary database |
| Redis | 6381 | Queues + caching |
| Frontend | 5173 | React development server |

---

## Development

### Running Tests

```bash
# Backend tests
cd backend
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:cov

# E2E tests
npm run test:e2e
```

### Linting

```bash
# Backend
cd backend
npm run lint

# Frontend
cd frontend
npm run lint
```

### Database Migrations

```bash
cd backend

# Create migration
npx prisma migrate dev --name your_migration_name

# Apply migrations
npx prisma migrate deploy

# Seed database
npx prisma db seed
```

### Code Standards

- **Backend**: NestJS with TypeScript, Prisma ORM, JWT authentication
- **Frontend**: React 19 with TypeScript, Tailwind CSS v4
- **Validation**: class-validator on backend, React Hook Form patterns on frontend
- **API Style**: RESTful with consistent naming conventions
- **Error Handling**: Global exception filters with structured JSON responses
- **Logging**: Structured JSON logging via interceptors

---

## License

UNLICENSED — Private repository
