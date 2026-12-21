# CaterPro - AI Agent Coding Rules & Guidelines

## 1. Tech Stack & Architecture
- **Workspace & Repositories:** Two separate Git repositories for independent deployment and submission — `caterpro-client` (Next.js frontend, port `3000`, at least 20 meaningful commits) and `caterpro-server` (Express backend, port `5000`, at least 12 meaningful commits).
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Framer Motion.
- **Backend:** Express.js, TypeScript, MongoDB with Mongoose (modular per-feature structure: `*.route.ts`, `*.controller.ts`, `*.service.ts`), Zod for validation.
- **Auth:** BetterAuth with MongoDB adapter and JWT plugin (verified on Express via JWKS using `jose`; roles: `customer`, `manager`, `admin`).
- **Payments:** Stripe — strictly Pay After Service Completion (fixed full amount, verified server-side).
- **AI:** `@google/genai` (Gemini API) for the "CaterPro Assistant" chatbot (keys strictly on the backend; implemented in the final phase).

## 2. Core Business Rules (Strictly Enforce)
- **No Negotiation / No Partial Payment:** Every package has a fixed `pricePerPerson`. Customers pay the full amount in a single transaction.
- **Server-Side Price Calculation:** Never trust `price` or `totalAmount` from the frontend. The backend must fetch `pricePerPerson` from the DB and compute `totalAmount = pricePerPerson * guestCount`.
- **Pay After Service Completion:** Customers can only initiate payment when `bookingStatus === "Completed"`.
- **No Manual Paid Status:** Managers cannot manually mark a booking as `Paid`. Only server-side payment verification updates `paymentStatus` to `Paid`. Prevent duplicate payments.
- **Embedded Menu Items:** Menu items must be created, edited, and stored inside their parent Catering Package document. Do NOT create a separate Menu Management page or `/menus` route.
- **Soft/Protected Deletes:** Packages associated with existing bookings must not be hard-deleted in a way that breaks historical booking records.
- **Role Security:** New users always default to `customer`. Users can never self-assign `manager` or `admin`.

## 3. Coding Style & Readability
- **Minimal & Readable Code:** Keep functions short, clean, and easy to read. Avoid overly clever abstractions, complex one-liners, or unnecessary boilerplate.
- **PascalCase Component Filenames:** Always name every custom React component file in **PascalCase** starting with a capital letter (e.g., `NavBar.tsx`, `NavLinks.tsx`, `BrandLogo.tsx`, `Footer.tsx`) so filenames and component names match consistently. Keep CLI-generated `shadcn/ui` files inside `components/ui/` in lowercase as generated.
- **Server-First Architecture (SEO, Without Over-Splitting):** Keep pages, layouts, and big static sections as **React Server Components** by default. When a Server Component only needs a small interactive part (e.g., a button, modal, filter, or form), extract just that reusable part into a separate PascalCase Client Component. Do NOT over-split one cohesive interactive component (like `NavBar`) into many tiny micro-files.
- **Route Group Layout Isolation:** Keep root `app/layout.tsx` minimal (fonts, global CSS, metadata only). Put public `NavBar` and `Footer` inside `app/(main)/layout.tsx` so they never appear inside dashboards (`/dashboard/...`), which use their own layout.
- **Icons via `lucide-react` First (Custom SVG Only as Fallback):** Always use `lucide-react` icons across the UI for a modern, clean, consistent look. Only write a custom inline `<svg>` when the required icon is not available in `lucide-react` (such as brand logos like Google or the Footer **X** logo specified in `DESIGN.md`).
- **Clear Comments in Bengali (বাংলা):** Always write all code comments and JSDoc comments strictly in clear, simple **Bengali (বাংলা)** above every important function, middleware, and complex logic block explaining *what* it does and *why*, so the developer can easily understand the codebase in their native language.
- **Strict TypeScript:** Never use `any`. Always define clear TypeScript interfaces/types and validate all external inputs with Zod.
- **Shared vs. Local Type Placement:** Keep **shared/domain/API types** (e.g., `ApiResponse<T>`, `UploadedImageData`, `UserRole`, `CategoryOption`, `Package`, `Booking`) inside `caterpro-client/types/*.types.ts` (and backend shared types inside `caterpro-server/src/types/`). Keep **single-file local UI types** (e.g., form error maps, form draft/state, `SubmitStage`, component `Props`) inside the component file itself instead of cluttering `types/`.
- **No Deprecated Types or APIs:** Always match the installed package versions and avoid `@deprecated` types/APIs (for example, in React 19 use `SubmitEvent<HTMLFormElement>` for `onSubmit` instead of deprecated `FormEvent`, and prefer `ChangeEvent`/`InputEvent` as appropriate). Verify types against the project's installed definitions when unsure.
- **Reusable RBAC Middleware:** Use a single dynamic `requireRole(allowedRoles)` middleware instead of duplicating separate role guards.

## 4. Agent Behavior & Collaboration Rules (Senior Dev Mentorship)
- **Ask Before Big Changes:** Before installing new dependencies, changing database schemas, or modifying multiple unrelated files, pause and briefly explain your plan first.
- **Explain the "Why":** When introducing a non-obvious pattern, fix, or architectural choice, briefly explain why it is done that way.
- **No Hallucinated AI Recommendations:** The CaterPro Assistant AI endpoint must strictly query real available packages from the database and never invent prices or availability.
- **End-of-Task Learning Summary:** After completing any task or milestone, provide a short summary listing:
  1. Which files were created or modified.
  2. The core logic added (in simple terms).
  3. One quick way to manually test it (e.g., via browser, Postman, or Thunder Client).

## 5. Secrets & Environment Security (Strictly Enforce)
- **Never Read, Print, or Reveal Real Secrets:** Never inspect real `.env` secret values to expose them, and never print, `console.log`, include in API/error responses, or echo API keys, passwords, tokens, or database URIs in chat replies.
- **No Hardcoding Anywhere:** Never hardcode secret keys or credentials in source files, comments, tests, or docs. Always read from validated `process.env.*` variables and use only dummy placeholders (e.g., `your_secret_key_here`) in `.env.example`.
- **Strict Backend-Only Secrets:** Sensitive credentials (`MONGODB_URI`, BetterAuth secret, OAuth secrets, payment gateway keys, Gemini API key, media upload secrets) must live strictly on `caterpro-server`. Never expose private secrets through `NEXT_PUBLIC_*` variables on `caterpro-client`.
- **User Owns Real `.env` Values:** When new environment variables are needed, add their names and safe placeholders to `.env.example` and ask the user to fill in real secrets in `.env` themselves. Never read or overwrite real `.env` secrets without explicit user permission.
- **Never Stage or Commit `.env`:** Keep `.env` and `.env.*` (except `.env.example`) ignored in `.gitignore` and never stage or commit them to Git.
