Build a complete end-to-end feature called "$ARGUMENTS".

Follow the Kyber architecture exactly as described in CLAUDE.md. Execute these steps in order:

## Step 1 — Generate the spec

Create `specs/$ARGUMENTS.sdd.md` following the same structure as `specs/saas-template.sdd.md`. Include:
- Purpose and scope
- Data model (Prisma schema additions)
- API endpoints (NestJS routes)
- UI design (pages and components needed)
- Security considerations

## Step 2 — Database model

If the feature needs new data, add the model(s) to `backend/prisma/schema.prisma` following the existing patterns (cuid IDs, createdAt/updatedAt timestamps, cascade deletes). Then run:
```
docker compose exec backend npx prisma migrate dev --name add_$ARGUMENTS
```

## Step 3 — Backend module

Scaffold a NestJS module in `backend/src/$ARGUMENTS/` with these files:
- `$ARGUMENTS.module.ts` — NestJS module, imports PrismaModule
- `$ARGUMENTS.controller.ts` — REST controller with CRUD routes, uses `@Controller('api/v1/$ARGUMENTS')`
- `$ARGUMENTS.service.ts` — Business logic, injects PrismaService
- `dto/create-$ARGUMENTS.dto.ts` — DTO for creation
- `dto/update-$ARGUMENTS.dto.ts` — DTO for updates (Partial of create DTO)

Import the new module in `backend/src/app.module.ts`.

## Step 4 — Frontend page

Create `frontend/src/pages/$ARGUMENTS/index.astro`. If it is a protected page, use the session-check pattern from `frontend/src/pages/dashboard/index.astro` (fetch session from PUBLIC_API_URL, redirect to /login if null). Use `Layout.astro` as the wrapper.

## Step 5 — React components (if interactive)

If the page needs client-side interactivity, create `frontend/src/components/features/$ARGUMENTS/` with `.tsx` React components. Follow the `AuthForms.tsx` pattern: React hooks for state, `authClient` or `fetch` for API calls, redirect on success.

## Step 6 — Wire it up

Add any required navigation links to the dashboard sidebar and update `README.md` with the new routes.

After completing all steps, summarize what was created and any manual steps the developer still needs to take (e.g., env vars, external API keys).
