# Software Design Document (SDD): Organizations & Membership

## 1. Introduction

### 1.1 Purpose

This document specifies the design and implementation of multi-tenancy support for the Kyber SaaS template. It covers organization creation, membership management, role-based access control within organizations, invite-based onboarding, and active organization context scoping.

### 1.2 Scope

**Included:**
- Organization CRUD (create, read, update name/slug, delete)
- Membership management (list members, remove member, change role)
- Email invite flow (token generation, link acceptance, new-user path)
- Active organization switching (server-side persistence on `User`)
- Onboarding gate: redirect unauthenticated-or-org-less users to `/onboarding`
- Role system: `ADMIN` and `MEMBER`
- Organization settings page (admin only)
- Org switcher UI component in dashboard sidebar

**Explicitly excluded:**
- Billing, plan tiers, seat limits
- SSO / SAML
- OAuth-provider-level org mapping
- Real email delivery (console.log in dev; see Section 6)
- Sub-organizations or org hierarchies
- Audit logs
- Org-level resource types beyond membership (added by future features)

### 1.3 Definitions

| Term | Meaning |
|------|---------|
| Organization | A named tenant grouping one or more users |
| OrganizationMember | Join record linking a User to an Organization with a role |
| OrgRole | Enum: `ADMIN` or `MEMBER` |
| Active Organization | The organization currently selected by a user; stored as `activeOrganizationId` on `User` |
| Invite | A time-limited, token-gated record allowing a non-member to join an organization |
| Onboarding | The first-run flow that ensures every authenticated user belongs to at least one org |

---

## 2. System Overview

### 2.1 Architecture

```mermaid
graph TD
    Browser[User Browser]
    Astro[Astro SSR :4321]
    NestJS[NestJS API :3000]
    DB[(PostgreSQL :5432)]

    Browser -->|HTML/SSR| Astro
    Browser -->|XHR JSON cookie| NestJS
    Astro -->|SSR fetch + cookie forwarding| NestJS
    NestJS -->|Prisma SQL| DB

    subgraph Org Switch Flow
        Browser -->|POST /api/v1/organizations/switch| NestJS
        NestJS -->|UPDATE User.activeOrganizationId| DB
        NestJS -->|200 OK| Browser
        Browser -->|re-render dashboard| Astro
    end

    subgraph Invite Flow
        AdminBrowser[Admin Browser] -->|POST /api/v1/organizations/:id/invites| NestJS
        NestJS -->|INSERT OrganizationInvite| DB
        NestJS -->|console.log invite URL| NestJS
        InviteeBrowser[Invitee Browser] -->|GET /invites/:token| Astro
        Astro -->|POST /api/v1/invites/:token/accept| NestJS
        NestJS -->|INSERT OrganizationMember| DB
    end

    subgraph Onboarding Gate
        Astro -->|getSession| NestJS
        NestJS -->|session + activeOrganizationId| Astro
        Astro -->|redirect /onboarding if no active org| Browser
    end
```

### 2.2 Tech Stack Additions

| Package | Version | Purpose |
|---------|---------|---------|
| `nanoid` | `^5.0` | Generate cryptographically random 32-char invite tokens |

No other new packages are required. Email delivery is mocked via `console.log`. Nodemailer or a transactional email provider is deferred to production (see Section 6).

Install in backend: `pnpm --filter backend add nanoid`.

---

## 3. System Design

### 3.1 Data Design

#### 3.1.1 Schema changes

The following additions are made to `backend/prisma/schema.prisma`.

**New enum:**

```prisma
enum OrgRole {
  ADMIN
  MEMBER
}
```

**Modified `User` model** — add two fields (append to existing model):

```prisma
model User {
  id            String    @id
  name          String
  email         String    @unique
  emailVerified Boolean
  image         String?
  createdAt     DateTime
  updatedAt     DateTime

  sessions    Session[]
  accounts    Account[]
  preferences UserPreferences?

  // Organizations
  activeOrganizationId String?
  activeOrganization   Organization?        @relation("ActiveOrganization", fields: [activeOrganizationId], references: [id], onDelete: SetNull)
  memberships          OrganizationMember[]
}
```

**New `Organization` model:**

```prisma
model Organization {
  id        String   @id @default(cuid())
  name      String
  slug      String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  members  OrganizationMember[]
  invites  OrganizationInvite[]
  activeForUsers User[] @relation("ActiveOrganization")
}
```

