## 1. Introduction

### 1.1 Purpose
This document specifies subscription and plan capabilities for the Kyber SaaS template. It adds a simple but real subscription system so template users can:
- Define **plans in the database** (including limits, features, and metadata linking to Buy Me a Coffee membership levels).
- Attach those plans to **users or organizations**.
- Enforce **feature flags and usage limits** in backend services.
- Display a **pricing page** in the brutalist frontend.
- Integrate with **Buy Me a Coffee webhooks** to react to membership changes.

The spec is intended to be implementation-ready: a developer should be able to build the feature end-to-end without additional architectural decisions.

### 1.2 Scope
**Included:**
- New Prisma models for:
  - Plans (`Plan`) with limits, features, description, name, and Buy Me a Coffee membership mapping.
  - Plan assignments to users and organizations (`UserPlan`, `OrganizationPlan`).
  - Optional subscription event log for Buy Me a Coffee webhooks (`SubscriptionEvent`).
- A NestJS **SubscriptionsModule** with:
  - Public, read-only endpoints to list active plans for the pricing page.
  - Internal endpoints to attach/detach plans to users or organizations (admin-only / future use).
  - A webhook endpoint to receive and validate Buy Me a Coffee events and update plan assignments.
- A pricing page in the frontend (`/pricing`) that lists plans from the backend and highlights the free plan.
- A **global, always-present free plan** with defined limits.
- Backend utilities to:
  - Check whether a user or organization has access to a feature.
  - Check and increment usage counters against plan limits.

**Explicitly NOT included (out of scope):**
- Card payments or direct billing integration other than Buy Me a Coffee.
- A full self-serve billing portal or invoice history.
- Admin UI to edit plans (plans are managed via DB/migrations or a seed script).
- Seat-based pricing, coupons, or proration.
- Automatic downgrade flows beyond “membership cancelled → set to free plan”.
- Complex per-feature entitlements at the row/resource level (only simple flags and numeric limits).

### 1.3 Definitions
- **Plan**: A row in the `Plan` table that describes a pricing tier, including its limits, feature labels, and Buy Me a Coffee mapping.
- **Free plan**: The default plan with zero cost and hard limits; present in every deployment.
- **Limit**: A numeric cap for some quota (e.g. `maxProjects`, `maxMembers`) stored as JSON on the plan.
- **Feature flag**: A boolean or string flag exposed by the plan’s `features` JSON indicating that a feature is enabled or its mode (e.g. `"advancedReports": true`).
- **Assignment**: The relationship connecting a user or organization to a specific plan (`UserPlan`, `OrganizationPlan`).
- **Buy Me a Coffee membership**: A recurring support subscription configured in Buy Me a Coffee, identified by `membership_level_id` and related fields in webhook payloads.

---

## 2. System Overview

### 2.1 Architecture
Plans, assignments, and usage limits live in the backend and database. The frontend reads public plan information for the pricing page and uses session-aware APIs to show the current plan. Buy Me a Coffee calls a dedicated webhook endpoint when memberships are created, updated, or cancelled.

```mermaid
graph TD
    Browser[User Browser]
    Astro[Astro Frontend :4321]
    Backend[NestJS Backend :3000]
    DB[(PostgreSQL :5432)]
    BMC[Buy Me a Coffee\nWebhooks]

    Browser -->|GET /pricing| Astro
    Astro -->|SSR fetch /api/v1/plans| Backend
    Backend -->|Prisma SQL| DB

    Browser -->|XHR JSON cookie| Backend
    Backend -->|checkPlan + limits| DB

    BMC -->|POST /api/v1/subscriptions/webhooks/bmc| Backend
    Backend -->|update Plan assignments| DB
```

Flow summary:
- **Pricing page**: Astro SSR page calls `GET /api/v1/plans` to render available plans; no auth required.
- **Current plan**: Authenticated dashboard or settings pages can call `GET /api/v1/subscriptions/me` (user) or `GET /api/v1/subscriptions/org` (active organization) to show the current plan and free/paid badge.
- **Buy Me a Coffee webhooks**: Buy Me a Coffee sends signed events (membership created/updated/cancelled) to `POST /api/v1/subscriptions/webhooks/bmc`. Backend verifies signature, looks up the membership level → internal `Plan`, and updates `UserPlan` or `OrganizationPlan`.
- **Usage enforcement**: Backend services call shared helpers (`checkPlanFeature`, `checkAndIncrementUsage`) before performing potentially limited operations.

