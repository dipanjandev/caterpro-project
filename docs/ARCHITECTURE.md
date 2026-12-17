# CaterPro - System Architecture & Database Design

## 1. Stakeholder Roles (RBAC)
- **Customer (`customer`):** Default role on signup. Can browse packages, request bookings, cancel `Pending` bookings, pay once `Completed`, leave reviews, and use CaterPro Assistant.
- **Catering Manager (`manager`):** Approved/assigned by Admin. Can CRUD their own packages (with embedded menu items), accept/reject `Pending` bookings, update event workflow (`Confirmed` -> `Preparation` -> `In Progress` -> `Completed`), and view their revenue.
- **Admin (`admin`):** Full platform control. Manages users/roles, activates/deactivates managers, CRUDs catering categories, moderates packages, and monitors all bookings, transactions, and platform-wide analytics.

## 2. Database Collections (MongoDB)
1. **users** (Managed with BetterAuth): `name`, `email`, `image`, `role` (`customer` | `manager` | `admin`), `phone`, `address`, `isActive`, and optional manager business info (`businessName`, `businessDescription`, `businessImage`).
2. **categories**: `name`, `description`, `image` / `icon`, `isActive`.
3. **packages**: `managerId` (ref: users), `categoryId` (ref: categories), `name`, `description`, `image`, `pricePerPerson` (Number), `minGuestCount` (Number), `isAvailable` (Boolean), `isArchived` (Boolean, for safe deletes when bookings exist), `menuItems` (Embedded Array: `{ _id, name, description, foodCategory, image? }`), `additionalInfo`.
4. **bookings**: `customerId` (ref: users), `managerId` (ref: users), `packageId` (ref: packages), `packageSnapshot` (name, pricePerPerson at booking time, embedded menuItems snapshot so history never breaks), `eventType`, `eventDate`, `location`, `guestCount`, `specialInstructions`, `totalAmount` (server-calculated), `bookingStatus` (`Pending` | `Confirmed` | `Preparation` | `In Progress` | `Completed` | `Rejected` | `Cancelled`), `paymentStatus` (`Unpaid` | `Pending` | `Paid` | `Failed` | `Refunded`).
5. **payments**: `bookingId` (ref: bookings), `customerId`, `managerId`, `transactionId` (unique), `amount` (Number), `method`, `status` (`Pending` | `Paid` | `Failed` | `Refunded`), `gatewayResponse`, `paidAt`.
6. **reviews**: `bookingId`, `packageId`, `customerId`, `rating`, `comment`, `createdAt`.

## 3. Key Technical Flows
- **Public Package Querying (Backend):** `GET /api/packages` must support backend query parameters for `search` (name), `category`, `minPrice`, `maxPrice`, `sort` (`price_asc` | `price_desc`), `page`, and `limit`.
- **Dashboard Analytics (Aggregation):** Use MongoDB Aggregation Pipelines on the backend for manager total bookings, monthly revenue, booking status distribution, most popular packages, platform-wide admin stats, and completed bookings awaiting payment.
- **AI Assistant:** `POST /api/ai/chat` fetches active packages from MongoDB, passes relevant context + user prompt to `@google/genai`, and returns grounded recommendations.