`slug` rules: lowercase, alphanumeric + hyphens only, max 48 chars. Auto-generated from `name` at creation time if not supplied by the client. Enforced by service layer, not DB constraint beyond `@unique`.

**New `OrganizationMember` join table:**

```prisma
model OrganizationMember {
  id             String   @id @default(cuid())
  organizationId String
  userId         String
  role           OrgRole  @default(MEMBER)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  user         User         @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([organizationId, userId])
}
```

**New `OrganizationInvite` table:**

```prisma
model OrganizationInvite {
  id             String    @id @default(cuid())
  organizationId String
  invitedEmail   String
  token          String    @unique
  expiresAt      DateTime
  acceptedAt     DateTime?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  @@index([token])
  @@index([organizationId, invitedEmail])
}
```

`token` is 32 chars generated by `nanoid(32)`. `expiresAt` is set to `now() + 7 days` at creation. `acceptedAt` is null until the invite is accepted; once set, the token cannot be reused.

#### 3.1.2 Migration

```bash
npx prisma migrate dev --name add_organizations
npx prisma generate
```

---

### 3.2 Interface Design (API)

All routes are under `/api/v1/`. All routes require a valid `better-auth.session_token` cookie unless noted. The authenticated user's identity is resolved server-side from the session on every request.

#### 3.2.1 Helper: resolving active org

Every endpoint that operates on "the user's active org" (rather than an explicit `:orgId`) reads `user.activeOrganizationId` from the DB after session validation. If `activeOrganizationId` is null the endpoint returns `403 { error: "NO_ACTIVE_ORG" }`.

A shared NestJS guard `ActiveOrgGuard` performs this lookup and attaches `req.activeOrg: Organization` and `req.membership: OrganizationMember` to the request object.

A separate `OrgAdminGuard` extends `ActiveOrgGuard` and additionally checks `req.membership.role === OrgRole.ADMIN`, returning `403 { error: "INSUFFICIENT_ROLE" }` otherwise.

Both guards are applied per-route via `@UseGuards()`, not globally.

#### 3.2.2 Endpoint table

| # | Method | Path | Auth | Guards | Description |
|---|--------|------|------|--------|-------------|
| 1 | `POST` | `/api/v1/organizations` | session | none | Create a new organization |
| 2 | `GET` | `/api/v1/organizations/me` | session | ActiveOrgGuard | Get active organization details + caller's role |
| 3 | `PATCH` | `/api/v1/organizations/me` | session | OrgAdminGuard | Update org name and/or slug |
| 4 | `DELETE` | `/api/v1/organizations/me` | session | OrgAdminGuard | Delete active organization |
| 5 | `POST` | `/api/v1/organizations/switch` | session | none | Switch active organization |
| 6 | `GET` | `/api/v1/organizations/mine` | session | none | List all orgs the caller belongs to |
| 7 | `GET` | `/api/v1/organizations/me/members` | session | ActiveOrgGuard | List members of active org |
| 8 | `PATCH` | `/api/v1/organizations/me/members/:userId` | session | OrgAdminGuard | Change a member's role |
| 9 | `DELETE` | `/api/v1/organizations/me/members/:userId` | session | ActiveOrgGuard | Remove a member (or self-leave) |
| 10 | `GET` | `/api/v1/organizations/me/invites` | session | OrgAdminGuard | List pending invites for active org |
| 11 | `POST` | `/api/v1/organizations/me/invites` | session | OrgAdminGuard | Create an invite |
| 12 | `DELETE` | `/api/v1/organizations/me/invites/:inviteId` | session | OrgAdminGuard | Revoke a pending invite |
| 13 | `GET` | `/api/v1/invites/:token` | none | none | Fetch invite metadata (org name, email) |
| 14 | `POST` | `/api/v1/invites/:token/accept` | session | none | Accept an invite |

---

#### Endpoint details

**1. POST /api/v1/organizations**

Creates an org. The calling user becomes ADMIN. Sets `activeOrganizationId` to the new org if the user had no active org.

Request body:
```typescript
{
  name: string;   // 2–64 chars, required
  slug?: string;  // 2–48 chars, lowercase alphanumeric + hyphens; auto-generated from name if omitted
}
```

