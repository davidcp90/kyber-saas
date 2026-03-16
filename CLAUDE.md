# Kyber — Claude Code Guidelines

## Project Overview

Full-stack SaaS starter template. Brutalist design. Three services orchestrated by Docker Compose:
- **Frontend:** Astro 6 + React 19 + Tailwind 4 on port 4321
- **Backend:** NestJS 11 + Prisma 7 on port 3000
- **Database:** PostgreSQL 16 on port 5432

## Architecture

```
frontend (Astro SSR) <--HTTP--> backend (NestJS) <--SQL--> postgres
```

- Astro pages do SSR session checks against the backend to protect routes.
- React components (`*.tsx`) are used only for interactive client-side elements (auth forms).
- Static/server pages are `.astro` files.

## Key Files

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Orchestrates all services |
| `backend/prisma/schema.prisma` | Database schema |
| `backend/src/auth/auth.ts` | Better Auth server config |
| `backend/src/main.ts` | NestJS bootstrap, CORS config |
| `frontend/src/lib/auth-client.ts` | Better Auth client config |
| `frontend/src/styles/global.css` | Tailwind + brutalist CSS variables |
| `frontend/src/pages/dashboard/index.astro` | Protected route example |
| `specs/saas-template.sdd.md` | Full design document |

## Coding Conventions

### Frontend

- **Pages** go in `frontend/src/pages/` as `.astro` files.
- **Reusable UI** goes in `frontend/src/components/ui/` as `.astro` components.
- **Feature components** with interactivity go in `frontend/src/components/features/` as `.tsx`.
- Use Tailwind utilities. Do not write raw CSS unless adding a design token to `global.css`.
- Brutalist style: `border-2 border-black rounded-none` on containers; hard shadow `shadow-[4px_4px_0px_0px_#000]`; no `rounded-*` classes.

### Backend

- Follow NestJS modular architecture: one folder per domain, with `*.module.ts`, `*.controller.ts`, `*.service.ts`.
- All new modules must be imported in `app.module.ts`.
- Database access exclusively through the injected `PrismaService`.
- Auth is handled entirely by Better Auth — do not write custom JWT logic.

### Database

- Schema changes go in `backend/prisma/schema.prisma`.
- Always create a migration: `npx prisma migrate dev --name <description>`.
- Never edit migration files after they are committed.

## Common Tasks

### Add a new backend endpoint

1. Generate a module: `cd backend && npx nest g module <name>`
2. Add controller and service: `npx nest g controller <name>` / `npx nest g service <name>`
3. Import the module in `app.module.ts` if not auto-added.

### Add a new frontend page

Create `frontend/src/pages/<name>.astro`. For protected pages, copy the session-check pattern from `dashboard/index.astro`.

### Add a new database model

1. Edit `backend/prisma/schema.prisma`.
2. Run `docker compose exec backend npx prisma migrate dev --name <description>`.
3. Regenerate the client: `docker compose exec backend npx prisma generate`.

### Add an OAuth provider

Extend the `auth` object in `backend/src/auth/auth.ts` using a Better Auth social plugin. Update the frontend auth client in `frontend/src/lib/auth-client.ts` accordingly.

## Environment Variables

All secrets are in `docker-compose.yml` for local dev. For production, use a `.env` file or secrets manager. Never commit real secrets.

Required backend vars: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `FRONTEND_URL`.
Required frontend vars: `PUBLIC_API_URL`.

## Running the Project

```bash
pnpm install          # install all workspace deps (run once)
pnpm dev              # start all services via docker compose
pnpm migrate          # run pending migrations
pnpm migrate:new <n>  # create a named migration
pnpm studio           # open Prisma Studio on :5555
pnpm logs             # tail all container logs
pnpm down             # stop all services
pnpm reset            # stop + wipe database
```

## Design System Quick Reference

```
Colors (in global.css @theme; change hex values to switch):
  Background:   #ffffff / #f0f0f0
  Text/Border:  #000000
  brand-primary:  default #00ff00 (green) — use bg-brand-primary, text-brand-primary
  brand-secondary: default #ff00ff (pink) — use bg-brand-secondary, text-brand-secondary
  Error:        #ff0000

Components:
  Container:  border-2 border-black bg-white p-4
  Button:     bg-black text-white border-2 border-black rounded-none hover:bg-white hover:text-black
  Input:      border-2 border-black p-2 rounded-none focus:ring-0
  Shadow:     shadow-[4px_4px_0px_0px_#000]
```
