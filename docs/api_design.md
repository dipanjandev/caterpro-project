# CaterPro - API Design & Endpoint Contracts

## 1. Base URLs, Versioning & Auth
- **Express REST API Base Prefix:** `/api/v1` (Local: `http://localhost:5000/api/v1`)
- **BetterAuth Frontend Auth Prefix:** `/api/auth/...` (Local: `http://localhost:3000/api/auth/...`)
- **Authentication Header (Protected Routes):** `Authorization: Bearer <jwt_token>`
- **Enforcement Rule:** All protected endpoints pass `verifyAuth` (JWT verified via BetterAuth JWKS + `isActive` DB check) and `requireRole(allowedRoles)` middleware on Express, followed by strict resource ownership checks in `*.service.ts`.

---

## 2. Standard JSON Envelopes & HTTP Status Codes

### Response Formats
- **Success Envelope:**
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {},
  "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```
*(Note: `meta` is included only on paginated list endpoints.)*

- **Error Envelope:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errorDetails": [{ "path": "guestCount", "message": "Guest count must meet package minimum" }]
}
```

### HTTP Status Codes
| Status Code | Meaning | When to Use in CaterPro |
| :--- | :--- | :--- |
| `200 OK` | Success | `GET` queries, `PATCH` updates, `DELETE`/soft-archive, payment verification, AI chat response |
| `201 Created` | Resource Created | `POST` creating a new Category, Package, Booking, Review, or Manager account |
| `400 Bad Request` | Validation / Business Rule Error | Zod validation failures, invalid MongoDB `ObjectId`, booking `guestCount < minGuestCount`, invalid status transition (e.g., cancelling non-`Pending` booking, initiating payment when `bookingStatus !== "Completed"`) |
| `401 Unauthorized` | Unauthenticated | Missing `Authorization: Bearer <token>`, expired/invalid BetterAuth JWT |
| `403 Forbidden` | Unauthorized / Blocked | Wrong role (`requireRole` mismatch), accessing/modifying another user's resource, self-assigning role, or deactivated account (`isActive: false`) |
| `404 Not Found` | Resource Missing | Requested user, category, package, booking, payment, or unknown API route does not exist |
| `409 Conflict` | Duplicate / State Conflict | Duplicate category name/email, duplicate review for the same booking, duplicate payment attempt when already `Paid` |
| `500 Internal Server Error` | Unexpected Server Failure | Unhandled runtime/database errors (stack trace hidden in production) |
| `502 Bad Gateway` | External Service Failure | Payment gateway (Stripe), Cloudinary/ImgBB, or Gemini API upstream error |

---

## 3. Endpoint Contracts & RBAC Permission Matrix

### A. System & Media Upload
| Method & Endpoint | Allowed Roles | Ownership / Guard Rules | Purpose |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/health` | Public | None | Server health & uptime check |
| `POST /api/v1/upload` | `customer`, `manager`, `admin` | Authenticated users only | Upload image via Cloudinary/ImgBB & return URL |

**Request / Response Notes:**
- `POST /api/v1/upload`: Accepts `multipart/form-data` (`file`) -> returns `{ url: string }`.

---

### B. Users & Profile Management (`/api/v1/users`)
| Method & Endpoint | Allowed Roles | Ownership / Guard Rules | Purpose |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/users/me` | `customer`, `manager`, `admin` | Own user (`req.user.id`) | Fetch logged-in user's profile |
| `PATCH /api/v1/users/me` | `customer`, `manager`, `admin` | Own user only (`role` & `isActive` blocked) | Update personal info (and `business*` fields for managers) |
| `GET /api/v1/users` | `admin` | Admin only | List/search customers & managers |
| `POST /api/v1/users/managers` | `admin` | Admin only | Authorize / create a Catering Manager account |
| `PATCH /api/v1/users/:id/role` | `admin` | Admin only | Promote/change user role (`customer` / `manager` / `admin`) |
| `PATCH /api/v1/users/:id/status` | `admin` | Admin only | Activate or deactivate user/manager (`isActive`) |

**Request Payloads:**
- `PATCH /api/v1/users/me`: `{ name?, image?, phone?, address?, businessName?, businessDescription?, businessImage? }` *(Strictly strips/rejects `role` and `isActive`)*
- `GET /api/v1/users`: Query `?role=customer|manager|admin&search=&isActive=true|false&page=1&limit=10`
- `POST /api/v1/users/managers`: `{ name, email, phone?, businessName, businessDescription?, businessImage? }`
- `PATCH /api/v1/users/:id/role`: `{ role: "customer" | "manager" | "admin" }`
- `PATCH /api/v1/users/:id/status`: `{ isActive: boolean }`

---

### C. Categories (`/api/v1/categories`)
| Method & Endpoint | Allowed Roles | Ownership / Guard Rules | Purpose |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/categories` | Public | Active only for public; all for `admin` | List catering categories |
| `POST /api/v1/categories` | `admin` | Admin only | Create catering category (`201`) |
| `PATCH /api/v1/categories/:id` | `admin` | Admin only | Update category or toggle `isActive` |
| `DELETE /api/v1/categories/:id` | `admin` | Admin only | Delete/deactivate category |