Response `201`:
```typescript
{
  id: string;
  name: string;
  slug: string;
  createdAt: string; // ISO 8601
  role: "ADMIN";
}
```

Errors:
- `400 { error: "VALIDATION_ERROR", fields: {...} }` — invalid name/slug
- `409 { error: "SLUG_CONFLICT" }` — slug already taken

---

**2. GET /api/v1/organizations/me**

Response `200`:
```typescript
{
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  role: "ADMIN" | "MEMBER";
  memberCount: number;
}
```

Errors:
- `403 { error: "NO_ACTIVE_ORG" }`

---

**3. PATCH /api/v1/organizations/me**

Request body (all fields optional, at least one required):
```typescript
{
  name?: string;  // 2–64 chars
  slug?: string;  // 2–48 chars, lowercase alphanumeric + hyphens
}
```

Response `200`: same shape as endpoint 2.

Errors:
- `400 { error: "VALIDATION_ERROR", fields: {...} }`
- `403 { error: "NO_ACTIVE_ORG" }` | `{ error: "INSUFFICIENT_ROLE" }`
- `409 { error: "SLUG_CONFLICT" }`

---

**4. DELETE /api/v1/organizations/me**

Deletes the active org. Cascade in DB removes `OrganizationMember` and `OrganizationInvite` rows. Sets `activeOrganizationId = null` for all users whose `activeOrganizationId` matched (handled by `onDelete: SetNull` on `User.activeOrganization`).

Response `204`: no body.

Errors:
- `403 { error: "NO_ACTIVE_ORG" }` | `{ error: "INSUFFICIENT_ROLE" }`

---

**5. POST /api/v1/organizations/switch**

Request body:
```typescript
{
  organizationId: string; // must be an org the caller is a member of
}
```

Response `200`:
```typescript
{
  activeOrganizationId: string;
}
```

Errors:
- `400 { error: "VALIDATION_ERROR" }` — missing or malformed `organizationId`
- `403 { error: "NOT_A_MEMBER" }` — caller is not a member of target org

---

**6. GET /api/v1/organizations/mine**

Returns all orgs the caller belongs to (across all memberships).

Response `200`:
```typescript
{
  organizations: Array<{
    id: string;
    name: string;
    slug: string;
    role: "ADMIN" | "MEMBER";
    isActive: boolean; // true if id === user.activeOrganizationId
  }>;
}
```

---

**7. GET /api/v1/organizations/me/members**

Response `200`:
```typescript
{
  members: Array<{
    userId: string;
    name: string;
    email: string;
    role: "ADMIN" | "MEMBER";
    joinedAt: string; // ISO 8601 (OrganizationMember.createdAt)
  }>;
}
```

---

**8. PATCH /api/v1/organizations/me/members/:userId**

Admin-only. Cannot demote self if last admin.

Request body:
```typescript
{
  role: "ADMIN" | "MEMBER";
}
```

Response `200`:
```typescript
{
  userId: string;
  role: "ADMIN" | "MEMBER";
}
```

Errors:
- `403 { error: "INSUFFICIENT_ROLE" }` | `{ error: "LAST_ADMIN" }` — demoting self when sole admin
- `404 { error: "MEMBER_NOT_FOUND" }` — target userId is not in this org

---

**9. DELETE /api/v1/organizations/me/members/:userId**

Removes a member. If `:userId` === caller's id, it is a self-leave. A user cannot leave if they are the last ADMIN (must promote another or delete the org).

Response `204`: no body.

Errors:
- `403 { error: "LAST_ADMIN" }` — last admin attempting to leave
- `403 { error: "INSUFFICIENT_ROLE" }` — non-admin trying to remove someone else
- `404 { error: "MEMBER_NOT_FOUND" }`

Side effect: if the removed/leaving user's `activeOrganizationId` pointed to this org, set it to another org they belong to (pick the most recently joined), or null if none.

---

**10. GET /api/v1/organizations/me/invites**

Returns only pending invites (not accepted, not expired).

Response `200`:
```typescript
{
  invites: Array<{
    id: string;
    invitedEmail: string;
    expiresAt: string;
    createdAt: string;
  }>;
}
```

---

**11. POST /api/v1/organizations/me/invites**

