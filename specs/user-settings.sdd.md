# Software Design Document (SDD): User Settings

## 1. Introduction

### 1.1 Purpose

This document specifies the architecture, data model, API contracts, and UI implementation for the User Settings feature of the Kyber SaaS template. It is intended to be complete enough that a developer can implement the feature without making any architectural decisions not resolved here.

### 1.2 Scope

**Included:**

- Profile settings: display name, avatar URL
- Account security: change email (requires current password), change password (requires current password)
- Notification preferences: per-category email notification toggles (marketing, product updates, security alerts)
- Danger zone: account deletion with password confirmation

**Explicitly NOT included:**

- OAuth/social account linking or unlinking
- Two-factor authentication (2FA) setup
- Billing or subscription management
- Team or organization settings
- Avatar file upload (avatar is a URL string only; file upload is a separate feature)
- Email verification flow on email change (verification is out of scope; the email is updated directly — see section 4.1 for accepted trade-off)
- Admin-level user management

### 1.3 Definitions

| Term | Meaning |
|---|---|
| Better Auth | The auth library managing sessions, credentials, and the `Account` / `Session` tables |
| `credential` account | An `Account` row with `providerId = "credential"` — holds the bcrypt password hash in the `password` field |
| `UserPreferences` | New Prisma model introduced by this feature to store per-user notification flags |
| Settings tab | One of the four top-level sections rendered inside the settings page: Profile, Account, Notifications, Danger Zone |
| SSR session check | The pattern in `dashboard/index.astro` that calls `authClient.getSession()` server-side and redirects to `/login` if no session exists |

---

## 2. System Overview

### 2.1 Architecture

```mermaid
graph TD
    Browser[User Browser]
    SettingsPage[Astro SSR\n/dashboard/settings]
    ProfileForm[ProfileForm.tsx\nReact island]
    AccountForm[AccountForm.tsx\nReact island]
    NotifForm[NotificationsForm.tsx\nReact island]
    DangerForm[DangerZoneForm.tsx\nReact island]
    Backend[NestJS Backend :3000]
    SettingsController[SettingsController\n/api/v1/settings]
    SettingsService[SettingsService]
    BetterAuth[Better Auth\n/api/auth/*]
    DB[(PostgreSQL)]

    Browser -->|GET /dashboard/settings| SettingsPage
    SettingsPage -->|SSR session check cookie| BetterAuth
    SettingsPage -->|GET /api/v1/settings/me SSR| SettingsController
    SettingsPage -->|renders| ProfileForm
    SettingsPage -->|renders| AccountForm
    SettingsPage -->|renders| NotifForm
    SettingsPage -->|renders| DangerForm

    ProfileForm -->|PATCH /api/v1/settings/profile| SettingsController
    AccountForm -->|PATCH /api/v1/settings/email| SettingsController
    AccountForm -->|PATCH /api/v1/settings/password| SettingsController
    NotifForm -->|PATCH /api/v1/settings/notifications| SettingsController
    DangerForm -->|DELETE /api/v1/settings/account| SettingsController

    SettingsController --> SettingsService
    SettingsService --> DB
    SettingsService -->|password verify/update| BetterAuth
```

### 2.2 Tech Stack Additions

| Addition | Reason |
|---|---|
| `@nestjs/throttler` | Rate limiting on password-verification endpoints to mitigate brute-force attacks |
| `SettingsModule` (NestJS) | New domain module |
| `bcryptjs` | Password verify and hash; already a transitive dep of `better-auth` — import directly. If not resolvable, add explicitly: `pnpm add bcryptjs` + `pnpm add -D @types/bcryptjs` in the `backend` workspace |

---

## 3. System Design

### 3.1 Data Design

#### New model: `UserPreferences`

Add to `backend/prisma/schema.prisma`:

```prisma
model UserPreferences {
  id                    String   @id @default(cuid())
  userId                String   @unique
  user                  User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  emailMarketing        Boolean  @default(true)
  emailProductUpdates   Boolean  @default(true)
  emailSecurityAlerts   Boolean  @default(true)
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt
}
```

#### Modification to existing `User` model

Add the back-relation field (no migration change, Prisma relation only):

```prisma
model User {
  // ... existing fields unchanged ...
  sessions    Session[]
  accounts    Account[]
  preferences UserPreferences?  // add this line
}
```

#### Migration command

```bash
pnpm migrate:new add-user-preferences
```

#### Notes on existing models

