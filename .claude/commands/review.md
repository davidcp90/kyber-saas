Perform a comprehensive architecture and consistency review of the Kyber codebase.

Read all relevant source files and check each category below. Report findings as a structured list with severity: 🔴 Critical, 🟡 Warning, 🟢 Suggestion.

## 1. Backend Architecture

- Every NestJS module follows the module/controller/service/dto pattern
- All modules are imported in `app.module.ts`
- No raw SQL — all DB access goes through `PrismaService`
- Controllers delegate to services (no business logic in controllers)
- Auth endpoints are excluded from standard middleware (check `app.module.ts` middleware config)
- No secrets or credentials hardcoded in source files

## 2. Frontend Architecture

- All pages use `Layout.astro` as the root wrapper
- All protected pages have the session-check + redirect pattern at the top of the frontmatter
- Interactive components are `.tsx` files; static pages are `.astro` files
- No direct `fetch` calls from `.astro` pages to the DB — all data comes from the backend API
- `auth-client.ts` is the single source of truth for auth client config

## 3. Brutalist Design System

Check all `.astro` and `.tsx` files for violations:
- ❌ Any `rounded-*` class (should have zero border radius)
- ❌ Any `shadow-*` that is NOT `shadow-[4px_4px_0px_0px_#000]` (no blur shadows)
- ❌ Any color outside the palette: black, white, brand-primary, brand-secondary, `#ff0000` (use design tokens from global.css)
- ❌ Inline `style` attributes with CSS that should be a Tailwind class
- ✅ Buttons use `border-2 border-black` and invert on hover
- ✅ Inputs use `border-2 border-black rounded-none`
- ✅ Container cards use `border-2 border-black`

## 4. TypeScript Hygiene

- No `any` types used
- DTOs have proper types on all fields
- Astro page props are typed
- React component props interfaces are defined

## 5. Environment & Config

- No hardcoded `localhost` URLs in source files (should use env vars)
- All env vars used in code are documented in `.env.example`

## Output Format

```
## Architecture Review — [date]

### Backend
[findings]

### Frontend
[findings]

### Design System
[findings]

### TypeScript
[findings]

### Config
[findings]

### Summary
X critical issues, Y warnings, Z suggestions
```

Save the report to `specs/review-[YYYY-MM-DD].md`.
