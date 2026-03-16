FROM node:20-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy workspace manifests first for layer caching
COPY package.json pnpm-workspace.yaml ./
COPY pnpm-lock.yaml* ./
COPY frontend/package.json ./frontend/
COPY backend/package.json ./backend/

RUN pnpm install

# Source is provided by docker-compose volume mount in dev
# Copy here so the image works standalone too
COPY frontend ./frontend

WORKDIR /app/frontend

EXPOSE 4321
ENV HOST=0.0.0.0
ENV PORT=4321
CMD ["pnpm", "run", "dev"]