Rate limited: max 10 invites created per organization per 60 minutes. Implement with a dedicated `@Throttle()` decorator on this endpoint (override global 10/min). Note: the global throttle is per-user-IP; this per-org throttle must be implemented in the service layer by counting `OrganizationInvite` rows created in the last hour for the org.

If a pending, non-expired invite already exists for `invitedEmail` in this org, return `409` rather than creating a duplicate.

If the `invitedEmail` is already a member of the org, return `409 { error: "ALREADY_MEMBER" }`.

Request body:
```typescript
{
  email: string; // valid email, required
}
```

Response `201`:
```typescript
{
  id: string;
  invitedEmail: string;
  expiresAt: string;
  inviteUrl: string; // "http://localhost:4321/invites/<token>" — returned to admin, logged to console in dev
}
```

Side effect: `console.log(`[INVITE] ${inviteUrl}`)` in the service (dev only; replace with email dispatch in production).

Errors:
- `400 { error: "VALIDATION_ERROR" }`
- `409 { error: "ALREADY_MEMBER" }` | `{ error: "INVITE_EXISTS" }`
- `429 { error: "INVITE_RATE_LIMIT" }` — org has sent 10+ invites in the last hour

---

**12. DELETE /api/v1/organizations/me/invites/:inviteId**

Deletes the invite record. No-op if already accepted (return `404`).

Response `204`: no body.

Errors:
- `404 { error: "INVITE_NOT_FOUND" }`

---

**13. GET /api/v1/invites/:token**

Public endpoint (no auth required). Used by the frontend to show the invite landing page without requiring login first.

Response `200`:
```typescript
{
  organizationName: string;
  invitedEmail: string;
  expiresAt: string;
  alreadyAccepted: boolean;
  expired: boolean;
}
```

Returns `200` even for expired/accepted invites (so the frontend can show a human-readable error). Returns `404 { error: "INVITE_NOT_FOUND" }` only if the token does not exist in the DB.

---

**14. POST /api/v1/invites/:token/accept**

Requires session. Validates:
1. Token exists.
2. Token not expired (`expiresAt > now()`).
3. Token not already accepted (`acceptedAt` is null).
4. Caller's email matches `invitedEmail` (case-insensitive).

On success:
- Inserts `OrganizationMember` with role `MEMBER`.
- Sets `OrganizationInvite.acceptedAt = now()`.
- If caller has no `activeOrganizationId`, sets it to this org.

Response `200`:
```typescript
{
  organizationId: string;
  organizationName: string;
}
```

Errors:
- `400 { error: "INVITE_EXPIRED" }`
- `400 { error: "INVITE_ALREADY_ACCEPTED" }`
- `403 { error: "EMAIL_MISMATCH" }` — session email ≠ invitedEmail
- `409 { error: "ALREADY_MEMBER" }` — caller is already a member of the org
- `404 { error: "INVITE_NOT_FOUND" }`

---

### 3.3 UI/UX Design

All pages use `Layout.astro`. All new pages follow the SSR session-check pattern from `dashboard/index.astro`: read `cookie` header, call `authClient.getSession()`, redirect to `/login` if no session.

Brutalist style rules applied everywhere:
- Containers: `border-2 border-black bg-white p-4 shadow-[4px_4px_0px_0px_#000]`
- Buttons (primary): `bg-black text-white border-2 border-black rounded-none hover:bg-white hover:text-black`
- Buttons (danger): `bg-white text-red-600 border-2 border-red-600 rounded-none hover:bg-red-600 hover:text-white`
- Inputs: `border-2 border-black p-2 rounded-none focus:ring-0 focus:bg-gray-100 w-full font-mono`
- No `rounded-*` anywhere
- Role badges: `ADMIN` — black background, white text; `MEMBER` — white background, black border

---

#### Page: `/onboarding`

File: `frontend/src/pages/onboarding.astro`

**Access control:** SSR session check. If no session → redirect `/login`. If session exists and `user.activeOrganizationId` is not null → redirect `/dashboard` (user already onboarded). This check is performed by fetching `GET /api/v1/organizations/me` server-side; a non-`NO_ACTIVE_ORG` response means the user is already in an org.

**Layout:** full-page centered, no sidebar.

**Content:**

Two panels side by side (stacked on mobile), separated by a vertical `border-l-2 border-black`:

