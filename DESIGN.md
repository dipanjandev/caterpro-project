# CaterPro - UI/UX & Design System Rules

## 1. Visual Identity & Color Palette (60-30-10 Rule)
- **Theme Tone:** Royal, warm, clean, and appetizing — tailored for wedding, corporate, and premium event catering. Avoid generic templates and excessive gradients.
- **Mode:** **Light Mode Only** (do not implement dark mode toggles or dark themes).
- **60% Neutral Surface Colors:**
  - Page Background: Soft Ivory / Warm Off-White (`#FAF8F5`)
  - Card / Panel / Table Background: Pure White (`#FFFFFF`)
  - Borders & Dividers: Light Stone (`#E7E5E4`)
- **30% Typography & Contrast Colors:**
  - Headings / Primary Text: Deep Charcoal (`#1C1917`)
  - Body / Muted Text: Warm Gray (`#57534E`)
- **10% Brand Colors:**
  - Primary Brand Color: Deep Maroon / Burgundy (`#881337`, hover `#6B0F2B`) — strictly for primary CTAs, brand logo accents, and active navigation states.
  - Secondary Accent: Soft Gold / Champagne (`#B45309`, hover `#92400E`) — for star ratings, price highlights, and premium badges.

## 2. Semantic Status Badges (Consistent Across All Dashboards)
To avoid confusion between our Deep Maroon brand color and error/rejection states, always use these distinct soft badge styles:
- `Pending` / `Preparation`: Amber (`bg-amber-100 text-amber-800`)
- `Confirmed` / `In Progress`: Blue (`bg-blue-100 text-blue-800`)
- `Completed` / `Paid`: Emerald (`bg-emerald-100 text-emerald-800`)
- `Rejected` / `Cancelled` / `Failed`: Bright Rose/Red (`bg-rose-100 text-rose-700`)

## 3. UI Component Library (Strict Rule)
- **Strictly use `shadcn/ui` everywhere** across the entire application and all dashboards (`Button`, `Card`, `Badge`, `Dialog`, `AlertDialog`, `Input`, `Textarea`, `Select`, `Table`, `Skeleton`, `DropdownMenu`, `Sheet`, `Tabs`, `Separator`, etc.).
- Do NOT install or mix other UI libraries (no DaisyUI, HeroUI, or MUI).
- Avoid writing raw custom HTML modals, dropdowns, or unstyled tables from scratch—always use the corresponding `shadcn/ui` component.
- Use `lucide-react` for UI icons (and use the new **X** logo icon in the Footer, never the old Twitter bird).
- **Charts & Analytics:** Use the `shadcn/ui` **Chart** component (`components/ui/chart.tsx`, powered internally by Recharts) for all dashboard analytics charts. Style charts using our Deep Maroon (`#881337`), Soft Gold (`#B45309`), and neutral palette. Do not install separate chart libraries like Chart.js or ApexCharts.

## 4. Typography & Spacing
- **Headings:** `Playfair Display` (serif, via `next/font/google`) for a refined, premium wedding & catering feel.
- **Body Text, Numbers & Tables:** `Inter` (sans-serif, via `next/font/google`) for clean readability.
- **Border Radius:** `rounded-xl` for cards/panels, `rounded-lg` for buttons/inputs.
- **Elevation & Padding:** Consistent card padding (`p-5` or `p-6`), subtle resting shadow (`shadow-sm`), soft hover elevation (`shadow-md`).

## 5. Layout, Responsiveness & UX States
- **Equal-Height Cards:** All package and menu cards inside grid layouts must maintain equal dimensions using `h-full flex flex-col`, fixed aspect-ratio images (`aspect-[16/10] object-cover`), and `mt-auto` on bottom action buttons.
- **Dashboard Cleanliness:** Keep dashboards bright, clean, and uncluttered (white/ivory surfaces with minimal maroon accents) so charts and tables are effortless to read.
- **Mobile-First & Responsive Tables:** Every page must work smoothly on mobile, tablet, and desktop. Wrap all dashboard tables in horizontally scrollable containers (`overflow-x-auto`).
- **Required UX States:** Every data-fetching view must implement proper **Loading Skeletons** (`shadcn/ui` Skeleton), clean **Empty States**, **Toast Notifications** for mutations (success/error), and **Confirmation Dialogs** (`AlertDialog`) before destructive actions (deleting packages, cancelling bookings).
- **Navbar & Footer:** Responsive mobile menu (using `Sheet`) on Navbar; Footer must include the Newsletter subscription UI and the new **X** logo.

## 6. Animations (Framer Motion)
- Use Framer Motion subtly and purposefully (smooth fade-in on scroll, gentle lift on card hover). Avoid heavy, distracting, or cluttered animations.

## 7. Homepage Hero Style Reference (90vh Split Collage, CaterPro Palette)
Strictly uses CaterPro's fixed colors (`#FAF8F5`, `#FFFFFF`, `#E7E5E4`, `#1C1917`, `#57534E`, `#881337`, `#6B0F2B`, `#B45309`).
- **90vh Split Layout:** Full-width Deep Maroon gradient band (`min-h-[90svh] lg:h-[90vh]`) with left-aligned copy/CTAs and a right-side 2×2 rounded catering photo collage (`rounded-2xl`, local `public/images/hero-*.jpg` via `next/image`).
- **Interactive Photo Collage (`motion/react`):** Idle cards float gently up and down on staggered rhythms. Hovering one photo scales it up in full vibrant color with a warm gold border ring and bottom label, while the other three photos scale slightly down with soft grayscale and Deep Maroon color-blending (`mix-blend-multiply`).
- **Auth-Consistent Rotating Rings:** Two decorative champagne-gold circle rings with dashed inner arcs and orbiting gold beads continuously rotate in opposite directions (top-right clockwise, bottom-left counter-clockwise), matching the Login/Register side panels.
- **Line-Grid & Mouse-Follow Vibe:** Subtle fine grid background with a GPU-accelerated radial champagne glow and masked bright grid layer following the pointer (`useMotionValue` + `useSpring` + `useMotionTemplate`).
- **Animation Library:** Use `motion` (`from "motion/react"`), not legacy `framer-motion`, wrapped in `<MotionConfig reducedMotion="user">` with CSS `prefers-reduced-motion` fallbacks.

