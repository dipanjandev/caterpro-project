# CaterPro Server (`caterpro-server`)

Express + TypeScript + MongoDB (Mongoose) backend API for the **CaterPro — Catering Service Management Platform**.

## Tech Stack
- Express v5, TypeScript (ESM, `NodeNext`)
- MongoDB & Mongoose v9 (`caterpro-db`)
- BetterAuth (`@better-auth/mongo-adapter` + JWT/JWKS plugin, Google OAuth optional)
- `jose` (JWKS JWT verification), Zod v4 validation
- Stripe (full pay-after-completion Checkout verification)
- `@google/genai` (database-grounded AI assistant) & Multer (image upload to ImgBB)

## Environment Variables
Copy `.env.example` to `.env` and fill in your own real credentials:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

MONGODB_URI=your_mongodb_connection_string_here
BETTER_AUTH_SECRET=your_32_plus_char_random_secret_here
BETTER_AUTH_URL=http://localhost:5000

# Optional Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here

# Media, Payment & AI
IMGBB_API_KEY=your_imgbb_api_key_here
STRIPE_SECRET_KEY=your_stripe_secret_key_here
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini_ai_model
```

> Never commit `.env` to Git or expose backend secrets to the frontend.

## Available Scripts

```bash
npm install        # Install dependencies
npm run dev        # Start watch server on http://localhost:5000
npm run typecheck  # Run TypeScript check
npm run build      # Compile to dist/
npm run start      # Run compiled production build (dist/server.js)
```

## Main Route Groups
- `/api/auth/*` — BetterAuth endpoints (mounted before `express.json()`)
- `/api/v1/availability` — Server health check
- `/api/v1/upload` — Image upload (`POST`, max 2 MB, JPG/PNG/WebP)
- `/api/v1/users` — Profile & admin user/role/status management
- `/api/v1/categories` — Public active list & admin CRUD
- `/api/v1/packages` — Public filtering/details & manager/admin CRUD (embedded menus)
- `/api/v1/bookings` — Booking creation, server-side pricing, lifecycle transitions & admin moderation
- `/api/v1/payments` — Stripe session initiate, server-side verify & transaction views
- `/api/v1/reviews` — Verified post-completion reviews & public testimonials
- `/api/v1/analytics` — Customer, manager & admin MongoDB aggregation analytics
- `/api/v1/ai/chat` — Authenticated AI assistant (active catalog + scoped own booking/payment status)