Panel A — "Create an organization":
- Heading: `CREATE ORG` (uppercase, font-black)
- Input: org name (required)
- Input: slug (optional, auto-derived, editable)
- Submit button: `CREATE`
- On submit: `POST /api/v1/organizations` → on success redirect `/dashboard`

Panel B — "Accept an invite":
- Heading: `JOIN WITH INVITE` (uppercase, font-black)
- Input: paste invite token or full invite URL
- Submit button: `JOIN`
- Extracts token from URL if full URL pasted
- On submit: `POST /api/v1/invites/:token/accept` → on success redirect `/dashboard`
- Error states: expired, email mismatch, already accepted — displayed inline in red monospace

Client component: `OrgOnboardingForm.tsx` handles both panels with React state. Mounted with `client:load`.

---

#### Page: `/dashboard/settings/organization`

File: `frontend/src/pages/dashboard/settings/organization.astro`

**Access control:** SSR session check + active org check. If `GET /api/v1/organizations/me` returns `NO_ACTIVE_ORG` → redirect `/onboarding`. If caller's role is `MEMBER` → redirect `/dashboard` (admins only).

**Content sections** (stacked vertically, each in a `brutalist-card`):

1. **Org Info** — displays org name, slug, member count. ADMIN sees an edit form (PATCH `/api/v1/organizations/me`).

2. **Members** — table with columns: Name, Email, Role, Actions.
   - Role column: badge component (see above).
   - Actions column (admin only): dropdown to change role, "Remove" button.
   - Self-row: "Leave" button (always visible to own row). Disabled with tooltip if caller is last admin.

3. **Pending Invites** — table with columns: Email, Expires, Actions.
   - Actions: "Revoke" button per row.
   - "Invite Member" button opens an inline form (not a modal) below the table with an email input.

4. **Danger Zone** — "Delete Organization" button (red, brutalist danger style). Requires typing the org name to confirm. Client component: `DeleteOrgForm.tsx`.

Client components:
- `OrgInfoForm.tsx` — handles org name/slug editing
- `MembersTable.tsx` — handles role changes and member removal
- `InviteManager.tsx` — handles invite list + create + revoke
- `DeleteOrgForm.tsx` — handles org deletion with name confirmation

All mounted with `client:load`.

---

#### Component: Org Switcher (in dashboard sidebar)

**Location:** `frontend/src/components/features/OrgSwitcher.tsx`

Rendered inside the `<aside>` of both `dashboard/index.astro` and `dashboard/settings/organization.astro` (and all future dashboard pages). Replaces the static org name display.

Props:
```typescript
interface OrgSwitcherProps {
  currentOrgId: string;
  currentOrgName: string;
}
```

Behavior:
- Displays current org name in a bordered box with a chevron icon (unicode ▾, no icon library).
- On click: opens an inline dropdown (no portal, absolute positioned) listing all orgs from `GET /api/v1/organizations/mine`.
- Active org is highlighted: `bg-brand-primary text-black font-bold`.
- Each non-active org row: click calls `POST /api/v1/organizations/switch` then `window.location.reload()`.
- Bottom of dropdown: `+ NEW ORG` link → navigates to `/onboarding`.
- Dropdown closes on outside click (document `mousedown` listener).
- Loading state: replace chevron with `...` text.
- No third-party dropdown library.

Mounted with `client:load` in the sidebar.

---

#### Page: `/invites/[token]`

File: `frontend/src/pages/invites/[token].astro`

**Access control:** No session required to view (public). Session check is done client-side in the `InviteAccept.tsx` component.

**SSR behavior:** On page load, the Astro frontmatter fetches `GET /api/v1/invites/:token` (no auth header). Passes the result as props to `InviteAccept.tsx`.

If the token does not exist (404 from API) → render a static error page: "INVITE NOT FOUND" with a link to `/login`.

**Content:** `InviteAccept.tsx` client component (`client:load`), receives:
```typescript
interface InvitePageProps {
  organizationName: string;
  invitedEmail: string;
  expiresAt: string;
  alreadyAccepted: boolean;
  expired: boolean;
}
```

States rendered by `InviteAccept.tsx`:

- **Expired or already accepted:** Static message ("This invite has expired" / "This invite has already been used"). Link to `/login`.

