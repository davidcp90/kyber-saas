# Kyber

> In the Star Wars universe, a kyber crystal is the core component of every lightsaber — rare, powerful, and the difference between a weapon and a masterpiece.
>
> **Kyber is the core component of your SaaS.** Drop it in, focus your energy, and ship something that cuts.

---

## What is Kyber?

A full-stack SaaS template built for developers who want to skip the boilerplate and get straight to building their product. Authentication, a protected dashboard, a brutalist design system, and a production-ready Docker setup — all wired together and ready to channel.

Just like a kyber crystal gives a Jedi their lightsaber, Kyber gives your SaaS its power source.

## The Crystal's Components

Every lightsaber has its crystal. Every Kyber project has its stack.

| Layer | Crystal |
|-------|---------|
| Frontend | Astro 6, React 19, Tailwind CSS 4 |
| Backend | NestJS 11, Prisma 7 |
| Auth | Better Auth (email/password) |
| Database | PostgreSQL 16 |
| Infra | Docker Compose, pnpm workspaces |

## Design: Brutalist by Default

No rounded corners. No soft shadows. No decorative noise. Just raw, high-contrast, unapologetic UI that lets your product speak for itself.

- Hard borders, hard shadows (`4px 4px 0px 0px #000`)
- Black, white, brand-primary (default green), brand-secondary (default pink); change in `frontend/src/styles/global.css` to switch
- Bold uppercase headings — like a weapon, not a toy

## Ignite Your Blade

**Prerequisites:** [Docker Desktop](https://www.docker.com/get-started), Node.js 20+, pnpm (`npm i -g pnpm`)

```bash
git clone <your-repo-url> my-saas
cd my-saas
pnpm install      # assemble the components
pnpm setup        # forge your secret key
pnpm dev          # ignite
pnpm migrate      # initialize the crystal matrix (run once containers are up)
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:4321 |
| Backend API | http://localhost:3000 |
| PostgreSQL | localhost:5432 |

## Local Development (without Docker)

```bash
# Backend
cp .env.example .env
pnpm be           # hot reload

# Frontend
pnpm fe
```

## Crystal Structure

```
kyber/
├── docker-compose.yml
├── specs/                           # Design documents for every feature
│   └── saas-template.sdd.md
├── backend/
│   ├── prisma/
│   │   └── schema.prisma            # User, Session, Account, VerificationToken
│   └── src/
│       ├── auth/                    # Better Auth — session management
│       ├── prisma/                  # Database service
│       ├── app.module.ts
│       └── main.ts
└── frontend/
    └── src/
        ├── pages/
        │   ├── index.astro          # Landing page
        │   ├── login.astro
        │   ├── signup.astro
        │   └── dashboard/
        │       └── index.astro      # Protected — SSR session check
        ├── components/
        │   ├── ui/                  # Button, Card
        │   └── features/auth/       # AuthForms (React)
        ├── layouts/
        │   └── Layout.astro
        └── lib/
            └── auth-client.ts       # Auth client config
```

## Authentication

Better Auth handles all auth flows out of the box.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/sign-up/email` | Register |
| POST | `/api/auth/sign-in/email` | Login |
| POST | `/api/auth/sign-out` | Logout |
| GET | `/api/auth/session` | Get current session |

Sessions use HttpOnly cookies with `SameSite=Lax`.

## Environment Variables

### Backend

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | 32-char secret for signing sessions (`pnpm setup` generates this) |
| `BETTER_AUTH_URL` | Backend base URL |
| `FRONTEND_URL` | Frontend origin for CORS |

### Frontend

| Variable | Description |
|----------|-------------|
| `PUBLIC_API_URL` | Backend API URL |

## Commands

All commands run from the project root.

```bash
# Core
pnpm dev               # Start all services
pnpm up                # Start detached
pnpm down              # Stop all services
pnpm reset             # Stop and wipe the database

# Logs
pnpm logs              # All containers
pnpm logs:be           # Backend only
pnpm logs:fe           # Frontend only

# Database
pnpm migrate           # Run pending migrations
pnpm migrate:new <n>   # Create a named migration
pnpm studio            # Prisma Studio on :5555
pnpm db:generate       # Regenerate Prisma client

# Containers
pnpm shell:be          # Shell into backend
pnpm shell:fe          # Shell into frontend

# Quality
pnpm test              # All packages
pnpm lint              # All packages
pnpm build             # All packages
```

## Claude Code — Your Kyber Holocron

This template ships with Claude Code commands and agents under `.claude/` — a holocron of architectural knowledge that keeps every feature you build consistent with the crystal's structure.

### Slash Commands

| Command | Example | What it does |
|---------|---------|-------------|
| `/feature <name>` | `/feature billing` | Full scaffold: spec + module + model + page + components |
| `/spec <name>` | `/spec referral system` | Generates a detailed SDD in `specs/` |
| `/page <name>` | `/page user settings` | New Astro page with automatic session protection |
| `/module <name>` | `/module posts` | NestJS module/controller/service/DTOs |
| `/model <name>` | `/model post` | Prisma model + migration |
| `/add-oauth <provider>` | `/add-oauth github` | OAuth provider wired end-to-end |
| `/review` | `/review` | Architecture + design audit saved to `specs/` |
| `/suggest-features` | `/suggest-features` | 30 prioritized feature ideas for your SaaS |

### Agents

| Agent | Role |
|-------|------|
| `architect` | Guards the structure — reviews every change against the architecture rules |
| `spec-writer` | Writes full design docs before a single line of code is touched |
| `feature-builder` | Implements complete features end-to-end, convention-first |
| `design-enforcer` | Hunts down rounded corners and blurred shadows |

### Suggested Features

`specs/feature-suggestions.md` — 30 pre-analyzed features across 6 priority tiers, each with a `/spec` command ready to fire. Start with: billing, password reset, OAuth login, transactional email, user profile.

## Making It Yours

The crystal only works when it's aligned with the wielder.

1. **Rename** — find/replace `kyber` / `Kyber` across the codebase
2. **Recolor** — change `--color-accent` in `frontend/src/styles/global.css`
3. **Add auth providers** — `/add-oauth github` or edit `backend/src/auth/auth.ts`
4. **Add API routes** — `/module <name>`
5. **Add pages** — `/page <name>`
6. **Plan features** — `/spec <feature>` before writing any code

---

*The strongest lightsabers start with the right crystal.*
