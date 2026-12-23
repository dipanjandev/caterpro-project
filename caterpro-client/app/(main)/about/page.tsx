import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChefHat,
  ReceiptText,
  ShieldCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react"

import { RevealOnScroll } from "@/components/home/RevealOnScroll"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

// About পেজের SEO মেটাডেটা
export const metadata: Metadata = {
  title: "About Us | CaterPro",
  description:
    "Learn how CaterPro brings transparent fixed per-person pricing, embedded menus, and pay-after-service catering bookings to weddings, corporate events, and celebrations.",
}

// প্ল্যাটফর্মের মূল ৪টি নীতি (কোনো বানানো পরিসংখ্যান ছাড়া আসল বিজনেস রুলভিত্তিক)
const CORE_PRINCIPLES = [
  {
    title: "Fixed Per-Person Pricing",
    description:
      "Every catering package displays a clear per-person rate. Booking totals are calculated strictly on our server—no haggling or hidden charges.",
    Icon: ReceiptText,
  },
  {
    title: "Pay After Completion",
    description:
      "Customers never risk upfront guesswork. Single full-amount checkout via Stripe unlocks strictly after an event is marked Completed.",
    Icon: ShieldCheck,
  },
  {
    title: "Embedded Full Menus",
    description:
      "Starters, main courses, desserts, and drinks live directly inside each package so hosts know exactly what guests will enjoy.",
    Icon: UtensilsCrossed,
  },
  {
    title: "Verified Active Partners",
    description:
      "Only admin-authorized, active catering managers appear publicly—keeping every listing trustworthy and accountable.",
    Icon: Award,
  },
] as const

// CaterPro-এর ৩টি রোলভিত্তিক বাস্তব সুবিধা
const PLATFORM_ROLES = [
  {
    role: "For Event Hosts",
    title: "Customers",
    description:
      "Browse curated packages, compare embedded menus, track live booking milestones, pay securely after completion, and share verified reviews.",
    Icon: Users,
  },
  {
    role: "For Catering Teams",
    title: "Managers",
    description:
      "Publish fixed-price packages with full menus, respond to booking requests, update event progress stages, and monitor verified earnings.",
    Icon: ChefHat,
  },
  {
    role: "For Platform Trust",
    title: "Administration",
    description:
      "Authorize catering partners, manage active event categories, moderate listings, monitor bookings, and review platform transactions.",
    Icon: ShieldCheck,
  },
] as const

/**
 * পাবলিক About Us পেজ (`/about`, Server Component)।
 * CaterPro-এর লক্ষ্য, স্বচ্ছ মূল্যের নীতিমালা এবং রোলভিত্তিক কাজের ধরন তুলে ধরে।
 */
export default function AboutPage() {
  return (
    <>
      {/* উপরের ব্র্যান্ডেড হেডার ব্যান্ড (ভাসমান fixed ন্যাভবারের নিচে জায়গা রাখা হয়েছে) */}
      <section className="relative overflow-hidden bg-primary pt-32 pb-16 text-primary-foreground lg:pt-40 lg:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 size-80 rounded-full border border-dashed border-amber-200/25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full border border-amber-200/15"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <RevealOnScroll>
            <p className="text-xs font-semibold tracking-[0.2em] text-amber-200 uppercase">
              About CaterPro
            </p>
            <h1 className="mt-3 font-heading text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Catering Built on Clarity &amp; Trust
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
              CaterPro connects event hosts with professional catering teams
              through transparent per-person packages, embedded menus, real-time
              event tracking, and pay-after-service checkout.
            </p>
          </RevealOnScroll>
        </div>
      </section>

      {/* আমাদের লক্ষ্য ও কেন CaterPro */}
      <section className="bg-background py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
          <RevealOnScroll className="space-y-4 lg:col-span-6">
            <p className="text-xs font-semibold tracking-widest text-gold uppercase">
              Our Mission
            </p>
            <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Removing Uncertainty From Event Catering
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Planning a wedding, corporate lunch, or family celebration is
              stressful enough without endless price negotiations, unclear menu
              sheets, or risky advance payments.
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              We designed CaterPro so every host can compare real packages
              upfront, follow every stage of preparation from one dashboard, and
              complete a single verified payment only after the event finishes.
            </p>
          </RevealOnScroll>

          <RevealOnScroll delay={0.08} className="lg:col-span-6">
            <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
              <CardContent className="space-y-4 p-6 sm:p-8">
                <h3 className="font-heading text-xl font-semibold text-foreground">
                  What Makes Every Booking Predictable
                </h3>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      Fixed per-person rates with server-side total calculation
                      — no surprise edits after submission.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      Protected booking records ensure packages tied to past
                      events stay safe and auditable.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      Only completed bookings unlock online Stripe checkout,
                      with automatic server-side verification.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      Verified customer reviews appear automatically after
                      completed events to guide future hosts.
                    </span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </RevealOnScroll>
        </div>
      </section>

      {/* মূল নীতিমালা */}
      <section className="border-t border-border bg-card/70 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
              <p className="text-xs font-semibold tracking-widest text-gold uppercase">
                Our Principles
              </p>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Built Around Transparency
              </h2>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_PRINCIPLES.map(({ title, description, Icon }, index) => (
              <RevealOnScroll
                key={title}
                delay={index * 0.05}
                className="h-full"
              >
                <Card className="h-full rounded-xl bg-background py-0 shadow-sm ring-1 ring-border transition-shadow hover:shadow-md">
                  <CardContent className="flex h-full flex-col gap-4 p-6">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary ring-1 ring-primary/15">
                      <Icon
                        className="size-5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="space-y-2">
                      <h3 className="font-heading text-lg font-semibold text-foreground">
                        {title}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* প্ল্যাটফর্মের ৩টি রোল */}
      <section className="border-t border-border bg-background py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
              <p className="text-xs font-semibold tracking-widest text-gold uppercase">
                How Everyone Connects
              </p>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                One Platform, Three Dedicated Experiences
              </h2>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {PLATFORM_ROLES.map(({ role, title, description, Icon }, index) => (
              <RevealOnScroll
                key={title}
                delay={index * 0.06}
                className="h-full"
              >
                <Card className="h-full rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
                  <CardContent className="flex h-full flex-col gap-4 p-6">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[11px] font-semibold tracking-wider text-gold uppercase">
                          {role}
                        </p>
                        <h3 className="font-heading text-xl font-semibold text-foreground">
                          {title}
                        </h3>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </CardContent>
                </Card>
              </RevealOnScroll>
            ))}
          </div>

          {/* শেষ কল-টু-অ্যাকশন */}
          <RevealOnScroll delay={0.1}>
            <div className="mt-12 flex flex-col items-center justify-center gap-3 text-center sm:flex-row">
              <Link
                href="/packages"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-11 w-full gap-2 rounded-lg px-6 text-sm font-medium shadow-sm hover:bg-primary-hover sm:w-auto"
                )}
              >
                Explore Packages
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-11 w-full gap-2 rounded-lg px-6 text-sm font-medium hover:bg-secondary sm:w-auto"
                )}
              >
                Contact Our Team
              </Link>
            </div>
          </RevealOnScroll>
        </div>
      </section>
    </>
  )
}
