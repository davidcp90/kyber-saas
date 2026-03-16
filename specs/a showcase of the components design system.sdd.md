# Software Design Document (SDD): Component & Design System Showcase

## 1. Introduction

### 1.1 Purpose
This document specifies a **design system showcase page** for the Kyber SaaS template. The page serves as the single source of truth for the brutalist design system: it documents colors, typography, shadows, utility classes, and every reusable UI component. It enables developers and designers to discover components, copy patterns, and ensure consistency without hunting through the codebase. As a template, Kyber benefits from a visible, implementable style guide that new projects can follow or customize.

### 1.2 Scope
**In scope:**
- A new public Astro page (e.g. `/design` or `/design-system`) that showcases the design system.
- Sections for: design tokens (colors, shadows), typography, utility classes (e.g. `brutalist-card`, `brutalist-btn`, `brutalist-input`), and all existing UI components (`Button`, `Card`).
- Optional: minimal wrapper components (e.g. `Input.astro`, `Badge.astro`) **only** if needed to render examples on the showcase page without duplicating inline styles; otherwise examples may use raw HTML + Tailwind/utility classes.
- Use of existing `Layout.astro`; no new layout.
- Link to the showcase from the main landing page or footer (e.g. “Design system” or “Components”).

**Out of scope:**
- New backend modules, API endpoints, or database models.
- Authentication or authorization for the showcase (page is public).
- A separate design-system package or Storybook; the showcase is an in-app page.
- Documenting every feature component (e.g. `AuthForms`, `OrgSwitcher`); only the shared design tokens and `ui/` components are canonical. Feature components may be referenced as “usage in app” examples if desired.
- Interactive props panel or code generator; the page is primarily static documentation with copy-pasteable snippets.

### 1.3 Definitions
- **Design system:** The set of design tokens (colors, shadows), typography rules, and reusable UI components defined in `frontend/src/styles/global.css` and `frontend/src/components/ui/`.
- **Brutalist (design):** Aesthetic with raw visuals, heavy borders, high contrast (black/white), hard shadows (`4px 4px 0px 0px #000`), no border radius (`rounded-none`), and uppercase/bold headings.
- **Showcase page:** A single Astro page that renders live examples of each token and component with short labels and optional code snippets.

---

## 2. System Overview

### 2.1 Architecture
The showcase is a **frontend-only** feature. It is a static or server-rendered Astro page; no backend or database is involved. The page reads no user session and requires no API calls.

```mermaid
graph LR
    User[User Browser]
    Frontend[Astro Frontend :4321]
    User -->|GET /design| Frontend
    Frontend -->|No API / No DB| Frontend
```

Data/request flow:
1. User requests `/design` (or chosen path).
2. Astro serves the showcase page using `Layout.astro` and existing global CSS.
3. Page content is static: sections for tokens, typography, utilities, and components, each with visible examples.

### 2.2 Tech Stack Additions
- **None.** The feature uses only existing stack: Astro 6, Tailwind 4, existing `global.css` theme and utilities, and current `ui/` components. No new libraries or services.

---

## 3. System Design

### 3.1 Data Design
**No new data.** The showcase does not use the database or any backend state. All content is derived from:
- `frontend/src/styles/global.css` (tokens and utility classes),
- `frontend/src/components/ui/*.astro` (Button, Card),
- and any new minimal `ui/` components added solely for the showcase (e.g. `Input.astro`, `Badge.astro`), which are presentational only.

No Prisma models, migrations, or API data shapes are introduced.

### 3.2 Interface Design (API)
**No new API.** The showcase page does not call any backend endpoints. All rendering is static/SSR from Astro with no fetch to NestJS.

### 3.3 UI/UX Design

**Page list:**
- **Single page:** `frontend/src/pages/design.astro` (route: `/design`). Alternative path such as `design-system.astro` → `/design-system` is acceptable; the spec uses `/design` for brevity.

**Section breakdown and mapping to design system:**

