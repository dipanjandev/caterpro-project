# CaterPro - Development Milestones & Tasks

> Tasks are broken into small, commit-sized items so progress can be checked off (`[x]`) in any order.

## Milestone 1: Project Setup, Auth & RBAC
### Backend Base Setup (`caterpro-server/`)
- [x] Initialize Express + TypeScript (ESM) + CORS + `dotenv` setup on port `5000`
- [x] Add `env.ts` validation, `AppError`, standard API response types, `notFound`, and global `errorHandler`
- [x] Connect MongoDB with Mongoose (`caterpro-db`) and mount central `/api/v1` router
- [x] Add server availability check route (`GET /api/v1/availability`)
- [x] Configure server `.env.example` and CORS (`CLIENT_URL` with credentials)
- [x] Add `POST /api/v1/upload` image upload endpoint (Cloudinary/ImgBB)

### Frontend Base Setup (`caterpro-client/`)
- [x] Scaffold Next.js App Router + TypeScript + Tailwind CSS on port `3000`
- [x] Initialize `shadcn/ui`, `lucide-react`, and `DESIGN.md` theme (`Playfair Display`, `Inter`, Light Mode tokens)
- [x] Configure client `.env.example` (`NEXT_PUBLIC_API_URL`) and verify CORS with server
- [x] Extract shared TypeScript types into `caterpro-client/types/` (`api`, `auth`, `category`, `package`)

### Git & Repository Setup
- [ ] Split into two separate Git repositories for submission (`caterpro-client` and `caterpro-server`)

### Authentication & RBAC
- [x] Integrate BetterAuth with MongoDB adapter (`/api/auth/...`)
- [ ] Configure Google social login in BetterAuth
- [x] Enable BetterAuth JWT plugin (JWKS endpoint)
- [ ] Implement `verifyAuth` middleware on Express (verifying JWT via JWKS using `jose`)
- [ ] Implement reusable `requireRole(allowedRoles)` middleware on Express

## Milestone 2: Core Backend CRUD & Public Filtering
### Users & Profile APIs (`/api/v1/users`)
- [x] `GET /api/v1/users/me` and `PATCH /api/v1/users/me` (block `role` & `isActive` changes — *also blocks inactive manager business edits; `verifyAuth` & `req.user.id` pending security pass*)
- [x] `GET /api/v1/users` (Admin list/search/paginate users — *auth/RBAC pending security pass*)
- [x] `POST /api/v1/users/managers` (Admin authorize/create manager account — *auth/RBAC pending security pass*)
- [x] `PATCH /api/v1/users/:id/role` (Admin update user role — *auth/RBAC & self-demotion guard pending security pass*)
- [x] `PATCH /api/v1/users/:id/status` (Admin activate/deactivate user — *auth/RBAC & self-deactivation guard pending security pass*)

### Categories APIs (`/api/v1/categories`)
- [x] Create `Category` Mongoose model and seed 20 categories in MongoDB Atlas (`caterpro-db.categories`)
- [x] `GET /api/v1/categories` (Public active categories list)
- [x] Extend `GET /api/v1/categories` so `admin` can view inactive categories too *(`includeInactive=true` done; admin-only auth/RBAC guard pending security pass)*
- [x] `POST /api/v1/categories` (Admin create category with Zod validation — *auth/RBAC pending security pass*)
- [x] `PATCH /api/v1/categories/:id` (Admin update/toggle `isActive` — *auth/RBAC pending security pass*)
- [x] `DELETE /api/v1/categories/:id` (Admin delete/deactivate category — *safe deactivate when linked to packages done; auth/RBAC pending security pass*)

### Catering Packages & Embedded Menus (`/api/v1/packages`)
- [x] Create `Package` Mongoose model with embedded `menuItems[]`
- [x] `GET /api/v1/packages` (Public search, category filter, price range filter, featured, sorting, pagination — *active-manager filtering done*)
- [x] `GET /api/v1/packages/:id` (Public package details with embedded menu — *manager info & reviews pending Users/Reviews modules*)
- [x] `GET /api/v1/packages/manage/my` (Manager own packages list — *auth/RBAC & `req.user.id` pending security pass*)
- [x] `GET /api/v1/packages/manage/all` (Admin all packages moderation list — *auth/RBAC pending security pass*)
- [x] `POST /api/v1/packages` (Active Manager create package with embedded `menuItems` — *auth/RBAC & `isActive` guard pending security pass*)
- [x] `PATCH /api/v1/packages/:id` (Owner Manager / Admin update; `isFeatured` Admin-only — *auth/RBAC, ownership & admin-only `isFeatured` guard pending security pass*)
- [x] `DELETE /api/v1/packages/:id` (Hard delete if no bookings; soft-archive `isArchived: true` otherwise — *`Booking.exists` check done; auth/RBAC pending security pass*)

