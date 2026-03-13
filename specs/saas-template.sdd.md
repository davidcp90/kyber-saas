# Software Design Document (SDD): Brutalist SaaS Template

## 1. Introduction

### 1.1 Purpose
The purpose of this document is to specify the architecture, design, and implementation details for a "Brutalist" SaaS template. This template aims to provide a robust starting point for SaaS applications with a distinct, minimalist aesthetic, featuring a landing page, authentication system, and a protected dashboard.

### 1.2 Scope
The system comprises three main components:
- **Frontend:** A statically generated (SSG) landing page with server-side rendered (SSR) dashboard functionality, built with Astro and styled with Tailwind CSS.
- **Backend:** A scalable API server built with NestJS handling business logic and data persistence.
- **Database:** A PostgreSQL database for storing user data, sessions, and application state.
- **Authentication:** A unified authentication system using Better Auth, shared across frontend and backend.

### 1.3 Definitions
- **Brutalist Design:** An aesthetic characterized by raw, unpolished visuals, heavy borders, high contrast (often black and white), monospaced typography, and hard shadows.
- **SSG:** Static Site Generation.
- **SSR:** Server-Side Rendering.

## 2. System Overview

### 2.1 Architecture
The system follows a standard 3-tier architecture containerized via Docker Compose.

```mermaid
graph TD
    User[User Browser]
    Frontend[Astro Frontend :4321]
    Backend[NestJS Backend :3000]
    DB[(PostgreSQL :5432)]

    User -->|HTTP/HTML| Frontend
    User -->|XHR/JSON| Backend
    Frontend -->|SSR Data Fetch| Backend
    Backend -->|SQL| DB
```

### 2.2 Tech Stack
- **Frontend:** Astro 5.x, Tailwind CSS 4.x (or 3.x), Better Auth Client.
- **Backend:** NestJS 10.x, Prisma ORM, Better Auth Server (via `@thallesp/nestjs-better-auth` or direct integration).
- **Database:** PostgreSQL 16.
- **Infrastructure:** Docker, Docker Compose.

## 3. System Design

### 3.1 Data Design (Schema)
The database schema will be managed by Prisma and includes the standard Better Auth tables.

**Models:**

- **User:** Stores user identity.
  - `id`: String (UUID)
  - `email`: String (Unique)
  - `name`: String
  - `emailVerified`: Boolean
  - `image`: String (Optional)
  - `createdAt`: DateTime
  - `updatedAt`: DateTime

- **Session:** Manages active user sessions.
  - `id`: String
  - `userId`: String (FK -> User)
  - `token`: String (Unique)
  - `expiresAt`: DateTime
  - `ipAddress`: String (Optional)
  - `userAgent`: String (Optional)

- **Account:** Stores OAuth provider links (if needed later).
  - `id`: String
  - `userId`: String
  - `accountId`: String
  - `providerId`: String

- **VerificationToken:** For email verification.
  - `identifier`: String
  - `value`: String
  - `expiresAt`: DateTime

### 3.2 Interface Design (API)

**Authentication Endpoints (Handled by Better Auth):**
- `POST /api/auth/sign-up/email`: Register a new user.
- `POST /api/auth/sign-in/email`: Login with email/password.
- `POST /api/auth/sign-out`: Logout.
- `GET /api/auth/session`: Get current session.

**Application Endpoints:**
- `GET /api/v1/health`: Health check.
- `GET /api/v1/users/me`: Get current user profile (Protected).
- `GET /api/v1/dashboard/stats`: Get dashboard statistics (Protected).

### 3.3 UI/UX Design (Brutalist Style Guide)

**Typography:**
- Headings: Bold, Uppercase, Sans-Serif (e.g., `Inter`, `Space Grotesk`).
- Body: Monospace (e.g., `JetBrains Mono`, `Roboto Mono`) for data; Sans-Serif for readability.

**Color Palette:**
- **Background:** White (`#ffffff`) or Off-White (`#f0f0f0`).
- **Surface:** White (`#ffffff`).
- **Borders/Text:** Pure Black (`#000000`).
- **Accent:** Neon Green (`#00ff00`) or Hot Pink (`#ff00ff`) for primary actions.
- **Error:** Red (`#ff0000`).

**Component Styling:**
- **Containers:** `border-2 border-black bg-white p-4`.
- **Buttons:**
  - Default: `bg-white text-black border-2 border-black hover:bg-black hover:text-white transition-colors duration-0 rounded-none`.
  - Primary: `bg-black text-white border-2 border-black hover:bg-white hover:text-black`.
- **Shadows:** Hard shadows, no blur. `box-shadow: 4px 4px 0px 0px #000;`.
- **Inputs:** `border-2 border-black p-2 rounded-none focus:ring-0 focus:bg-gray-100`.

### 3.4 Component Architecture (Frontend)

- **`layouts/`**
  - `BaseLayout.astro`: Common HTML structure, meta tags.
  - `DashboardLayout.astro`: Sidebar + Topbar layout.
- **`components/ui/`**
  - `Button.astro`: Reusable button component.
  - `Card.astro`: Container with brutalist borders/shadows.
  - `Input.astro`: Form input.
  - `Badge.astro`: Status indicator.
- **`components/features/`**
  - `Navbar.astro`: Public navigation.
  - `Sidebar.astro`: Dashboard navigation.
  - `LoginForm.tsx` / `SignupForm.tsx`: Auth forms (Client-side interactive).

## 4. Security

### 4.1 Authentication Flow
1. **Client (Astro):** User submits credentials via `better-auth/client`.
2. **Server (NestJS):** Better Auth middleware verifies credentials against Postgres.
3. **Session:** A generic session cookie is set (HttpOnly, Secure, SameSite=Lax).
4. **Validation:** Subsequent requests to NestJS include the cookie; NestJS middleware validates the session.

### 4.2 CORS Policy
- The NestJS backend must explicitly allow the Astro frontend origin.
- `Access-Control-Allow-Origin`: `http://localhost:4321` (dev) / Production URL.
- `Access-Control-Allow-Credentials`: `true`.

## 5. Infrastructure

### 5.1 Docker Compose Services
- **postgres:**
  - Image: `postgres:16-alpine`
  - Ports: `5432:5432`
  - Volumes: `pgdata:/var/lib/postgresql/data`
- **backend:**
  - Build: `./backend`
  - Ports: `3000:3000`
  - Depends On: `postgres`
- **frontend:**
  - Build: `./frontend`
  - Ports: `4321:4321`
  - Depends On: `backend`

### 5.2 Environment Variables
- **Shared:**
  - `BETTER_AUTH_SECRET`: Random 32-char string.
  - `BETTER_AUTH_URL`: `http://localhost:3000` (Backend URL for server-side auth).
- **Backend:**
  - `DATABASE_URL`: `postgresql://user:password@postgres:5432/kyber_db`.
  - `FRONTEND_URL`: `http://localhost:4321`.
- **Frontend:**
  - `PUBLIC_API_URL`: `http://localhost:3000`.

