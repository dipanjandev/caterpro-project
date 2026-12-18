# CaterPro — Catering Service Management Platform

> **Project Status:** Initial Setup & Architecture Phase (In Progress)
>
> CaterPro is a full-stack online catering service management platform that connects customers with catering businesses—enabling transparent package discovery, embedded menu previews, structured event booking workflows, pay-after-completion online payments, and AI-assisted package recommendations.

---

## Live Links & Repositories

- **Live Application:** `TBD (Deployment Pending)`
- **Repository (Monorepo):** [dipanjandev/caterpro-project](https://github.com/dipanjandev/caterpro-project) (`caterpro-client/` & `caterpro-server/`)

---

## Purpose & Core Concept

Organizing catering for weddings, corporate events, birthdays, and family gatherings often involves scattered communication and unclear pricing. **CaterPro** centralizes the entire lifecycle:

1. **Transparent Fixed Pricing:** Every catering package has a fixed `pricePerPerson` with server-side `totalAmount` calculation (`pricePerPerson * guestCount`)—no hidden negotiation or frontend price tampering.
2. **Pay After Service Completion:** Customers book without upfront payment. Only after the Catering Manager completes the event (`bookingStatus === "Completed"`) is full online payment unlocked.
3. **Grounded AI Guidance:** **CaterPro Assistant** (powered by `@google/genai`) recommends real, active packages directly from MongoDB based on event type, guest count, budget, and food preferences.

---

## Stakeholder Roles (RBAC)

| Role | Capabilities |
| :--- | :--- |
| **Customer (`customer`)** | Default signup role. Browse/filter packages, submit booking requests, cancel `Pending` bookings, track event progress, pay after completion, leave reviews, and chat with CaterPro Assistant. |
| **Catering Manager (`manager`)** | Authorized by Admin. Manage packages with embedded menu items, accept/reject booking requests, update event stages (`Confirmed` → `Preparation` → `In Progress` → `Completed`), and track revenue & analytics. |
| **Admin (`admin`)** | Full platform governance. Manage users/roles, activate/deactivate managers, CRUD catering categories, moderate packages, monitor all bookings & transactions, and view platform-wide analytics. |

---

## Key Features

- **Authentication & Security:** BetterAuth with MongoDB adapter, Email/Password & Google social login, JWT verification on Express, and dynamic `requireRole(allowedRoles)` RBAC middleware.
- **Public Package Discovery:** Backend-driven search, category filtering, price range filtering, price sorting (`price_asc` / `price_desc`), and pagination via `GET /api/packages`.
- **Embedded Menu Management:** Menu items (`name`, `description`, `foodCategory`, `image?`) live directly inside their parent Catering Package document, with snapshot preservation in bookings and safe package archival when historical bookings exist.
- **End-to-End Booking & Event Workflow:** Strict ownership checks, Zod request validation, and controlled status transitions (`Pending` → `Confirmed` → `Preparation` → `In Progress` → `Completed`).
- **Secure Online Payments:** SSLCommerz / Stripe integration with unique transaction IDs, duplicate payment protection, and server-side verification (`Unpaid` → `Paid`).
- **Aggregation Analytics:** MongoDB Aggregation Pipelines powering Customer, Manager, and Admin dashboards (monthly revenue, booking distribution, popular packages, pending payments).
- **CaterPro Assistant (AI):** Backend-only `@google/genai` endpoint grounded strictly in real database packages (no hallucinated pricing or availability).
- **Responsive UI & Animations:** Modern Next.js App Router UI with Framer Motion, loading skeletons, empty states, confirmation dialogs, and toast notifications.

---

## Planned Tech Stack & Key Packages

### Frontend
- **Framework:** `next` (Next.js App Router), `react`, `typescript`
- **Styling & UI:** `tailwindcss`, `shadcn/ui`, `framer-motion`
- **Auth Client:** `better-auth`

### Backend
- **Runtime & Server:** `express`, `typescript`, `cors`, `dotenv`
- **Database & Validation:** `mongoose` (MongoDB), `zod` — modular `*.route.ts`, `*.controller.ts`, `*.service.ts` architecture
- **Auth & Security:** `better-auth` (MongoDB Adapter + JWT Plugin), `jose` (JWKS verification on Express)
- **Payments:** SSLCommerz / `stripe`
- **AI Integration:** `@google/genai`

---

## Database Design (MongoDB Collections)

1. **`users`** — BetterAuth-managed accounts with `role` (`customer` | `manager` | `admin`), contact details, and optional manager business info.
2. **`categories`** — Catering categories (`name`, `description`, `image`/`icon`, `isActive`).
3. **`packages`** — Catering packages with `pricePerPerson`, `minGuestCount`, `isAvailable`, `isArchived`, and embedded `menuItems`.
4. **`bookings`** — Event details, `packageSnapshot` (preserving historical price & menu), server-calculated `totalAmount`, `bookingStatus`, and `paymentStatus`.
5. **`payments`** — Transaction records (`transactionId`, `amount`, `method`, `status`, `gatewayResponse`, `paidAt`).
6. **`reviews`** — Customer ratings and comments linked to completed bookings and packages.

---

## Planned Application Routes

### Public & Auth Routes
- `/` — Home (Hero, Featured Packages, How CaterPro Works, Categories, Why Choose CaterPro, Dynamic Testimonials, Partner CTA)
- `/packages` — All Catering Packages (Backend search, filter, sort & pagination)
- `/packages/[id]` — Package Details (Full menu items, manager info, customer reviews & booking form)
- `/about`, `/contact`, `/login`, `/register`

### Role-Based Dashboards
- **Customer:** `/dashboard/customer`, `/packages`, `/bookings`, `/bookings/[id]`, `/profile`
- **Manager:** `/dashboard/manager`, `/packages`, `/bookings`, `/events`, `/payments`, `/profile`
- **Admin:** `/dashboard/admin`, `/managers`, `/customers`, `/packages`, `/categories`, `/bookings`, `/transactions`

---

## Development Roadmap

- [ ] **Milestone 1:** Project Setup, BetterAuth (MongoDB + JWT), & RBAC Middleware
- [ ] **Milestone 2:** Categories & Packages CRUD (Embedded Menus) + Public Filtering API
- [ ] **Milestone 3:** Booking Workflow, Status Transitions & Server-Side Calculations
- [ ] **Milestone 4:** Payment Integration (Pay After Completion), Reviews & Aggregation Analytics
- [ ] **Milestone 5:** AI Catering Assistant (`@google/genai`) & Chat UI Widget *(Final Phase)*
- [ ] **Milestone 6:** Public Pages, 18 Role-Based Dashboard Routes, Polish & Production Deployment

---

## Project Documentation

- [GEMINI.md](./GEMINI.md) — Engineering rules, business constraints, and coding standards
- [DESIGN.md](./DESIGN.md) — UI/UX color palette, typography, and `shadcn/ui` component rules
- [database_design.md](./docs/database_design.md) — Stakeholder roles, MongoDB schema design, and state transitions
- [api_design.md](./docs/api_design.md) — REST API endpoint contracts, RBAC permissions, and HTTP status codes
- [TASKS.md](./docs/TASKS.md) — Step-by-step milestone checklist
