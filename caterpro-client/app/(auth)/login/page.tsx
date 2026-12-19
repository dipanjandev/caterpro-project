import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowLeft,
  CalendarCheck,
  HandPlatter,
  ShieldCheck,
} from "lucide-react"

import { LoginForm } from "@/components/auth/LoginForm"
import { BrandLogo } from "@/components/layout/BrandLogo"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Sign In | CaterPro",
  description:
    "Sign in to your CaterPro account to book catering packages, manage events, and track payments.",
}

interface HighlightItem {
  title: string
  description: string
  icon: typeof HandPlatter
}

// বাম পাশের ব্র্যান্ড প্যানেলে দেখানোর জন্য CaterPro-এর তিনটি মূল বৈশিষ্ট্য
const LOGIN_HIGHLIGHTS: readonly HighlightItem[] = [
  {
    title: "Fixed-Price Packages",
    description:
      "Transparent per-person pricing with curated menus and zero hidden fees.",
    icon: HandPlatter,
  },
  {
    title: "Pay After Service Completion",
    description:
      "Pay securely in one single transaction only after your event is completed.",
    icon: ShieldCheck,
  },
  {
    title: "Seamless Event Tracking",
    description:
      "Follow every booking stage from confirmation to final preparation.",
    icon: CalendarCheck,
  },
]

/**
 * লগইন পেজ (`/login`)।
 * এটি `(auth)` রুট গ্রুপে রাখা হয়েছে যাতে এখানে পাবলিক `NavBar` না দেখিয়ে একটি পরিষ্কার ও ফোকাসড সাইন-ইন অভিজ্ঞতা পাওয়া যায়।
 * পেজটি Server Component হিসেবে রাখা হয়েছে (SEO ও দ্রুত লোডের জন্য), এবং শুধু
 * ইন্টারঅ্যাক্টিভ ফর্মটুকু `LoginForm` Client Component হিসেবে আলাদা করা হয়েছে।
 */
export default function LoginPage() {
  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-2">
      {/* বাম পাশের রয়্যাল ব্র্যান্ড প্যানেল (শুধু বড় স্ক্রিনে দেখা যাবে) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex xl:p-14">
        {/* সূক্ষ্ম শ্যাম্পেইন-গোল্ড জ্যামিতিক ডেকোরেশন (কোনো ভারী গ্রেডিয়েন্ট ছাড়াই) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-28 size-80 rounded-full border border-amber-300/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 -left-24 size-96 rounded-full border border-amber-300/15"
        />

        {/* উপরের ব্র্যান্ড পরিচিতি */}
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary-foreground/10 text-amber-200 ring-1 ring-amber-200/35">
            <HandPlatter className="size-5" strokeWidth={1.75} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-heading text-2xl font-bold tracking-tight text-primary-foreground">
              Cater<span className="text-amber-300">Pro</span>
            </span>
            <span className="mt-1 text-[10px] font-medium tracking-[0.2em] text-amber-200/90 uppercase">
              Event Catering
            </span>
          </span>
        </div>

        {/* মাঝখানের মূল বার্তা ও বৈশিষ্ট্য তালিকা */}
        <div className="relative z-10 my-auto max-w-md py-12">
          <p className="mb-3 inline-flex items-center rounded-full border border-amber-200/30 bg-primary-foreground/10 px-3 py-1 text-xs font-medium tracking-wide text-amber-200">
            Weddings &bull; Corporate &bull; Private Events
          </p>
          <h1 className="font-heading text-3xl leading-tight font-bold tracking-tight text-primary-foreground xl:text-4xl">
            Exceptional catering for every unforgettable occasion.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-primary-foreground/80">
            Access your CaterPro workspace to browse handcrafted event menus,
            manage guest counts, and keep every celebration running smoothly.
          </p>

          <ul className="mt-8 flex flex-col gap-5">
            {LOGIN_HIGHLIGHTS.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-foreground/10 text-amber-200 ring-1 ring-amber-200/25">
                    <Icon className="size-4" strokeWidth={1.85} />
                  </span>
                  <div>
                    <h2 className="font-sans text-sm font-semibold text-primary-foreground">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-primary-foreground/75">
                      {item.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        {/* নিচের সূক্ষ্ম ট্রাস্ট নোট */}
        <p className="relative z-10 text-xs text-primary-foreground/65">
          &copy; {new Date().getFullYear()} CaterPro. Crafted for memorable
          dining experiences.
        </p>
      </aside>

      {/* ডান পাশের পরিষ্কার লগইন ফর্ম প্যানেল */}
      <div className="flex min-h-svh flex-col px-4 py-6 sm:px-8 lg:px-12">
        {/* উপরে হোম পেজে ফেরার লিংক */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>
        </div>

        {/* মাঝখানে লোগো ও সাইন-ইন কার্ড */}
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <div className="mb-7 flex justify-center lg:hidden">
            <BrandLogo />
          </div>

          <Card className="border border-border bg-card shadow-sm ring-0 [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(8)]">
            <CardHeader className="gap-1.5 pb-0">
              <CardTitle className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Welcome Back
              </CardTitle>
              <CardDescription className="text-sm text-muted-foreground">
                Sign in to manage your bookings, menus, and event schedule.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              {/* এখানে লগিন ফর্মটি ইমপোর্ট হয়ে দেখানো হয়েছে। */}
              <LoginForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
