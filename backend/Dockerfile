FROM node:20-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy workspace manifests first for layer caching
COPY package.json pnpm-workspace.yaml ./
COPY pnpm-lock.yaml* ./
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/

RUN pnpm install

# Generate Prisma client from schema
COPY backend/prisma ./backend/prisma
RUN cd backend && npx prisma generate

# Source is provided by docker-compose volume mount in dev
# Copy here so the image works standalone too
COPY backend ./backend

WORKDIR /app/backend

EXPOSE 3000
CMD ["pnpm", "run", "start:dev"]