**Request Payloads:**
- `POST /api/v1/categories`: `{ name, description?, image?, icon?, isActive? }`
- `PATCH /api/v1/categories/:id`: `{ name?, description?, image?, icon?, isActive? }`

---

### D. Catering Packages & Embedded Menus (`/api/v1/packages`)
| Method & Endpoint | Allowed Roles | Ownership / Guard Rules | Purpose |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/packages` | Public | Excludes `isArchived`, `isAvailable: false`, & inactive managers | Search, filter, sort & paginate public packages |
| `GET /api/v1/packages/:id` | Public | Returns active details (or owner/admin view) | Package details + embedded `menuItems` + manager info + reviews |
| `GET /api/v1/packages/manage/my` | `manager` | `package.managerId === req.user.id` | List logged-in manager's own packages |
| `GET /api/v1/packages/manage/all` | `admin` | Admin only | View/filter all packages across platform for moderation |
| `POST /api/v1/packages` | `manager` | Active manager only (`isActive: true`) | Create package with embedded `menuItems` (`201`) |
| `PATCH /api/v1/packages/:id` | `manager`, `admin` | Manager must own package; `isFeatured` toggle is `admin`-only | Update package details, visibility, or embedded `menuItems` |
| `DELETE /api/v1/packages/:id` | `manager`, `admin` | Manager must own package | Hard delete if no bookings exist; otherwise soft-archive (`isArchived: true`) |

**Query & Request Payloads:**
- `GET /api/v1/packages`: Query `?search=&category=<categoryId>&minPrice=&maxPrice=&featured=true&sort=price_asc|price_desc&page=1&limit=10`
- `POST /api/v1/packages`:
```json
{
  "categoryId": "65f...",
  "name": "Royal Wedding Feast",
  "description": "Complete multi-course traditional catering.",
  "image": "https://...",
  "pricePerPerson": 1200,
  "minGuestCount": 50,
  "isAvailable": true,
  "additionalInfo": "Includes buffet setup & uniformed servers",
  "menuItems": [
    { "name": "Kacchi Biryani", "description": "Basmati rice & mutton", "foodCategory": "Main Course", "image": "https://..." }
  ]
}
```
- `PATCH /api/v1/packages/:id`: Partial fields from above (`menuItems` updates happen directly inside the package). Only `admin` may update `isFeatured`.

---

### E. Bookings & Event Progress (`/api/v1/bookings`)
| Method & Endpoint | Allowed Roles | Ownership / Guard Rules | Purpose |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/bookings` | `customer` | Creates for `req.user.id`; package & manager must be active | Create booking (`201`) with server-calculated `totalAmount` & `packageSnapshot` |
| `GET /api/v1/bookings/my` | `customer` | `booking.customerId === req.user.id` | List logged-in customer's bookings |
| `GET /api/v1/bookings/manager` | `manager` | `booking.managerId === req.user.id` | List booking requests & confirmed events for manager |
| `GET /api/v1/bookings` | `admin` | Admin only | Monitor & filter all platform bookings |
| `GET /api/v1/bookings/:id` | `customer`, `manager`, `admin` | Must be booking's customer, assigned manager, or `admin` | View full booking & snapshot details |
| `PATCH /api/v1/bookings/:id/cancel` | `customer` | Owner customer & `bookingStatus === "Pending"` only | Cancel a pending booking request |
| `PATCH /api/v1/bookings/:id/decision` | `manager` | Assigned manager & `bookingStatus === "Pending"` only | Accept (`Confirmed`) or reject (`Rejected`) booking |
| `PATCH /api/v1/bookings/:id/status` | `manager` | Assigned manager; valid forward transition only; cannot change `paymentStatus` | Advance event (`Confirmed -> Preparation -> In Progress -> Completed`) |
| `PATCH /api/v1/bookings/:id/moderate` | `admin` | Admin only | Flag reported/fraudulent booking (`isFlagged`, `flagReason`, `adminNote`) or cancel |

