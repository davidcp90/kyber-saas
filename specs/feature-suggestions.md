# Kyber — Feature Suggestions

A prioritized list of features to evolve this from a starter template into a production-complete SaaS boilerplate.

**Current baseline:** Astro 5 frontend, NestJS backend, PostgreSQL via Prisma, Better Auth session-cookie auth, brutalist design system. The schema has `User`, `Session`, `Account`, and `VerificationToken` models. The dashboard shows hardcoded stats — no real data layer beyond auth.

---

## Priority 1 — Core SaaS Infrastructure (implement first)

These are the features without which you cannot charge money or safely run a multi-user product.

### 1.1 Billing & Subscriptions (Stripe)
Integrate Stripe Checkout and the Customer Portal to handle plan selection, upgrades, downgrades, and cancellations, storing subscription state on the `User` model.
- **Business value:** Turns the template into a revenue-generating product on day one.
- **Complexity:** High
- **Spec:** `/spec billing-stripe`

### 1.2 Organisation / Tenant Model
Add an `Organisation` model so multiple users can belong to a shared workspace, with per-org billing and role-based membership (`owner`, `admin`, `member`).
- **Business value:** Enables B2B sales; a single paying customer can invite their whole team.
- **Complexity:** High
- **Spec:** `/spec organisations`

### 1.3 Usage Limits & Plan Enforcement
Gate application features (API calls, seats, storage) behind plan-tier limits defined in config, enforced at the NestJS guard layer.
- **Business value:** Prevents free-tier abuse and creates clear upgrade incentives.
- **Complexity:** Medium
- **Spec:** `/spec usage-limits`

### 1.4 API Key Management
Allow users to generate, label, rotate, and revoke long-lived API keys for programmatic access, with keys hashed in the database and validated via a NestJS guard.
- **Business value:** Required for any product that needs headless or CLI access; unlocks developer-focused customers.
- **Complexity:** Medium
- **Spec:** `/spec api-keys`

### 1.5 Role-Based Access Control (RBAC)
Implement a `Role` enum and `Permission` checks at the NestJS guard level, tied to both org membership and system-level roles (e.g. `superadmin`).
- **Business value:** Prevents privilege escalation bugs and supports enterprise compliance requirements.
- **Complexity:** Medium
- **Spec:** `/spec rbac`

### 1.6 OAuth Social Login
Add Google (and optionally GitHub) OAuth flows via Better Auth's OAuth plugin, storing linked accounts in the existing `Account` model.
- **Business value:** Reduces sign-up friction; the `Account` model is already wired for it — this is low-hanging fruit.
- **Complexity:** Low
- **Spec:** `/spec oauth-social-login`

---

## Priority 2 — User Experience

Features that make the product feel finished to end users.

### 2.1 Email Verification Flow
Send a verification email on sign-up and gate dashboard access behind a verified-email check, using the existing `VerificationToken` model.
- **Business value:** Reduces spam accounts and is a baseline trust signal for users.
- **Complexity:** Low
- **Spec:** `/spec email-verification`

### 2.2 Profile Settings Page
A `/dashboard/settings/profile` page where users can update their name, email, and avatar, backed by a `PATCH /api/v1/users/me` endpoint — replacing the current placeholder sidebar link.
- **Business value:** Addresses the most common first support request ("how do I change my name?").
- **Complexity:** Low
- **Spec:** `/spec profile-settings`

### 2.3 Avatar Upload
Allow users to upload a profile photo, stored in S3-compatible object storage (e.g. Cloudflare R2), with the URL persisted in the existing `User.image` field.
- **Business value:** Adds a human element that improves trust and makes the product feel polished.
- **Complexity:** Medium
- **Spec:** `/spec avatar-upload`

### 2.4 Onboarding Wizard
A multi-step post-signup flow (e.g. "name your workspace → invite teammates → pick a plan") that collects context and routes users to a meaningful first experience.
- **Business value:** Dramatically improves activation rates by reducing time-to-value.
- **Complexity:** Medium
- **Spec:** `/spec onboarding-wizard`

### 2.5 Password Reset Flow
A "Forgot password" link that emails a one-time reset token and shows a reset form, closing the current gap in the auth flow.
- **Business value:** Without this, locked-out users have no self-service recovery path.
- **Complexity:** Low
- **Spec:** `/spec password-reset`