### 2.2 Tech Stack Additions
| Addition | Reason |
|---------|--------|
| New `SubscriptionsModule` (NestJS) | Encapsulates plan CRUD, assignments, webhooks, and utilities. |
| HMAC-SHA256 (Node `crypto` built-in) | Verify Buy Me a Coffee webhook signatures via `x-signature-sha256` / `X-BMC-Signature`. |
| Prisma models for plan/limits | Persist plans, assignments, and event logs. |

No new external npm packages are required; Node’s `crypto` is sufficient for signature verification.

---

## 3. System Design

### 3.1 Data Design (Schema)

All changes go in `backend/prisma/schema.prisma`.

#### 3.1.1 New model: `Plan`

```prisma
model Plan {
  id          String   @id @default(cuid())
  key         String   @unique // e.g. "free", "pro", "team"
  name        String   // Marketing name, e.g. "Pro"
  description String

  // JSON blob with numeric limits, e.g. { "maxProjects": 3, "maxMembers": 5 }
  limits      Json

  // JSON blob with feature flags, e.g. { "advancedReports": true }
  features    Json

  isFree      Boolean  @default(false) // Exactly one plan per deployment should be free
  isActive    Boolean  @default(true)

  // Buy Me a Coffee membership integration
  bmcMembershipLevelId   String? // membership_level_id in webhook payload
  bmcMembershipLevelName String? // optional, for display/debug
  bmcPlanUrl             String? // Link to Buy Me a Coffee plan / paywall
  bmcScope               String? // "user" | "organization" | null; how this plan is applied

  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  userPlans  UserPlan[]
  orgPlans   OrganizationPlan[]
}
```

Constraints and notes:
- Seed data MUST include at least one **free** plan (e.g. `key = "free"`, `isFree = true`).
- `limits` and `features` must be documented in code so services know which keys they can expect (see 3.1.4).

#### 3.1.2 New model: `UserPlan`

Stores the current effective plan for a user. The system supports at most one active plan per user.

```prisma
model UserPlan {
  id        String   @id @default(cuid())
  userId    String   @unique
  planId    String

  // Optional: when their paid membership expires
  validUntil DateTime?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  plan Plan @relation(fields: [planId], references: [id], onDelete: Restrict)
}
```

#### 3.1.3 New model: `OrganizationPlan`

Per-organization plan, allowing org-scoped limits that override user-level ones for org features.

```prisma
model OrganizationPlan {
  id             String   @id @default(cuid())
  organizationId String   @unique
  planId         String
  validUntil     DateTime?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  plan         Plan         @relation(fields: [planId], references: [id], onDelete: Restrict)
}
```

#### 3.1.4 Optional model: `SubscriptionEvent`

Stores raw webhook events for debugging/auditing. This is helpful when iterating on integration.

```prisma
model SubscriptionEvent {
  id           String   @id @default(cuid())
  provider     String   // e.g. "buymeacoffee"
  eventType    String   // e.g. "membership.created", "membership.updated", "membership.cancelled"
  externalId   String   // event id from BMC if available
  receivedAt   DateTime @default(now())
  processedAt  DateTime?
  success      Boolean  @default(false)
  errorMessage String?

  payload Json // full webhook payload
}
```

#### 3.1.5 Suggested limits & features structure

While the exact keys are configurable, the starter template should standardize on a minimal set:

```ts
// Plan.limits JSON shape (example)
{
  "maxOrganizations": number,   // per user
  "maxMembersPerOrg": number,   // for org-scoped plan
  "maxProjects": number,
  "maxApiRequestsPerDay": number
}

// Plan.features JSON shape (example)
{
  "advancedAnalytics": boolean,
  "prioritySupport": boolean,
  "customBranding": boolean
}
```