- `User.name` and `User.image` are updated in-place via `PrismaService` — no schema changes to `User` itself.
- `User.email` is updated in-place. Better Auth's `Account` table is not touched on email change; the `User.email` field is the source of truth for login lookup.
- Password verification and update operate on the `Account` row where `providerId = "credential"`. The `password` field stores a bcrypt hash managed by Better Auth. The service will use `bcrypt.compare` to verify and `bcrypt.hash` to update — `bcryptjs` is a transitive dep of `better-auth` and is available; import it directly.

---

### 3.2 Interface Design (API)

All routes are prefixed `/api/v1/settings`. All routes require a valid Better Auth session cookie. The session is extracted in each handler by calling `auth.api.getSession({ headers: req.headers })` (the same pattern used in `AuthModule`).

#### Endpoint table

| Method | Path | Auth | Throttle override | Description |
|---|---|---|---|---|
| `GET` | `/api/v1/settings/me` | Required | Global default | Fetch combined profile + preferences |
| `PATCH` | `/api/v1/settings/profile` | Required | Global default | Update display name and/or avatar URL |
| `PATCH` | `/api/v1/settings/email` | Required | 5 req / 60 s | Change email with current password |
| `PATCH` | `/api/v1/settings/password` | Required | 5 req / 60 s | Change password |
| `PATCH` | `/api/v1/settings/notifications` | Required | Global default | Update notification preferences |
| `DELETE` | `/api/v1/settings/account` | Required | 3 req / 60 s | Delete account with password confirmation |

---

#### `GET /api/v1/settings/me`

**Request:** No body. Session cookie required.

**Response `200`:**

```typescript
{
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    createdAt: string; // ISO 8601
  };
  preferences: {
    emailMarketing: boolean;
    emailProductUpdates: boolean;
    emailSecurityAlerts: boolean;
  };
}
```

**Errors:**

| Status | Condition |
|---|---|
| `401` | No valid session |

**Implementation note:** If `UserPreferences` row does not yet exist for the user (e.g. existing users before migration), create it with defaults via `upsert` before returning.

---

#### `PATCH /api/v1/settings/profile`

**Request body:**

```typescript
{
  name?: string;   // 1–100 chars, required if image not provided
  image?: string;  // valid URL, max 2048 chars, or null to clear
}
```

At least one field must be present. Both may be provided simultaneously.

**Response `200`:**

```typescript
{
  id: string;
  name: string;
  image: string | null;
}
```

**Errors:**

| Status | Condition |
|---|---|
| `400` | No fields provided, name empty, name > 100 chars, image is not a valid URL |
| `401` | No valid session |

---

#### `PATCH /api/v1/settings/email`

**Request body:**

```typescript
{
  newEmail: string;        // valid email, max 255 chars
  currentPassword: string; // required, 1–72 chars
}
```

**Response `200`:**

```typescript
{ email: string } // the new email
```

**Errors:**

| Status | Condition |
|---|---|
| `400` | `newEmail` invalid format, `newEmail` same as current email, missing fields |
| `401` | No valid session, or `currentPassword` does not match stored hash |
| `409` | `newEmail` already in use by another account |
| `429` | Rate limit exceeded (5 per 60 s) |

**Implementation note:**

1. Load session user id.
2. Load the `Account` row: `WHERE userId = ? AND providerId = 'credential'`.
3. `bcrypt.compare(currentPassword, account.password)` — on failure return `401`.
4. Check `User` table for existing row with `newEmail` — on collision return `409`.
5. `prisma.user.update({ where: { id }, data: { email: newEmail } })`.

**Accepted trade-off:** No verification email is sent. The new email is written directly. A user who enters a typo in the new email address will lose access to their account. This risk is accepted for v1. Mitigation: the endpoint requires the current password as a second factor, reducing accidental changes. A future iteration may add a Better Auth `emailVerification` plugin flow.

---

#### `PATCH /api/v1/settings/password`

**Request body:**

```typescript
{
  currentPassword: string; // 1–72 chars
  newPassword: string;     // 8–72 chars
  confirmPassword: string; // must equal newPassword (validated server-side)
}
```

**Response `200`:**

```typescript
{ success: true }
```

**Errors:**

| Status | Condition |
|---|---|
| `400` | `newPassword` < 8 chars, `confirmPassword` != `newPassword`, missing fields |
| `401` | No valid session, or `currentPassword` does not match stored hash |
| `429` | Rate limit exceeded (5 per 60 s) |

**Implementation note:**

1. Load credential `Account` row: `WHERE userId = ? AND providerId = 'credential'`.
2. Verify `currentPassword` against `account.password` hash via `bcrypt.compare`. On failure return `401`.
3. Hash `newPassword`: `bcrypt.hash(newPassword, 10)`.
4. `prisma.account.update({ where: { id: account.id }, data: { password: hash } })`.
5. Extract the current session token from the request cookie (the `better-auth.session_token` cookie value). Forward this token to the service as `currentSessionToken`.
6. Kill all other sessions: `prisma.session.deleteMany({ where: { userId, NOT: { token: currentSessionToken } } })`.