| Section | Content | Design system reference |
|--------|---------|--------------------------|
| **Colors** | Swatches for `brand-black`, `brand-white`, `brand-primary`, `brand-secondary`, and error red `#ff0000`. Each swatch: 2px black border, hard shadow, label (e.g. `--color-brand-primary`). | CLAUDE.md “Design System Quick Reference” / `global.css` `@theme` |
| **Shadows** | Example blocks showing `--shadow-hard` (4px 4px 0 #000) and optional 2px variant. | `global.css` `--shadow-hard`, `.brutalist-btn:active` |
| **Typography** | Sample headings (h1–h6) and body/mono text. Uppercase, bold headings; mono for data. | `global.css` `@layer base`, CLAUDE.md typography |
| **Utility classes** | Live examples: a div with `brutalist-card`, a button with `brutalist-btn`, an input with `brutalist-input`. Short note: “Use these classes for consistency.” | `global.css` `.brutalist-card`, `.brutalist-btn`, `.brutalist-input` |
| **Button component** | `<Button>`, `<Button href="...">` (link variant), and primary variant (e.g. `class="bg-black text-white hover:bg-white hover:text-black ..."`). Show default and primary. | `components/ui/Button.astro` |
| **Card component** | `<Card>` with default styling; optional accent variants (e.g. `class="bg-brand-secondary"`, `class="bg-brand-primary"`). | `components/ui/Card.astro` |
| **Input / Badge (if added)** | If `Input.astro` or `Badge.astro` are introduced for the showcase, one example each with a short note. | New files in `components/ui/` |

**Layout and style:**
- Use `Layout.astro`; no sidebar or dashboard chrome.
- Page title: e.g. “Design system” or “Components & design system”.
- Sections separated by clear headings (h2); each section has a bordered container (`border-2 border-black`, `shadow-[4px_4px_0px_0px_#000]`) so the page itself follows the brutalist style.
- Background: `bg-[#f0f0f0]` or `bg-brand-white`; avoid rounded corners and soft shadows.
- Optional: per-section code snippet (e.g. “Class: `brutalist-card`”) in a small monospace block.

### 3.4 Component Architecture

**Directory layout of new/updated frontend files:**

```
frontend/src/
├── pages/
│   └── design.astro                    # NEW: showcase page (route /design)
├── components/
│   └── ui/
│       ├── Button.astro                # EXISTING
│       ├── Card.astro                  # EXISTING
│       ├── Input.astro                 # OPTIONAL: only if used on showcase
│       └── Badge.astro                 # OPTIONAL: only if used on showcase
├── layouts/
│   └── Layout.astro                    # EXISTING (no change)
└── styles/
    └── global.css                      # EXISTING (no change)
```

**Optional components:**
- `Input.astro`: Single root element with `class="brutalist-input"` and spread props (e.g. `type`, `placeholder`, `name`). Add only if the team wants a reusable input in the design system; otherwise the showcase can use a raw `<input class="brutalist-input" />`.
- `Badge.astro`: Small label with `border-2 border-black`, optional variants (default, success green, error red). Add only if the showcase documents a canonical badge pattern; otherwise omit or use inline example.

No new feature components in `components/features/`. No new layouts.

---

## 4. Security

- **Auth:** None. The showcase page is public. No session check, no redirect to login.
- **Data validation:** N/A (no user input stored or sent to backend).
- **Rate limiting / abuse:** Not applicable; the page is static content. No forms that submit to the backend.

---

## 5. Infrastructure

- **Environment variables:** None. The showcase uses only existing frontend config (e.g. `PUBLIC_API_URL` is not required for this page).
- **External services:** None.
- **Docker / deployment:** No changes. The new page is served by the existing Astro frontend in Docker Compose.

---

## 6. Open Questions

1. **URL path:** Confirm route: `/design` vs `/design-system` vs `/components` (affects `pages/design.astro` vs `pages/design-system.astro` and any internal links).
2. **Navigation:** Should the main landing page (`index.astro`) or a shared footer include a link to the showcase (e.g. “Design system”, “Components”)? If yes, specify placement (footer only vs header + footer).
3. **Input/Badge components:** Should the project add canonical `Input.astro` and `Badge.astro` in `ui/` as part of this feature, or should the showcase only demonstrate utility classes and existing Button/Card?
4. **Code snippets:** Should each section include copy-pasteable code (e.g. `<Button href="/">Label</Button>`) in a `<pre>`/`<code>` block, or is visual example plus short label sufficient?

---

## Summary of key decisions

- **Single public page** at `/design` (or agreed path) with no backend or database.
- **Sections:** Colors, shadows, typography, utility classes, Button, Card, and optionally Input/Badge.
- **No new dependencies;** reuse existing Astro, Tailwind, `global.css`, and `ui/` components.
- **Optional small `ui/` additions** (Input, Badge) only if the team wants them as first-class design-system components; otherwise showcase uses inline examples.
- **Brutalist styling** applied to the showcase page itself (borders, hard shadows, no rounded corners) per CLAUDE.md.

**Open questions to resolve before implementation:** URL path, navigation link placement, whether to add `Input.astro`/`Badge.astro`, and whether to include per-section code snippets.