**Request Payloads:**
- `POST /api/v1/bookings`:
```json
{
  "packageId": "65f...",
  "eventType": "Wedding",
  "eventDate": "2026-12-30T18:00:00.000Z",
  "location": "Gulshan Convention Hall, Dhaka",
  "guestCount": 120,
  "specialInstructions": "Less oil in main dishes"
}
```
*(Backend strictly ignores any client-sent price/total and computes `totalAmount = package.pricePerPerson * guestCount`.)*
- `PATCH /api/v1/bookings/:id/decision`: `{ decision: "Confirmed" | "Rejected" }`
- `PATCH /api/v1/bookings/:id/status`: `{ bookingStatus: "Preparation" | "In Progress" | "Completed" }`
- `PATCH /api/v1/bookings/:id/moderate`: `{ isFlagged?: boolean, flagReason?: string, adminNote?: string, bookingStatus?: "Cancelled" | "Rejected" }`

---

### F. Payments — Stripe, Pay After Service Completion (`/api/v1/payments`)
| Method & Endpoint | Allowed Roles | Ownership / Guard Rules | Purpose |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/payments/initiate` | `customer` | Owner customer; `bookingStatus === "Completed"` & `paymentStatus !== "Paid"` | Create Stripe Checkout Session for full single-transaction payment |
| `POST /api/v1/payments/verify` | Gateway / `customer` | Verified strictly via server-side Stripe session check | Confirm payment, prevent duplicates (`409`), set `Paid` |
| `GET /api/v1/payments/my` | `customer` | `payment.customerId === req.user.id` | Customer payment & transaction history |
| `GET /api/v1/payments/manager` | `manager` | `payment.managerId === req.user.id` | Manager received/pending payments overview |
| `GET /api/v1/payments` | `admin` | Admin only | Monitor all platform transactions |
| `GET /api/v1/payments/:id` | `customer`, `manager`, `admin` | Must be payer customer, recipient manager, or `admin` | Single transaction details |

**Request Payloads:**
- `POST /api/v1/payments/initiate`: `{ bookingId }` -> returns `{ paymentUrl, sessionId, transactionId }` (amount read strictly from `booking.totalAmount` on server).
- `POST /api/v1/payments/verify`: `{ sessionId, transactionId }` -> retrieves & verifies payment status directly from Stripe API, then atomically updates payment & booking to `Paid`.

---

### G. Reviews & Testimonials (`/api/v1/reviews`)
| Method & Endpoint | Allowed Roles | Ownership / Guard Rules | Purpose |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/reviews/testimonials` | Public | None | Dynamic customer testimonials for Home Page |
| `GET /api/v1/reviews/package/:packageId` | Public | None | Reviews & ratings for a package |
| `POST /api/v1/reviews` | `customer` | Booking owner; `bookingStatus === "Completed"`; 1 review per booking (`409` on duplicate) | Submit rating (1–5) & comment (`201`) |

**Request Payload:**
- `POST /api/v1/reviews`: `{ bookingId, rating: 1..5, comment }`

---

### H. Analytics (Aggregations) & AI Assistant (`/api/v1/analytics`, `/api/v1/ai`)
| Method & Endpoint | Allowed Roles | Ownership / Guard Rules | Purpose |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/analytics/customer` | `customer` | Scoped to `req.user.id` | Customer summary metrics via MongoDB Aggregation |
| `GET /api/v1/analytics/manager` | `manager` | Scoped to `req.user.id` | Revenue, monthly chart, status distribution, popular packages, awaiting payment |
| `GET /api/v1/analytics/admin` | `admin` | Admin only | Platform-wide totals, revenue & booking analytics |
| `POST /api/v1/ai/chat` | Public / Authenticated | Queries only active, non-archived DB packages | CaterPro Assistant (`@google/genai`) grounded recommendations |

**Request / Response Notes:**
- `POST /api/v1/ai/chat`: `{ message: string, history?: Array<{ role: "user" | "model", text: string }> }` -> returns `{ reply: string, recommendedPackages?: PackageSummary[] }` strictly grounded in live MongoDB package records.
