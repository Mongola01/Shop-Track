# ── Stage 1: Build ────────────────────────────────────────────────────────────
# Install ALL deps (including devDependencies) so the `nest` CLI is available.
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build

# ── Stage 2: Production Runtime ───────────────────────────────────────────────
# Clean install of production-only deps for a lean final image.
FROM node:22-alpine AS runtime

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma/
RUN npx prisma generate

EXPOSE 3000

CMD ["node", "dist/src/main"]