- **Valid invite, user not logged in:** Message "You have been invited to join [org name]. Sign in or create an account to accept." Two buttons: `SIGN IN` (→ `/login?redirect=/invites/[token]`) and `CREATE ACCOUNT` (→ `/signup?redirect=/invites/[token]`). Note: `/login` and `/signup` must honor the `redirect` query param by redirecting after successful auth.

- **Valid invite, user logged in, email matches:** "Accept invite to [org name]?" with `ACCEPT` button. On click: `POST /api/v1/invites/:token/accept` → on success redirect `/dashboard`.

- **Valid invite, user logged in, email mismatch:** "This invite was sent to [invitedEmail]. You are signed in as [session.email]. Sign out and use the correct account." Button: `SIGN OUT`.

The component checks session client-side by calling `authClient.getSession()` on mount.

---

### 3.4 Component Architecture

New files only. Existing files are modified where noted.

```
backend/src/
└── organizations/
    ├── organizations.module.ts
    ├── organizations.controller.ts
    ├── organizations.service.ts
    ├── organizations.service.spec.ts
    ├── dto/
    │   ├── create-organization.dto.ts
    │   ├── update-organization.dto.ts
    │   ├── switch-organization.dto.ts
    │   ├── create-invite.dto.ts
    │   └── change-role.dto.ts
    └── guards/
        ├── active-org.guard.ts
        └── org-admin.guard.ts

backend/src/invites/
    ├── invites.module.ts
    ├── invites.controller.ts
    └── invites.service.ts

frontend/src/pages/
├── onboarding.astro                          [new]
├── invites/
│   └── [token].astro                         [new]
└── dashboard/
    └── settings/
        └── organization.astro                [new]

frontend/src/components/features/
├── OrgSwitcher.tsx                           [new]
├── onboarding/
│   └── OrgOnboardingForm.tsx                 [new]
├── invites/
│   └── InviteAccept.tsx                      [new]
└── settings/
    ├── OrgInfoForm.tsx                       [new]
    ├── MembersTable.tsx                      [new]
    ├── InviteManager.tsx                     [new]
    └── DeleteOrgForm.tsx                     [new]
```

**Modified files:**
- `backend/prisma/schema.prisma` — add enum, new models, modify `User`
- `backend/src/app.module.ts` — import `OrganizationsModule`, `InvitesModule`
- `frontend/src/pages/dashboard/index.astro` — add onboarding redirect check, add `OrgSwitcher` to sidebar
- `frontend/src/pages/dashboard/settings.astro` — add `OrgSwitcher` to sidebar, add "Organization" nav link

---

## 4. Security

### 4.1 Authentication & Authorization

**Session validation:** Every protected endpoint must call `prisma.session.findUnique({ where: { token } })` (via the existing Better Auth middleware already wired in `AppModule`) before any business logic executes. This is already handled by the existing auth layer; endpoints must not skip it.

**Membership verification (`ActiveOrgGuard`):**
1. Resolve session → `userId`.
2. Fetch `user.activeOrganizationId` from DB.
3. If null → `403 NO_ACTIVE_ORG`.
4. Fetch `OrganizationMember` where `{ organizationId: user.activeOrganizationId, userId }`.
5. If not found → `403 NO_ACTIVE_ORG` (org deleted or user removed).
6. Attach `req.activeOrg` and `req.membership` for downstream handlers.

**Role verification (`OrgAdminGuard`):**
- Extends `ActiveOrgGuard`.
- After membership is confirmed, check `req.membership.role === OrgRole.ADMIN`.
- If not → `403 INSUFFICIENT_ROLE`.

**Last-admin protection (service layer, not guard):**
- Before any action that would remove or demote an ADMIN: count `OrganizationMember` records for the org where `role = ADMIN`. If count === 1 and the target is that admin → reject with `403 LAST_ADMIN`.

**Invite token security:**
- Generated with `nanoid(32)` — 32 chars from the default URL-safe alphabet (64 possibilities per char = 192 bits of entropy).
- Stored in DB; looked up by exact match only (no prefix search).
- Expiry checked in service layer (`expiresAt < new Date()` → reject).
- Accepted status checked (`acceptedAt !== null` → reject).
- Email match enforced: `invite.invitedEmail.toLowerCase() === session.user.email.toLowerCase()`.