The codebase should define a shared TypeScript type for these structures alongside the utilities in the subscriptions module.

### 3.2 Interface Design (API)

New NestJS module: `backend/src/subscriptions/`.

#### 3.2.1 Public plan listing (pricing page)

**Endpoint:** `GET /api/v1/plans`

- **Auth:** None (public).
- **Purpose:** List all active plans for consumption by the frontend pricing page.

Response `200`:

```ts
type PlanSummary = {
  key: string;
  name: string;
  description: string;
  isFree: boolean;
  limits: {
    maxOrganizations?: number;
    maxMembersPerOrg?: number;
    maxProjects?: number;
    maxApiRequestsPerDay?: number;
  };
  features: Record<string, boolean | string | number>;
  bmcPlanUrl?: string;
};

type GetPlansResponse = {
  plans: PlanSummary[];
};
```

Sorting:
- Free plan first, then others by some `displayOrder` (optional numeric key) or name if not present.

Error cases:
- `500` on unexpected DB errors.

#### 3.2.2 Current user plan

**Endpoint:** `GET /api/v1/subscriptions/me`

- **Auth:** Required (Better Auth session).
- **Purpose:** Return the current effective plan for the authenticated user.

Response `200`:

```ts
{
  userId: string;
  plan: PlanSummary;
}
```

Error cases:
- `401` if no session.

If the user has no explicit `UserPlan`, backend should default to the free plan (by `isFree = true`).

#### 3.2.3 Current organization plan

**Endpoint:** `GET /api/v1/subscriptions/org`

- **Auth:** Required.
- **Org context:** Uses existing `ActiveOrgGuard` (as in organizations module) to resolve the active organization and membership.

Response `200`:

```ts
{
  organizationId: string;
  plan: PlanSummary;
}
```

If no `OrganizationPlan` row exists, return the free plan.

Error cases:
- `401` if not authenticated.
- `400 { error: "NO_ACTIVE_ORG" }` if the active organization context is missing.

#### 3.2.4 Admin/internal: Attach plan to user

**Endpoint:** `POST /api/v1/subscriptions/admin/user-plan`

- **Auth:** Should be protected by an application-specific admin guard (out of scope for this template). For now, spec assumes this is not exposed publicly and will be used via script or internal tooling.

Request body:

```ts
{
  userId: string;
  planKey: string; // must match Plan.key
  validUntil?: string; // ISO
}
```

Response `200`:

```ts
{
  userId: string;
  planKey: string;
  validUntil?: string;
}
```

Error cases:
- `404 { error: "PLAN_NOT_FOUND" }` if `planKey` is unknown.
- `404 { error: "USER_NOT_FOUND" }` if `userId` is unknown.

#### 3.2.5 Admin/internal: Attach plan to organization

**Endpoint:** `POST /api/v1/subscriptions/admin/org-plan`

Same shape as user-plan but with `organizationId` instead of `userId`.

#### 3.2.6 Buy Me a Coffee webhook endpoint

**Endpoint:** `POST /api/v1/subscriptions/webhooks/bmc`

- **Auth:** None (called by Buy Me a Coffee), but secured via signature and secret.
- **Headers:**
  - `x-signature-sha256` or `X-BMC-Signature` — HMAC-SHA256 signature of the raw request body, using a shared secret.
- **Purpose:** React to membership changes and map them to plan assignments.

Expected (abstracted) payload shape (based on BMC docs; exact fields may vary):

```ts
{
  id: string;              // event id
  type: string;            // e.g. "membership.created" | "membership.updated" | "membership.cancelled"
  created_at: string;      // ISO
  data: {
    email: string;         // supporter email
    membership_level_id: string;
    membership_level_name: string;
    // ...other fields omitted
  };
}
```

Processing rules:
- Verify HMAC-SHA256 signature using `BMC_WEBHOOK_SECRET` and the raw body.
  - If invalid → `401 { error: "INVALID_SIGNATURE" }`.
- Persist the payload in `SubscriptionEvent` with `success = false` initially.
- Map `data.membership_level_id` to one or more `Plan` rows via `Plan.bmcMembershipLevelId`. If no match:
  - Leave user/org on existing plan (typically free).
  - Mark `SubscriptionEvent.success = false` with `errorMessage = "PLAN_NOT_MAPPED"`.