## Milestone 3: Booking Workflow & Server-Side Calculations
- [x] Create `Booking` Mongoose model with `packageSnapshot`
- [x] `POST /api/v1/bookings` (Customer create booking with Zod validation & server-side `totalAmount` — *also allows active managers to book other managers' packages; auth/RBAC & `req.user.id` pending security pass*)
- [x] `GET /api/v1/bookings/my` (Customer own bookings — *auth/RBAC & `req.user.id` pending security pass*)
- [x] `GET /api/v1/bookings/manager` (Manager assigned bookings — *auth/RBAC & `req.user.id` pending security pass*)
- [x] `GET /api/v1/bookings` (Admin monitor/filter all bookings — *auth/RBAC pending security pass*)
- [x] `GET /api/v1/bookings/:id` (Owner Customer / assigned Manager / Admin details — *auth/RBAC & ownership check pending security pass*)
- [x] `PATCH /api/v1/bookings/:id/cancel` (Customer cancel `Pending` booking only — *atomic check done; auth/RBAC & ownership check pending security pass*)
- [x] `PATCH /api/v1/bookings/:id/decision` (Manager accept `Confirmed` or reject `Rejected` — *inactive guard done; auth/RBAC & ownership check pending security pass*)
- [x] `PATCH /api/v1/bookings/:id/status` (Manager forward transitions: `Confirmed -> Preparation -> In Progress -> Completed` — *inactive guard done; auth/RBAC & ownership check pending security pass*)
- [x] `PATCH /api/v1/bookings/:id/moderate` (Admin flag or cancel reported/fraudulent booking — *auth/RBAC pending security pass*)

## Milestone 4: Payments, Reviews & Analytics (Aggregations)
### Payments (`/api/v1/payments` — Stripe, Pay After Service Completion)
- [x] Create `Payment` Mongoose model *(gateway locked to Stripe)*
- [x] `POST /api/v1/payments/initiate` (Create Stripe Checkout Session; block if `bookingStatus !== "Completed"` or already `Paid` — *auth/RBAC & ownership check pending security pass*)
- [x] `POST /api/v1/payments/verify` (Server-side Stripe verification, atomic `Paid` update, block duplicates — *auth/RBAC & session/transactionId match pending security pass*)
- [x] `GET /api/v1/payments/my` (Customer payment history — *auth/RBAC & `req.user.id` pending security pass*)
- [x] `GET /api/v1/payments/manager` (Manager received/pending overview — *auth/RBAC & `req.user.id` pending security pass*)
- [x] `GET /api/v1/payments` (Admin all transactions — *auth/RBAC pending security pass*)
- [x] `GET /api/v1/payments/:id` (Payer / recipient / Admin single transaction details — *auth/RBAC & ownership check pending security pass*)

### Reviews & Testimonials (`/api/v1/reviews`)
- [x] Create `Review` Mongoose model
- [x] `POST /api/v1/reviews` (Customer submit 1–5 rating after `Completed` event; 1 review per booking — *auth/RBAC & `req.user.id` pending security pass*)
- [x] `GET /api/v1/reviews/package/:packageId` (Public package reviews & ratings)
- [x] `GET /api/v1/reviews/testimonials` (Public home page testimonials)

### Analytics Aggregations (`/api/v1/analytics`)
- [x] `GET /api/v1/analytics/customer` (Customer dashboard stats via MongoDB Aggregation — *auth/RBAC & `req.user.id` pending security pass*)
- [x] `GET /api/v1/analytics/manager` (Revenue, monthly chart, status distribution, popular packages, awaiting payment — *auth/RBAC & `req.user.id` pending security pass*)
- [x] `GET /api/v1/analytics/admin` (Platform-wide totals, revenue & booking analytics — *auth/RBAC pending security pass*)

## Milestone 5: AI Catering Assistant (Final Phase)
- [x] Build `POST /api/v1/ai/chat` using `@google/genai` grounded strictly in active MongoDB packages *(logged-in user booking/payment lookup pending `verifyAuth` Security Pass)*
- [x] Build floating CaterPro Assistant UI widget with loading states and error handling *(mounted in `app/dashboard/layout.tsx` for all dashboard roles only)*

## Milestone 6: Frontend Pages, Dashboards & Polish
### Shared Layout & Auth Pages
- [x] Responsive Navbar (logo, links, auth/profile dropdown, Dashboard link, Logout, mobile `Sheet` menu)
- [x] Footer (quick links, contact, social links with new **X** logo, copyright, Newsletter subscription UI)
- [x] Login page (`/login`) and Register page (`/register`)
- [x] Shared Dashboard layout shell (`DashboardShell.tsx`) with role-based sidebar (`DashboardSidebarNav.tsx`) and `/dashboard/{customer,manager,admin}` placeholder routes
- [x] Not Found (`404`) and Unauthorized pages

### Public Pages
- [ ] Home Page (with Framer Motion): Hero with CTAs, Featured Packages, How CaterPro Works, Popular Categories, Why Choose CaterPro?, Testimonials, Catering Partner CTA *(Hero & Testimonials sections done; remaining sections pending)*
- [x] All Packages page (`/packages`) with search, filter, sort, pagination, and equal-height card grid
- [x] Package Details page (`/packages/[id]`) with embedded `menuItems` *(booking form & reviews done; manager info pending)*
- [ ] About page and Contact page

### Customer Dashboard (`/dashboard/customer`)
- [x] Dashboard overview (`/dashboard/customer`) *(KPI cards, awaiting payment banner, upcoming & recent bookings via `/api/v1/analytics/customer`)*
- [x] My bookings list (`/dashboard/customer/bookings`) *(list, search, filter, pagination & cancel Pending done; auth/RBAC pending security pass)*
- [x] Booking progress tracker (`/dashboard/customer/progress`) *(dedicated 5-step progress route; `Browse Packages` removed in favor of public `/packages`)*
- [x] Booking details, cancel, payment & review (`/dashboard/customer/bookings/[id]`) *(details, cancel, Stripe payment flow & review submission done)*
- [x] Profile page (`/dashboard/customer/profile`) *(view/edit done; `verifyAuth` pending security pass)*

### Manager Dashboard (`/dashboard/manager`)
- [x] Dashboard overview with charts (`/dashboard/manager`) *(KPI cards, 6M/12M revenue area chart, status bar chart, popular packages & awaiting payment via `/api/v1/analytics/manager`)*
- [x] Packages & embedded menu management (`/dashboard/manager/packages`) *(list, create, edit, availability toggle & soft-archive done; auth/RBAC pending security pass)*
- [x] Booking requests accept/reject (`/dashboard/manager/bookings`) *(pending requests, accept/reject & inactive lock done; auth/RBAC pending security pass)*
- [x] Event progress transitions (`/dashboard/manager/events`) *(Confirmed -> Preparation -> In Progress -> Completed & inactive lock done; auth/RBAC pending security pass)*
- [x] Payments overview (`/dashboard/manager/payments`) *(table, status filter, pagination & read-only detail sheet done; auth/RBAC pending security pass)*
- [x] Business profile page (`/dashboard/manager/profile`) *(personal/business edit & inactive-manager lock done; `verifyAuth` pending security pass)*

### Admin Dashboard (`/dashboard/admin`)
- [x] Dashboard overview with charts (`/dashboard/admin`) *(platform KPIs, 6M/12M revenue & booking trends, status bar chart, top packages, flagged alert & shortcuts via `/api/v1/analytics/admin`)*
- [x] Managers management (`/dashboard/admin/managers`) *(list, search, promote customer to manager & activate/deactivate done; auth/RBAC pending security pass)*
- [x] Customers management (`/dashboard/admin/customers`) *(list, search & activate/deactivate done; auth/RBAC pending security pass)*
- [x] Packages moderation & featured toggle (`/dashboard/admin/packages`) *(list, filters, pagination, featured/availability toggle & soft-archive done; auth/RBAC pending security pass)*
- [x] Categories CRUD (`/dashboard/admin/categories`) *(list, search, filter, create, edit, image upload, toggle & safe delete done; auth/RBAC pending security pass)*
- [x] Bookings monitoring & moderation (`/dashboard/admin/bookings`) *(list, search, filters, flag/note & cancel/reject done; auth/RBAC pending security pass)*
- [x] Transactions monitoring (`/dashboard/admin/transactions`) *(table, status filter, pagination & read-only detail sheet done; auth/RBAC pending security pass)*

### Polish & Final Submission Check
- [ ] Add responsive sidebar/header, loading skeletons, empty states, confirmation dialogs (`AlertDialog`), and toasts across all dashboards
- [ ] Verify private route refresh, production CORS, `README.md`, 20+ commits in `caterpro-client`, and 12+ commits in `caterpro-server`
