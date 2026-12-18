# CaterPro - Development Milestones & Tasks

## Milestone 1: Project Setup, Auth & RBAC
- [ ] Setup Express + TypeScript + Mongoose (MongoDB) backend in `caterpro-server/` (port `5000`, modular `*.route.ts`, `*.controller.ts`, `*.service.ts` structure) and Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui frontend in `caterpro-client/` (port `3000`), managed as two separate Git repositories (`caterpro-client` and `caterpro-server`).
- [ ] Configure `.env` files securely on both client and server (CORS ready for production).
- [ ] Integrate BetterAuth with MongoDB adapter, Google social login, and JWT plugin.
- [ ] Implement reusable `verifyAuth` (verifying BetterAuth JWT tokens via JWKS using `jose`) and `requireRole(allowedRoles)` middleware on Express backend.

## Milestone 2: Core Backend CRUD & Public Filtering
- [ ] Admin Categories CRUD APIs (`/api/v1/categories`).
- [ ] Manager Packages CRUD APIs (`/api/v1/packages`) with embedded `menuItems` and safe archival when bookings exist.
- [ ] Public `GET /api/v1/packages` with backend search, category filter, price range filter, sorting, and pagination.
- [ ] Package Details endpoint (`/api/v1/packages/:id`).

## Milestone 3: Booking Workflow & Server-Side Calculations
- [ ] Customer booking creation (`POST /api/v1/bookings`) with Zod validation and server-side `totalAmount` calculation.
- [ ] Customer cancel `Pending` booking endpoint.
- [ ] Manager accept/reject booking endpoints and event progress transitions (`Confirmed` -> `Preparation` -> `In Progress` -> `Completed`).
- [ ] Enforce strict ownership and status transition checks.

## Milestone 4: Payments, Reviews & Analytics (Aggregations)
- [ ] Integrate SSLCommerz/Stripe payment initiation & server-side verification (`Unpaid` -> `Paid`).
- [ ] Block payment if `bookingStatus !== "Completed"` and block duplicate successful payments.
- [ ] Customer review submission after completed event and public endpoints to display package reviews & home testimonials.
- [ ] MongoDB Aggregation Pipeline endpoints for Customer, Manager, and Admin dashboard statistics.

## Milestone 5: AI Catering Assistant (Final Phase)
- [ ] Build `POST /api/v1/ai/chat` using `@google/genai` grounded strictly in real MongoDB package data.
- [ ] Build the conversational CaterPro Assistant UI widget with loading states and error handling.

## Milestone 6: Frontend Pages, Dashboards & Polish
- [ ] Shared Layout: Responsive Navbar (logo, links, auth/profile dropdown, Dashboard link, Logout, mobile menu) & Footer (quick links, contact, social links with new X logo, copyright, Newsletter subscription UI).
- [ ] Home Page (with Framer Motion): Hero ("Explore Catering Services" & "Become a Catering Partner" CTAs), Featured Catering Packages (dynamic with loading/empty states), How CaterPro Works, Popular Catering Categories, Why Choose CaterPro?, Dynamic Customer Testimonials, and Catering Partner CTA section.
- [ ] Public pages: All Packages (`/packages` with equal-height/width card grid), Package Details (`/packages/[id]` with embedded menu items & customer reviews/ratings), About, Contact, Login, Register, 404 & Unauthorized.
- [ ] Customer Dashboard sub-routes: `/dashboard/customer` (Overview), `/dashboard/customer/packages`, `/dashboard/customer/bookings`, `/dashboard/customer/bookings/[id]`, `/dashboard/customer/profile`.
- [ ] Manager Dashboard sub-routes: `/dashboard/manager` (Overview), `/dashboard/manager/packages`, `/dashboard/manager/bookings`, `/dashboard/manager/events`, `/dashboard/manager/payments`, `/dashboard/manager/profile`.
- [ ] Admin Dashboard sub-routes: `/dashboard/admin` (Overview), `/dashboard/admin/managers`, `/dashboard/admin/customers`, `/dashboard/admin/packages`, `/dashboard/admin/categories`, `/dashboard/admin/bookings`, `/dashboard/admin/transactions`.
- [ ] Dashboard & UI Polish: Responsive sidebar/header, charts, tables, loading skeletons, empty states, confirmation dialogs, and toast notifications across all dashboards.
- [ ] Final production check (refresh on private routes, CORS, 20+ client commits in `caterpro-client`, 12+ server commits in `caterpro-server`, complete `README.md`).