### 2.6 Account Deletion (Right to Erasure)
A settings page flow that lets users permanently delete their account and all associated data, with a confirmation step and a grace-period soft-delete.
- **Business value:** Required for GDPR compliance and builds user trust.
- **Complexity:** Medium
- **Spec:** `/spec account-deletion`

---

## Priority 3 — Developer Experience

Features that make Kyber a better foundation to build on top of.

### 3.1 Webhook System
Allow users to register HTTPS endpoints that receive signed event payloads (e.g. `user.created`, `subscription.updated`) with delivery retries and a log of recent attempts.
- **Business value:** Enables integrations with Zapier, Make, and customer internal systems — a key enterprise selling point.
- **Complexity:** High
- **Spec:** `/spec webhooks`

### 3.2 Audit Log
Record a tamper-evident append-only log of significant actions (sign-in, plan change, member removed, API key created) queryable from both the admin panel and the user's own settings.
- **Business value:** Required for SOC 2 and enterprise security reviews; also invaluable for debugging incidents.
- **Complexity:** Medium
- **Spec:** `/spec audit-log`

### 3.3 Feature Flags
A lightweight flag system (database-backed, with a simple admin UI) that lets you toggle features per user, org, or globally without a deployment.
- **Business value:** Enables safe gradual rollouts and A/B tests; essential for shipping fast without breaking production.
- **Complexity:** Medium
- **Spec:** `/spec feature-flags`

### 3.4 Admin Panel
A superadmin-only section of the dashboard for managing users, viewing subscriptions, impersonating accounts, and toggling feature flags.
- **Business value:** Eliminates the need for direct database access for routine ops tasks.
- **Complexity:** High
- **Spec:** `/spec admin-panel`

### 3.5 Background Job Queue
Integrate a job queue (e.g. BullMQ with Redis) into NestJS for tasks like sending emails, processing uploads, and firing webhooks asynchronously.
- **Business value:** Required foundation for any feature that must not block the HTTP request cycle.
- **Complexity:** Medium
- **Spec:** `/spec job-queue`

### 3.6 Structured Logging & Error Tracking
Replace default NestJS console output with structured JSON logs (Pino) and wire Sentry for exception tracking in both frontend and backend.
- **Business value:** Without this, debugging production issues is guesswork.
- **Complexity:** Low
- **Spec:** `/spec logging-error-tracking`

---

## Priority 4 — Communication

Features that let the product talk to its users.

### 4.1 Transactional Email Service
Integrate a provider (Resend or Postmark) with a template layer for emails like welcome, verification, password reset, invoice receipt, and plan change confirmation.
- **Business value:** Professional transactional email is expected by users and required by several other features in this list.
- **Complexity:** Medium
- **Spec:** `/spec transactional-email`

### 4.2 In-App Notifications
A `Notification` model and a bell-icon inbox in the dashboard topbar for surfacing in-product alerts (e.g. "Your trial ends in 3 days", "New team member joined").
- **Business value:** Drives re-engagement and surfaces important events without relying on email open rates.
- **Complexity:** Medium
- **Spec:** `/spec in-app-notifications`

### 4.3 Announcement Banners
An admin-controlled dismissible banner component for site-wide announcements (maintenance windows, new features, pricing changes).
- **Business value:** Low-effort broadcast channel that reaches users who ignore emails.
- **Complexity:** Low
- **Spec:** `/spec announcement-banners`

### 4.4 User Feedback Widget
A floating "Send feedback" button that captures a rating and freetext comment, stores it, and optionally forwards it to a Slack channel or email.
- **Business value:** Creates a direct qualitative feedback loop from inside the product.
- **Complexity:** Low
- **Spec:** `/spec feedback-widget`

---

## Priority 5 — Security & Compliance

Features that protect users and the business from abuse and regulatory risk.