The current session is preserved so the user remains logged in on the device they changed the password from. All other active sessions (other browsers, other devices) are invalidated immediately.

---

#### `PATCH /api/v1/settings/notifications`

**Request body:**

```typescript
{
  emailMarketing?: boolean;
  emailProductUpdates?: boolean;
  emailSecurityAlerts?: boolean;
}
```

At least one field must be present.

**Response `200`:**

```typescript
{
  emailMarketing: boolean;
  emailProductUpdates: boolean;
  emailSecurityAlerts: boolean;
}
```

**Errors:**

| Status | Condition |
|---|---|
| `400` | No fields provided, non-boolean value |
| `401` | No valid session |

**Implementation note:** Use `upsert` on `UserPreferences` keyed on `userId`.

---

#### `DELETE /api/v1/settings/account`

**Request body:**

```typescript
{
  currentPassword: string; // required
}
```

**Response `200`:**

```typescript
{ success: true }
```

**Errors:**

| Status | Condition |
|---|---|
| `400` | Missing `currentPassword` |
| `401` | No valid session, or password mismatch |
| `429` | Rate limit exceeded (3 per 60 s) |

**Implementation note:**

1. Verify password against credential `Account`.
2. `prisma.user.delete({ where: { id } })` — cascade deletes propagate to `Session`, `Account`, `UserPreferences` via `onDelete: Cascade`.
3. After deletion, respond `{ success: true }`. The browser should redirect to `/`. The session cookie references a now-deleted `Session` row and will be rejected on next request.

---

### 3.3 UI/UX Design

#### Page: `/dashboard/settings`

File: `frontend/src/pages/dashboard/settings.astro`

- SSR session check (identical pattern to `dashboard/index.astro`).
- SSR fetch to `GET /api/v1/settings/me` forwarding the cookie header. Pass `user` and `preferences` as props to React islands.
- Layout: same sidebar + topbar shell as `dashboard/index.astro`. The "Settings" nav link is made active (black background, white text).
- Page body: vertically stacked sections, each section is a brutalist card (`border-2 border-black bg-white p-6 shadow-[4px_4px_0px_0px_#000]`).
- No tab/accordion — all four sections are visible on scroll. Section order: Profile, Account, Notifications, Danger Zone.
- Section headers: `<h2>` uppercase, bold, `border-b-2 border-black pb-2 mb-6 text-xl font-black uppercase`.

#### Section visual specs

**Profile section**

- Two fields stacked: Display Name (text input), Avatar URL (text input, placeholder `https://...`).
- Save button: primary brutalist button (`bg-black text-white border-2 border-black rounded-none hover:bg-white hover:text-black shadow-[2px_2px_0px_0px_#000]`), label "SAVE PROFILE".
- On success: inline success banner `bg-brand-primary border-2 border-black p-2 font-mono text-sm` with text "Profile updated."
- On error: inline error banner `bg-[#ff0000] text-white border-2 border-black p-2 font-mono text-sm`.

**Account section**

Two sub-cards within the section, separated by `border-t-2 border-black mt-6 pt-6`:

_Change Email sub-card_

- Fields: New Email (email input), Current Password (password input).
- Button: "CHANGE EMAIL".
- Success message: "Email updated."

_Change Password sub-card_

- Fields: Current Password, New Password, Confirm New Password (all password inputs).
- Password strength is NOT shown (out of scope).
- Button: "CHANGE PASSWORD".
- Success message: "Password updated. Other sessions have been signed out."

**Notifications section**

Three rows, each row: checkbox + label, stacked vertically with `gap-4`.

| Field | Label |
|---|---|
| `emailMarketing` | Receive marketing emails |
| `emailProductUpdates` | Receive product update emails |
| `emailSecurityAlerts` | Receive security alert emails |

Checkbox styling: `w-5 h-5 border-2 border-black rounded-none accent-black cursor-pointer`.

Button: "SAVE PREFERENCES".

**Danger Zone section**

- Section header uses `bg-[#ff0000] text-white border-2 border-black p-2 mb-6` instead of a plain border-bottom.
- Description text (font-mono, text-sm): "Deleting your account is permanent and cannot be undone. All your data will be removed immediately."
- Single password input labeled "Confirm your password".
- Button: `bg-[#ff0000] text-white border-2 border-black rounded-none hover:bg-white hover:text-[#ff0000] hover:border-[#ff0000] shadow-[2px_2px_0px_0px_#ff0000]`, label "DELETE MY ACCOUNT".
- On click: browser `window.confirm()` dialog before submitting — "Are you sure? This cannot be undone." If confirmed, submit. If declined, abort.
- On success: call `authClient.signOut()` then redirect to `/`.

