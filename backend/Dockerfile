# ── Stage 1: Build ────────────────────────────────────────────────────────────
# Install ALL deps (including devDependencies) so the `nest` CLI is available.
FROM node:22-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY . .
RUN npx prisma generate
RUN npx prisma migrate deploy
RUN npm run build

# ── Stage 2: Production Runtime ───────────────────────────────────────────────
# Clean install of production-only deps for a lean final image.
FROM node:22-slim AS runtime

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma/
RUN npx prisma generate

EXPOSE 3000

CMD ["node", "dist/src/main"]
