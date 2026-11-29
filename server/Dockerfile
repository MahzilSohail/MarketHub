# Backend image: Express + Prisma + BullMQ
FROM node:20-slim

# Prisma needs OpenSSL at runtime
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package*.json ./
COPY prisma ./prisma
RUN npm install
RUN npx prisma generate

COPY . .

# Folder for uploaded product images
RUN mkdir -p /app/uploads

EXPOSE 5000

# Apply database migrations, then start the API
CMD ["sh", "-c", "npx prisma migrate deploy && node src/index.js"]