- Resolve the **target principal**:
  - Each matching `Plan` has a `bmcScope` field:
    - `"user"` → map by email to `User.email` and apply via `UserPlan`.
    - `"organization"` → map to an `Organization` (for this template, still resolved via user email + active org or a future explicit org identifier in payload).
  - If no appropriate principal is found, mark event as error but return `200` to avoid retries.
- Multiple memberships / upgrades:
  - If more than one plan is mapped for a given principal (e.g. multiple active membership levels), compute the **highest plan** by an internal numeric rank/weight field (seed data responsibility) and apply that plan.
- Event handling:
  - On `membership.created` or `membership.updated`:
    - Determine `validUntil` from payload if present (e.g. end of billing cycle) and store it on `UserPlan.validUntil` / `OrganizationPlan.validUntil`.
    - Upsert the winning plan assignment.
  - On `membership.cancelled`:
    - If a `validUntil` date is present, update the assignment with that value and rely on a periodic job or lazy check to downgrade to free after `validUntil`.
    - If not, immediately set the principal to the free plan.
- Always respond `200` for validly signed events, even if internal mapping fails (log in `SubscriptionEvent`).

Security and rate limiting:
- Add a `@Throttle` decorator for the webhook endpoint (e.g. `ttl: 60000, limit: 60`) since volume is low but this protects from abuse.

### 3.3 UI/UX Design

#### 3.3.1 Page: `/pricing`

**File:** `frontend/src/pages/pricing.astro`

- **Access control:** Public (no session required).
- **SSR behavior:**
  - In frontmatter, call `fetch('http://localhost:3000/api/v1/plans')` (or via `PUBLIC_API_URL`) to get the plans list.
  - Render the result as a grid of brutalist cards.

Layout and style:
- Use `Layout.astro`.
- Background: `bg-[#f0f0f0]` with optional grid texture, consistent with landing page.
- Each plan is a `brutalist-card` with:
  - Plan name (uppercase, bold).
  - Description.
  - “Includes” bullet list showing:
    - Limits (e.g. “Up to 3 projects”, “Up to 1 organization”, “Up to 5 members per org”) derived from `limits` fields if present.
    - Enabled features (from `features` JSON).
  - Badge for free plan: small `FREE` pill at top-left (bordered, no rounded corners).
- CTA buttons:
  - For free plan: `Button` leading to `/signup`.
  - For paid plans with `bmcPlanUrl`:
    - `Button` variant (usually primary or brand-primary) linking to `bmcPlanUrl` (opens in new tab).
    - Label: e.g. “Upgrade on Buy Me a Coffee”.

Optional current-plan highlight:
- If the page is allowed to hit `GET /api/v1/subscriptions/me` SSR (when cookie is present), it can show “Current plan” on whichever card matches the user’s current plan key.

#### 3.3.2 Navigation

- Add a simple text link “Pricing” on the landing page hero or footer (similar style to the existing “Design system” link), pointing to `/pricing`.

#### 3.3.3 Dashboard surfaces

Future-friendly (not required at first implementation):
- A small badge on `/dashboard` header like “Plan: Free” / “Plan: Pro” using the result from `GET /api/v1/subscriptions/me`.

### 3.4 Component Architecture

Backend (`backend/src`):

```
subscriptions/
├── subscriptions.module.ts
├── subscriptions.controller.ts
├── subscriptions.service.ts
├── dto/
│   ├── attach-user-plan.dto.ts
│   ├── attach-org-plan.dto.ts
│   └── bmc-webhook.dto.ts          // type-safe representation of BMC webhook payload (minimal fields)
└── util/
    ├── plan-helpers.ts             // getFreePlan, getEffectiveUserPlan, getEffectiveOrgPlan
    └── limits.ts                   // checkPlanFeature, checkAndIncrementUsage
```

Frontend (`frontend/src`):

```
pages/
├── pricing.astro                   # new public pricing page
└── index.astro                     # updated to link to /pricing
```