#### Input component spec (all inputs in this feature)

```
class="w-full border-2 border-black p-2 rounded-none font-mono
       focus:outline-none focus:bg-gray-100 bg-white"
```

Disabled state: `opacity-50 cursor-not-allowed`.

#### Loading state

All form submit buttons: while request is in-flight, disable the button and replace label text with "..." (no spinner). Re-enable on response regardless of outcome.

---

### 3.4 Component Architecture

New files to create (all paths relative to repo root):

```
backend/src/settings/
├── settings.module.ts
├── settings.controller.ts
├── settings.service.ts
└── dto/
    ├── update-profile.dto.ts
    ├── update-email.dto.ts
    ├── update-password.dto.ts
    ├── update-notifications.dto.ts
    └── delete-account.dto.ts

frontend/src/pages/dashboard/
└── settings.astro

frontend/src/components/features/settings/
├── ProfileForm.tsx
├── AccountForm.tsx
├── NotificationsForm.tsx
└── DangerZoneForm.tsx
```

#### `settings.module.ts`

```typescript
@Module({
  imports: [PrismaModule],
  controllers: [SettingsController],
  providers: [SettingsService],
})
export class SettingsModule {}
```

Import `SettingsModule` in `app.module.ts` alongside `PrismaModule` and `AuthModule`.

#### `settings.controller.ts` skeleton

- Inject `SettingsService`.
- Each handler calls `auth.api.getSession({ headers: toWebRequest(req).headers })` to resolve the current user. If null, throw `UnauthorizedException`.
- Extract `session.user.id` and pass to service methods.
- For `PATCH /password`: also extract the raw session token from the `better-auth.session_token` cookie and pass it as `currentSessionToken` to `SettingsService.updatePassword`.
- Use NestJS built-in `ValidationPipe` on all DTOs (enable globally or per-controller with `@UsePipes(new ValidationPipe({ whitelist: true }))`).

#### `settings.service.ts` responsibilities

- `getMe(userId)` — returns user + upserted preferences.
- `updateProfile(userId, dto)` — `prisma.user.update`.
- `updateEmail(userId, dto)` — password verify + email collision check + `prisma.user.update`.
- `updatePassword(userId, currentSessionToken, dto)` — password verify + bcrypt hash + `prisma.account.update` + `prisma.session.deleteMany({ where: { userId, NOT: { token: currentSessionToken } } })`.
- `updateNotifications(userId, dto)` — `prisma.userPreferences.upsert`.
- `deleteAccount(userId, dto)` — password verify + `prisma.user.delete`.

#### DTO field decorators (class-validator)

`UpdateProfileDto`:
```typescript
@IsOptional() @IsString() @MinLength(1) @MaxLength(100) name?: string;
@IsOptional() @IsUrl() @MaxLength(2048) image?: string | null;
// Custom validator: at least one of name/image must be present
```

`UpdateEmailDto`:
```typescript
@IsEmail() @MaxLength(255) newEmail: string;
@IsString() @MinLength(1) @MaxLength(72) currentPassword: string;
```

`UpdatePasswordDto`:
```typescript
@IsString() @MinLength(1) @MaxLength(72) currentPassword: string;
@IsString() @MinLength(8) @MaxLength(72) newPassword: string;
@IsString() confirmPassword: string;
// Service layer checks confirmPassword === newPassword
```

`UpdateNotificationsDto`:
```typescript
@IsOptional() @IsBoolean() emailMarketing?: boolean;
@IsOptional() @IsBoolean() emailProductUpdates?: boolean;
@IsOptional() @IsBoolean() emailSecurityAlerts?: boolean;
```

`DeleteAccountDto`:
```typescript
@IsString() @MinLength(1) currentPassword: string;
```

#### React island props interface

Each island receives its initial data as a prop so the SSR-fetched values are immediately rendered without a client-side loading state:

```typescript
// ProfileForm.tsx
interface ProfileFormProps {
  initialName: string;
  initialImage: string | null;
}

// AccountForm.tsx — no initial props needed (no current password displayed)

// NotificationsForm.tsx
interface NotificationsFormProps {
  initialPreferences: {
    emailMarketing: boolean;
    emailProductUpdates: boolean;
    emailSecurityAlerts: boolean;
  };
}

// DangerZoneForm.tsx — no initial props needed
```

