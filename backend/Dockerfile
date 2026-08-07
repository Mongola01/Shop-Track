FROM node:20-bullseye

WORKDIR /app

RUN apt-get update -y && apt-get install -y openssl libssl1.1 && rm -rf /var/lib/apt/lists/*

ENV PRISMA_BINARY_TARGET=debian-openssl-3.0.x

COPY package*.json ./
RUN rm -rf node_modules package-lock.json && npm install

COPY . .
RUN rm -rf node_modules/.prisma && npx prisma generate
RUN npm run build

EXPOSE 3000

CMD ["node", "dist/src/main"]
