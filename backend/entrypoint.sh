#!/bin/sh
set -e

echo "Cleaning Prisma cache..."
rm -rf node_modules/.prisma

echo "Generating Prisma client..."
npx prisma generate

echo "Running database migrations..."
npx prisma migrate deploy

echo "Starting application..."
node dist/src/main
