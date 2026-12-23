# CaterPro Client (`caterpro-client`)

Next.js (App Router) frontend for the **CaterPro — Catering Service Management Platform**.

## Tech Stack
- Next.js `16.5.1` (App Router, Turbopack)
- React `19.3.1` & TypeScript (strict)
- Tailwind CSS v4, `shadcn/ui` (Light Mode only), `lucide-react`, `sonner`
- Framer Motion (`motion/react`) & Recharts
- BetterAuth client (`jwtClient` plugin)

## Environment Variables
Copy `.env.example` to `.env`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

> Only public values belong in `NEXT_PUBLIC_*` variables. Never put API secrets here.

## Available Scripts

```bash
npm install        # Install dependencies
npm run dev        # Start dev server on http://localhost:3000
npm run typecheck  # Run TypeScript check
npm run lint       # Run ESLint
npm run build      # Build production bundle
npm run start      # Start production server
```

## Key Structure
- `app/(main)/` — Public pages (`/`, `/packages`, `/packages/[id]`, `/about`, `/contact`)
- `app/dashboard/` — Role-guarded dashboards (`customer`, `manager`, `admin`) with `DashboardAuthGuard` and dashboard-only `CaterProAssistant`
- `app/login`, `app/register`, `app/unauthorized` — Auth & access-denied pages
- `components/` — PascalCase custom components (`components/ui/` contains lowercase `shadcn/ui` primitives)
- `lib/auth-client.ts` & `lib/api-auth.ts` — BetterAuth client and `authFetch` JWT Bearer helper
- `types/` — Shared domain and API TypeScript interfaces