No new React islands are required for MVP; `/pricing` is a static Astro page that consumes JSON from the backend.

---

## 4. Security

- **Auth for plan reads:**
  - `GET /api/v1/plans` is public and returns only marketing-safe fields (no secrets).
  - `GET /api/v1/subscriptions/me` and `/org` require a Better Auth session; use the same pattern as `SettingsController` / `OrganizationsController` (`auth.api.getSession` on headers).
- **Webhook verification:**
  - Require `x-signature-sha256` (or `X-BMC-Signature`) header.
  - Compute `HMAC-SHA256(rawBody, BMC_WEBHOOK_SECRET)` and compare to header using constant-time comparison.
  - Reject with `401` if verification fails.
- **Input validation:**
  - DTOs for all admin and webhook endpoints, using `class-validator` and `ValidationPipe`:
    - `type` must be a known set of membership events.
    - `data.email` must be a valid email.
    - `data.membership_level_id` must be a non-empty string.
  - For admin attach endpoints, enforce that `planKey` exists and referential integrity is preserved.
- **Rate limiting:**
  - Apply `@Throttle` to webhook and admin attach endpoints to avoid abuse.
- **Limits enforcement:**
  - The shared `checkAndIncrementUsage` helper should:
    - Load effective plan (user or org).
    - Compare the current usage (looked up from relevant table; the concrete per-feature models are left to later features) against the configured limit, if any.
    - Throw a `ForbiddenException` with a normalized error code such as `"PLAN_LIMIT_REACHED"` when exceeding limit.

---

## 5. Infrastructure

### 5.1 Environment Variables

New env vars (backend):

- **`BMC_WEBHOOK_SECRET`**
  - **Description:** Shared secret used to verify Buy Me a Coffee webhook signatures.
  - **Example:** `BMC_WEBHOOK_SECRET=whsec_abc123`
- **`BMC_CREATOR_ID`** (optional)
  - **Description:** Identifier for the Buy Me a Coffee creator account; can be logged or used for sanity checks on webhook payloads.
  - **Example:** `BMC_CREATOR_ID=my-bmc-handle`

Docker / deployment:
- Webhook endpoint path `/api/v1/subscriptions/webhooks/bmc` must be reachable from Buy Me a Coffee’s servers (public HTTPS in production). In local dev, tunnel (e.g. ngrok) is recommended; out of scope for this spec.

### 5.2 External Dependencies

- **Buy Me a Coffee Webhooks**
  - Events: membership created, updated, cancelled; one-time purchases are out of scope for plan mapping in this feature.
  - Integration pattern:
    - Configure a webhook URL in the BMC dashboard.
    - Configure event types for membership-level changes.
    - Set a secret used as `BMC_WEBHOOK_SECRET`.

No additional third-party backend services are required.

---

## 6. Open Questions

1. **Plan editing interface:** Will plans only be managed via migrations/seed scripts, or should we plan for an admin UI in the dashboard later? (Current decision: seeding/migrations only is acceptable.)
2. **Which limits to enforce first:** The spec suggests keys such as `maxOrganizations`, `maxMembersPerOrg`, and `maxProjects`. Which of these should be wired into concrete checks in existing features as part of the initial implementation?

---

## Summary of key decisions

- Plans are first-class Prisma models with JSON-based limits and feature flags, mapped to Buy Me a Coffee membership levels.
- Plans can be **user-scoped or organization-scoped**, determined per-plan via `Plan.bmcScope`.
- There is always at least one **free** plan; absence of explicit user/org plan assignments defaults to the free plan.
- When multiple memberships apply, the **highest-ranked plan wins** (based on a seeded rank/weight field).
- `validUntil` is used to model grace periods; cancellation either sets or respects `validUntil` before downgrading to free.
- A dedicated `SubscriptionsModule` provides public plan listing, current-plan endpoints, admin attach endpoints, and a verified webhook endpoint for BMC.
- A new `/pricing` page in the brutalist frontend consumes `GET /api/v1/plans` and highlights the free vs paid plans.
- Backend helper utilities provide a single source of truth for checking entitlements and limits by user or organization.

