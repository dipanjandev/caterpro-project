import type { Metadata } from "next"
import Link from "next/link"
import { Home, LogIn, ShieldAlert } from "lucide-react"

import { BrandLogo } from "@/components/layout/BrandLogo"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

// 403 Unauthorized পেজের SEO মেটাডেটা
export const metadata: Metadata = {
  title: "Access Denied | CaterPro",
  description:
    "You do not have permission to access this page. Please sign in with an authorized account.",
}

/**
 * কাস্টম 403 (Unauthorized / Access Denied) পেজ (Server Component)।
 * কোনো ইউজার তার রোলের বাইরে অন্য ড্যাশবোর্ড বা সংরক্ষিত রুটে যাওয়ার চেষ্টা করলে
 * সিকিউরিটি গার্ড থেকে এই `/unauthorized` পেজে রিডাইরেক্ট করা হবে।
 */
export default function UnauthorizedPage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-12 sm:px-6">
      {/* সূক্ষ্ম ডেকোরেটিভ ব্যাকগ্রাউন্ড আভা (DESIGN.md-এর লাইট থিম অনুযায়ী) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-rose-500/5 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-gold/10 blur-3xl"
      />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center gap-8">
        <BrandLogo />

        <Card className="w-full rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center px-6 py-10 text-center sm:px-10 sm:py-12">
            {/* ত্রুটি/বাধাপ্রাপ্ত অবস্থার জন্য ব্র্যান্ড মেরুন থেকে আলাদা Rose টোন ব্যবহার করা হলো */}
            <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 ring-1 ring-rose-200">
              <ShieldAlert
                className="size-8"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>

            <p className="text-xs font-semibold tracking-[0.2em] text-rose-700 uppercase">
              Error 403
            </p>
            <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Access Denied
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              You don&apos;t have permission to view this page. If you believe
              this is a mistake, sign in with an authorized account or return to
              the homepage.
            </p>

            <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-10 gap-2 rounded-lg px-5 text-sm font-medium shadow-sm hover:bg-primary-hover"
                )}
              >
                <Home className="size-4" aria-hidden="true" />
                Back to Home
              </Link>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-10 gap-2 rounded-lg px-5 text-sm font-medium hover:bg-secondary"
                )}
              >
                <LogIn className="size-4" aria-hidden="true" />
                Sign In
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
