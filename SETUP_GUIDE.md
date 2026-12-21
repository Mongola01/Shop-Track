# Shop-Track Setup Guide

This guide explains how to run Shop-Track locally on Windows. The app has a NestJS API, a React frontend, PostgreSQL, and Redis.

## Requirements

- Node.js 22.x and npm 10.x
- Docker Desktop with Docker Compose
- Git (only needed when cloning the repository)

## 1. Start PostgreSQL and Redis

Open PowerShell in the project root (the folder containing `docker-compose.yml`) and run:

```powershell
docker compose up -d
```

The compose file starts PostgreSQL on port `5438` and Redis on port `6381`. Check container status with `docker compose ps`.

## 2. Configure and start the backend

In the same PowerShell window:

```powershell
cd backend
Copy-Item .env.example .env
```

Open `backend/.env` and set the Redis URL to the port exposed by Docker Compose:

```env
REDIS_URL=redis://localhost:6381
```

The example `DATABASE_URL` already points to the compose database. Email credentials are optional for local setup; email delivery will need a valid Resend API key if you want to use those features.

Install packages, create the database schema, seed demo records, and start the API:

```powershell
npm install
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

Keep this terminal open. The backend listens on `http://localhost:3000`. Swagger API documentation is at `http://localhost:3000/api`.

## 3. Start the frontend

Open a second PowerShell window in the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the backend at port `3000`.

## Demo sign-in

The seed script creates these accounts:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@shoptrack.local` | `admin123` |
| Attendant | `attendant@shoptrack.local` | `attendant123` |

It also creates five sample products, including low-stock and out-of-stock examples. The seed script creates products each time it runs, so avoid running it repeatedly against the same database if you do not want duplicate products.

## Stop or reset the local services

Stop the containers while keeping their data:

```powershell
docker compose down
```

To also remove the database and Redis data volumes and start fresh, run:

```powershell
docker compose down -v
```

This permanently removes the local data stored in those volumes.

## Troubleshooting

- **Database connection fails:** make sure Docker Desktop is running and `docker compose ps` shows the database container as healthy/running. Check that `DATABASE_URL` uses port `5438`.
- **Redis connection fails:** check that `REDIS_URL` in `backend/.env` is `redis://localhost:6381`.
- **Frontend cannot reach API:** make sure the backend is running on port `3000`; Vite forwards `/api` requests there.
- **Port is already in use:** stop the other process using the port or change the relevant port mapping/configuration before restarting.