All islands use `fetch` with `credentials: 'include'` so the session cookie is sent.

---

## 4. Security

### 4.1 Authentication and Authorization

- Every `SettingsController` handler resolves the session from the incoming cookie via `auth.api.getSession`. If no session, `401` is returned before any service call.
- User id for all operations is taken exclusively from the verified session — never from the request body or a URL parameter. This prevents horizontal privilege escalation.
- The `DELETE /api/v1/settings/account` endpoint requires password confirmation in addition to session validity, providing defense-in-depth against CSRF-style account deletion.
- **Email change — no verification email (accepted trade-off).** The new email is written directly to `User.email`. A typo in the new email will lock the user out of their account because password-reset flows use the email address on record. This risk is accepted for v1. The required `currentPassword` field reduces accidental changes. A future iteration should add Better Auth's `emailVerification` plugin before this endpoint goes to production with real users.
- **Password change — session invalidation.** On a successful password change, all sessions belonging to the user except the one that made the request are deleted: `prisma.session.deleteMany({ where: { userId, NOT: { token: currentSessionToken } } })`. The current session token is read from the `better-auth.session_token` cookie in the controller and forwarded to the service. The active session on the device used to change the password is preserved; all other devices are signed out immediately.
- **Password forms are always shown.** The settings page is only accessible to authenticated users. All users in this template authenticate via email/password (credential accounts). No `hasPassword` flag or conditional rendering is needed.

### 4.2 Validation

- All inputs validated with `class-validator` via NestJS `ValidationPipe` with `whitelist: true` (strips unknown fields) and `forbidNonWhitelisted: true`.
- Password length capped at 72 chars to match bcrypt's effective input limit.
- Email uniqueness checked in the service layer after input validation; the Prisma unique constraint on `User.email` is a final backstop.
- `image` field: validated as a URL. The backend does not fetch or proxy the URL — it stores it as-is. XSS risk is on the frontend's rendering (use `<img src={image}>` not `innerHTML`).
- Passwords are never logged. `currentPassword`, `newPassword`, `confirmPassword` fields must not appear in any logger output; apply `@Exclude()` on DTO fields if using class-transformer response serialization.
- bcrypt work factor: `10` rounds. If the application has a global bcrypt work factor config, use that instead.

### 4.3 Rate Limiting

Rate limiting is implemented via `@nestjs/throttler`.

#### Global configuration

Register in `AppModule`:

```typescript
ThrottlerModule.forRoot([{ ttl: 60000, limit: 10 }])
```

Apply `ThrottlerGuard` globally in `AppModule` providers:

```typescript
providers: [
  {
    provide: APP_GUARD,
    useClass: ThrottlerGuard,
  },
  // ...other providers
],
```

This applies a default of 10 requests per 60 seconds to all routes.

#### Per-endpoint overrides

Apply `@Throttle()` on the following controller methods to tighten limits on password-verification endpoints:

| Endpoint | Decorator | Effective limit |
|---|---|---|
| `PATCH /api/v1/settings/email` | `@Throttle({ default: { ttl: 60000, limit: 5 } })` | 5 req / 60 s |
| `PATCH /api/v1/settings/password` | `@Throttle({ default: { ttl: 60000, limit: 5 } })` | 5 req / 60 s |
| `DELETE /api/v1/settings/account` | `@Throttle({ default: { ttl: 60000, limit: 3 } })` | 3 req / 60 s |

#### Behavior

- NestJS throttler automatically throws `ThrottlerException` (HTTP 429) when the limit is exceeded. No custom exception filter is required.
- The throttler middleware automatically appends `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers to every response.
- Throttle keys are scoped per IP by default. No user-scoped keying is required for v1.

---

## 5. Infrastructure

### 5.1 New Environment Variables

No new environment variables are required. All operations use the existing `DATABASE_URL` and `BETTER_AUTH_SECRET`.

### 5.2 External Dependencies

| Package | Workspace | Install command | Purpose |
|---|---|---|---|
| `@nestjs/throttler` | `backend` | `pnpm add @nestjs/throttler` | Rate limiting |
| `bcryptjs` | `backend` | `pnpm add bcryptjs` (if not already resolvable as transitive dep) | Password verify and hash |
| `@types/bcryptjs` | `backend` | `pnpm add -D @types/bcryptjs` | TypeScript types for bcryptjs |

### 5.3 Migration

Run after schema change:

```bash
pnpm migrate:new add-user-preferences
```

Existing users will have no `UserPreferences` row. The `GET /api/v1/settings/me` handler uses `upsert` to create the row with defaults on first access. No backfill migration script is needed.

---

## 6. Open Questions

None — all questions resolved prior to implementation.