**Cross-org access prevention:**
- All org-scoped endpoints operate on `user.activeOrganizationId`, never on a caller-supplied org ID (except `/switch` and `/organizations` create). This eliminates IDOR on org resources.
- Invite revocation: service verifies `invite.organizationId === user.activeOrganizationId` before deleting.
- Member removal: service verifies target `userId` is a member of `user.activeOrganizationId`.

### 4.2 Validation

All DTOs use `class-validator`. Key rules:

```typescript
// CreateOrganizationDto
name: @IsString() @MinLength(2) @MaxLength(64)
slug: @IsOptional() @IsString() @MinLength(2) @MaxLength(48) @Matches(/^[a-z0-9-]+$/)

// CreateInviteDto
email: @IsEmail()

// ChangeRoleDto
role: @IsEnum(OrgRole)

// SwitchOrganizationDto
organizationId: @IsString() @IsNotEmpty()
```

Slug auto-generation in `OrganizationsService.generateSlug(name: string): string`:
1. Lowercase.
2. Replace spaces and underscores with hyphens.
3. Strip characters not matching `[a-z0-9-]`.
4. Collapse multiple hyphens.
5. Trim leading/trailing hyphens.
6. Truncate to 48 chars.
7. If collision: append `-2`, `-3`, etc. (service loops with DB check, max 10 attempts before returning `409`).

---

## 5. Infrastructure

### 5.1 Environment Variables

No new environment variables are required for development. The invite URL base is hardcoded to `process.env.FRONTEND_URL` (already present) in the service:

```typescript
const inviteUrl = `${this.configService.get('FRONTEND_URL')}/invites/${token}`;
```

For production, an `EMAIL_PROVIDER_API_KEY` and `EMAIL_FROM_ADDRESS` would be added; this is out of scope for this spec.

### 5.2 External Dependencies

| Dependency | Where | Notes |
|------------|-------|-------|
| `nanoid` (backend) | `OrganizationsService` and `InvitesService` | Import as `import { nanoid } from 'nanoid'`. NestJS is CJS by default; add `"esModuleInterop": true` if not present in `tsconfig.json`, or use the CJS entrypoint `nanoid/non-secure` is not acceptable — use the secure default. If ESM interop is an issue, use `crypto.randomBytes(24).toString('base64url')` from Node's built-in `crypto` module as a zero-dependency alternative generating 192 bits. |

**Note on nanoid + NestJS CJS:** If `nanoid` v5 (pure ESM) causes import errors with NestJS's CommonJS compilation, replace with `import { randomBytes } from 'crypto'; const token = randomBytes(24).toString('base64url');` which produces a 32-char URL-safe string with equivalent entropy. This avoids any ESM/CJS compatibility shim.

---

## 6. Open Questions

| # | Question | Default assumption if unresolved |
|---|----------|----------------------------------|
| 1 | What happens to org-owned resources (future: projects, invoices, etc.) when an org is deleted? | Cascade delete is assumed. Future resource models must include `organizationId` FK with `onDelete: Cascade`. |
| 2 | Should org `slug` be used for URL routing (e.g., `/orgs/my-company/dashboard`) or is org ID sufficient? | Org ID is used everywhere in this spec. Slug is stored for future use and display purposes only. |
| 3 | Should invite emails be sent in this implementation? | No. `console.log` only. The `inviteUrl` is returned in the API response so admins can copy and share it manually. |
| 4 | Can a `MEMBER` promote themselves to `ADMIN`? | No. Only existing `ADMIN` can change any member's role via endpoint 8. |
| 5 | Maximum number of orgs a user can belong to? | Unlimited. No enforcement. |
| 6 | Should `/login` and `/signup` honor a `?redirect=` query parameter for the post-auth invite flow? | Yes. Both pages must check for `redirect` query param and use it as the post-auth destination. This requires minor modification to `LoginForm.tsx` and `SignupForm.tsx`. |
| 7 | Should onboarding be enforced as middleware on all dashboard routes? | In this spec, onboarding enforcement is per-page SSR check (fetch `GET /api/v1/organizations/me`, redirect if `NO_ACTIVE_ORG`). A global Astro middleware alternative would be cleaner but requires restructuring existing pages — deferred. |
| 8 | What is the behavior when a user's active org is deleted by another admin while they are mid-session? | `activeOrganizationId` becomes null via `onDelete: SetNull`. Next dashboard SSR page load will hit `NO_ACTIVE_ORG` and redirect to `/onboarding`. |
