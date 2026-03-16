Analyze the current state of the Kyber SaaS template and suggest features that would make it a more complete and production-ready SaaS starter.

## Step 1 — Audit the current template

Read the following to understand what already exists:
- `specs/saas-template.sdd.md` — original design document
- `backend/src/` — all backend modules
- `frontend/src/pages/` — all pages
- `backend/prisma/schema.prisma` — data models
- `README.md` — documented features

## Step 2 — Generate suggestions

Evaluate the template against what a production SaaS typically needs. For each gap, suggest a feature with:
- **Name** — short feature name
- **Why** — business/developer value
- **Complexity** — Low / Medium / High
- **Spec command** — the `/spec` command to generate its full design doc

Organize suggestions into these categories:

### Core SaaS Infrastructure
(e.g. billing, subscription tiers, usage limits, tenant isolation)

### User Management
(e.g. roles & permissions, user profile settings, avatar upload, account deletion, email verification flow)

### Developer Experience
(e.g. API key management, webhook system, audit logs, feature flags)

### Communication
(e.g. transactional email, in-app notifications, announcement banners)

### Analytics & Observability
(e.g. dashboard metrics, error tracking, request logging)

### Growth
(e.g. referral system, waitlist, onboarding flow, empty states)

### Security & Compliance
(e.g. 2FA/TOTP, session management UI, rate limiting, GDPR data export)

## Step 3 — Prioritize

Score each suggestion by impact vs effort and recommend the top 5 to implement first as a "v1 complete template."

## Output

Save the suggestions to `specs/feature-suggestions.md` and print a summary.
