# CaterPro — Catering Service Management Platform

> **Project Status:** Core Development & Security Pass Complete (Ready for Deployment)
>
> CaterPro is a full-stack online catering service management platform that connects customers with catering businesses—enabling transparent package discovery, embedded menu previews, structured event booking workflows, pay-after-completion Stripe payments, and a database-grounded AI catering assistant.

---

## Live Links & Repositories

- **Live Application:** `TBD (Deployment Pending)`
- **Repository (Monorepo):** [dipanjandev/caterpro-project](https://github.com/dipanjandev/caterpro-project) (`caterpro-client/` & `caterpro-server/`)

---

## Purpose & Core Concept

Organizing catering for weddings, corporate events, birthdays, and family gatherings often involves scattered communication and unclear pricing. **CaterPro** centralizes the entire lifecycle:

1. **Transparent Fixed Pricing:** Every catering package has a fixed `pricePerPerson` with server-side `totalAmount` calculation (`pricePerPerson * guestCount`)—no negotiation and no frontend price tampering.
2. **Pay After Service Completion:** Customers book without upfront payment. Only after the Catering Manager completes the event (`bookingStatus === "Completed"`) is full online payment via **Stripe** unlocked.
3. **Grounded AI Guidance:** **CaterPro Assistant** (powered by `@google/genai`, dashboard-only) recommends real, active packages from MongoDB and lets the signed-in user check **only their own** booking progress and last payment status.

---

## Stakeholder Roles (RBAC)

| Role | Capabilities |
| :--- | :--- |
| **Customer (`customer`)** | Default signup role. Browse/filter packages, submit booking requests, cancel `Pending` bookings, track 5-step event progress, pay in full via Stripe after completion, leave reviews, and chat with CaterPro Assistant. |
| **Catering Manager (`manager`)** | Authorized by Admin. Manage packages with embedded menu items, accept/reject booking requests, advance event stages (`Confirmed` → `Preparation` → `In Progress` → `Completed`), view payments & analytics, edit business profile, and also book other caterers' packages as a customer. |
| **Admin (`admin`)** | Full platform governance. Manage managers & customers (promote/demote `Customer ↔ Manager`, activate/deactivate), CRUD catering categories, moderate & feature packages, monitor/flag/moderate bookings, inspect all transactions, and view platform-wide analytics. |

---

## Key Features

- **Authentication & Live RBAC:** BetterAuth with MongoDB adapter (Email/Password + Google OAuth), JWT/JWKS verification on Express via `jose`, dynamic `requireRole(allowedRoles)` middleware, live MongoDB `role` & `isActive` checks, and `DashboardAuthGuard` with a dedicated **Account Deactivated** screen.
- **Public Package Discovery:** Backend-driven search, category filtering, price range filtering, featured flag, sorting (`price_asc` / `price_desc`, newest), and pagination via `GET /api/v1/packages`.
- **Embedded Menu Management:** Menu items (`name`, `description`, `foodCategory`, `image?`) live directly inside their parent Catering Package document, with snapshot preservation in bookings and safe soft-archival (`isArchived: true`) when historical bookings exist.
- **End-to-End Booking & Event Workflow:** Strict ownership checks, Zod validation, atomic cancel/decision checks, and forward-only status transitions (`Pending` → `Confirmed` → `Preparation` → `In Progress` → `Completed`).
- **Secure Stripe Payments:** Fixed full-amount Checkout Sessions, duplicate payment prevention, and server-side verification (`Unpaid` → `Paid`) with `sessionId`/`transactionId` cross-checks.
- **Aggregation Analytics:** MongoDB Aggregation Pipelines powering Customer, Manager, and Admin dashboards (6M/12M revenue & booking trends, status distribution, popular packages, awaiting payments).
- **CaterPro Assistant (AI):** Protected `POST /api/v1/ai/chat` backend endpoint using `@google/genai`, strictly grounded in live active packages and the authenticated user's own non-PII booking/payment summaries.
- **Polished Responsive UI:** Next.js App Router, Tailwind CSS, `shadcn/ui` (including `sonner` light-mode toasts & skeletons), Framer Motion (`motion/react`), Recharts, custom `404`/`403`/loading pages, and `overflow-x-auto` responsive tables.

---

## Tech Stack & Key Packages

### Frontend (`caterpro-client/`)
- **Framework:** `next` (`16.5.1`, App Router), `react` (`19.3.1`), `typescript`
- **Styling & UI:** `tailwindcss` v4, `shadcn/ui`, `lucide-react`, `sonner`, `motion` (Framer Motion), `recharts`
- **Auth Client:** `better-auth` (`jwtClient` plugin)

### Backend (`caterpro-server/`)
- **Runtime & Server:** `express` v5, `typescript` (ESM), `cors`, `dotenv`, `multer`
- **Database & Validation:** `mongoose` v9 (MongoDB Atlas / local), `zod` — modular `*.route.ts`, `*.controller.ts`, `*.service.ts`, `*.validation.ts`
- **Auth & Security:** `better-auth` (`@better-auth/mongo-adapter` + JWT plugin), `jose` (JWKS verification)
- **Payments & AI:** `stripe`, `@google/genai`

---

## Database Collections (`caterpro-db`)

1. **`users`** — BetterAuth-managed accounts with `role` (`customer` | `manager` | `admin`), `isActive`, contact info, and manager business profile fields.
2. **`categories`** — Catering categories (`name`, `description`, `image`/`icon`, `isActive`).
3. **`packages`** — Catering packages with `pricePerPerson`, `minGuestCount`, `isAvailable`, `isArchived`, `isFeatured`, and embedded `menuItems[]`.
4. **`bookings`** — Event details, frozen `packageSnapshot`, server-calculated `totalAmount`, `bookingStatus`, `paymentStatus`, and admin moderation fields.
5. **`payments`** — Stripe transaction records (`transactionId`, `amount`, `method: "stripe"`, `status`, `gatewayResponse`, `paidAt`).
6. **`reviews`** — Customer 1–5 star ratings and comments linked to completed bookings (1 review per booking).

---

## Application Routes

### Public & Auth Routes
- `/` — Home (Hero, Featured Packages, How CaterPro Works, Popular Categories, Why Choose CaterPro, Testimonials, Partner CTA)
- `/packages` — All Catering Packages (search, filter, sort & pagination)
- `/packages/[id]` — Package Details (embedded menu items, safe manager info, reviews & booking form)
- `/about`, `/contact`, `/login`, `/register`, `/unauthorized`

### Role-Based Dashboards (`/dashboard/*`, protected by `DashboardAuthGuard`)
- **Customer:** `/dashboard/customer`, `/bookings`, `/bookings/[id]`, `/bookings/[id]/pay`, `/bookings/[id]/pay/success`, `/progress`, `/profile`
- **Manager:** `/dashboard/manager`, `/packages`, `/bookings`, `/events`, `/payments`, `/profile`
- **Admin:** `/dashboard/admin`, `/managers`, `/customers`, `/packages`, `/categories`, `/bookings`, `/transactions`

---

## Local Setup

### 1. Backend (`caterpro-server`)
```bash
cd caterpro-server
npm install
cp .env.example .env   # Fill in your real credentials in .env
npm run dev            # Runs on http://localhost:5000
```

### 2. Frontend (`caterpro-client`)
```bash
cd caterpro-client
npm install
cp .env.example .env   # Set NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev            # Runs on http://localhost:3000
```

> Never commit `.env` files or place private secrets (`MONGODB_URI`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `STRIPE_SECRET_KEY`, `GEMINI_API_KEY`, `IMGBB_API_KEY`) inside `NEXT_PUBLIC_*` variables.

---

## Development Roadmap

- [x] **Milestone 1:** Project Setup, BetterAuth (MongoDB + Google OAuth + JWT), & RBAC Middleware
- [x] **Milestone 2:** Users, Categories & Packages CRUD (Embedded Menus) + Public Filtering API
- [x] **Milestone 3:** Booking Workflow, Status Transitions & Server-Side Calculations
- [x] **Milestone 4:** Stripe Payment Integration (Pay After Completion), Reviews & Aggregation Analytics
- [x] **Milestone 5:** AI Catering Assistant (`@google/genai`) with Scoped Personal Status Lookup
- [x] **Milestone 6:** Public Pages, Role-Based Dashboards, Live Role Guard, Sonner Toasts & Security Audit

---

## Project Documentation

- [GEMINI.md](./GEMINI.md) — Engineering rules, business constraints, and coding standards
- [DESIGN.md](./DESIGN.md) — UI/UX color palette, typography, and `shadcn/ui` component rules
- [database_design.md](./docs/database_design.md) — Stakeholder roles, MongoDB schema design, and state transitions
- [api_design.md](./docs/api_design.md) — REST API endpoint contracts, RBAC permissions, and HTTP status codes
- [TASKS.md](./docs/TASKS.md) — Step-by-step milestone checklist
- [caterpro-client/README.md](./caterpro-client/README.md) — Frontend setup & scripts
- [caterpro-server/README.md](./caterpro-server/README.md) — Backend API setup & scripts