### 5.1 Two-Factor Authentication (TOTP)
Add TOTP-based 2FA (e.g. via Better Auth's 2FA plugin) with QR-code setup, recovery codes, and an option for orgs to mandate it.
- **Business value:** Table-stakes security feature for any B2B product; often required by enterprise procurement.
- **Complexity:** Medium
- **Spec:** `/spec two-factor-auth`

### 5.2 Session Management UI
A settings page listing all active sessions (device, IP, last seen) with the ability to individually revoke them, backed by the existing `Session` model.
- **Business value:** Users expect this after any serious security event; reduces support tickets about "someone is in my account".
- **Complexity:** Low
- **Spec:** `/spec session-management`

### 5.3 Rate Limiting
Apply per-IP and per-user rate limits to all auth and API endpoints via a NestJS guard backed by Redis, with configurable limits per plan tier.
- **Business value:** Prevents credential stuffing, brute-force attacks, and API abuse by free-tier users.
- **Complexity:** Medium
- **Spec:** `/spec rate-limiting`

### 5.4 GDPR Data Export
A self-service "Download my data" flow that packages all user data (profile, activity, content) into a JSON/ZIP archive and emails a download link.
- **Business value:** Legally required for products with EU users; also builds trust with privacy-conscious buyers.
- **Complexity:** Medium
- **Spec:** `/spec gdpr-data-export`

### 5.5 Content Security Policy & Security Headers
Add a strict CSP, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` headers to both the Astro frontend (via middleware) and NestJS (via Helmet).
- **Business value:** Closes a broad class of XSS and clickjacking vectors with minimal implementation effort.
- **Complexity:** Low
- **Spec:** `/spec security-headers`

---

## Priority 6 — Growth

Features that help acquire and convert users.

### 6.1 Public Pricing Page with Plan Tiers
A static `/pricing` page that clearly displays plan features and prices, with CTAs that initiate the Stripe Checkout flow for the chosen tier.
- **Business value:** Removes the largest top-of-funnel conversion barrier; required before any paid marketing.
- **Complexity:** Low
- **Spec:** `/spec pricing-page`

### 6.2 Waitlist Page
A pre-launch `/waitlist` page with an email capture form, confirmation email, and an admin view of collected emails with CSV export.
- **Business value:** Lets you validate demand and build an audience before the product is ready.
- **Complexity:** Low
- **Spec:** `/spec waitlist`

### 6.3 Referral System
Track referral codes per user, credit referrers with plan discounts or cash when a referred user converts to paid, with a shareable link in the dashboard.
- **Business value:** Turns existing customers into a distribution channel; referral programs consistently deliver the lowest customer acquisition cost.
- **Complexity:** High
- **Spec:** `/spec referral-system`

### 6.4 Public Changelog / Blog
A static Astro content collection at `/changelog` and `/blog` driven by Markdown files, with an RSS feed and an "announcements" newsletter opt-in.
- **Business value:** Demonstrates active development, improves SEO, and gives users a reason to return.
- **Complexity:** Low
- **Spec:** `/spec changelog-blog`

### 6.5 Analytics Integration
Instrument the frontend with a privacy-first analytics provider (e.g. Plausible or PostHog) and expose key product metrics (activation rate, churn, MRR) in the admin panel.
- **Business value:** Without data you are flying blind; instrumentation should go in before growth experiments begin.
- **Complexity:** Medium
- **Spec:** `/spec analytics`

---

## Top 5 to Implement Next

These five features deliver the most leverage given where the template currently stands.

| # | Feature | Rationale |
|---|---------|-----------|
| 1 | **Transactional Email Service** (4.1) | At least three other features (email verification, password reset, billing receipts) are blocked until a mailer is wired in. It is the infrastructure dependency that unlocks the most work. |
| 2 | **Password Reset Flow** (2.5) | The auth system is incomplete without it. Users who forget their password have no recovery path today — this will be the first support complaint from any real user. |
| 3 | **Billing & Subscriptions** (1.1) | The dashboard already shows a hardcoded "Revenue" card. Replacing that with real Stripe data converts Kyber from a demo into a product that can charge money. |
| 4 | **OAuth Social Login** (1.6) | The `Account` model already exists for it and Better Auth ships the plugin. It is the highest-value, lowest-effort auth improvement and will significantly reduce sign-up drop-off. |
| 5 | **Profile Settings Page** (2.2) | The sidebar already has placeholder "Settings" and "Profile" links that go nowhere. Completing these is the most visible sign of a finished product to any new user exploring the dashboard. |

---

*Generated: 2026-03-13. Re-run `/spec <feature name>` on any item above to generate a full Software Design Document for that feature.*
