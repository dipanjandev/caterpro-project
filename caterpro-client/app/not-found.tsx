import type { Metadata } from "next"
import Link from "next/link"
import { Compass, Home, UtensilsCrossed } from "lucide-react"

import { BrandLogo } from "@/components/layout/BrandLogo"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

// 404 পেজের SEO মেটাডেটা
export const metadata: Metadata = {
  title: "Page Not Found | CaterPro",
  description:
    "The page you are looking for could not be found. Browse our catering packages or return to the CaterPro homepage.",
}

/**
 * অ্যাপ-ব্যাপী কাস্টম 404 (Not Found) পেজ (Server Component)।
 * কোনো ভুল URL-এ গেলে বা কোনো আইটেম না থাকলে (`notFound()` কল হলে) এটি দেখাবে।
 * যেকোনো ব্রোকেন হিস্ট্রি এড়াতে সরাসরি কার্যকর লিংক (`/` ও `/packages`) রাখা হয়েছে।
 */
export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-12 sm:px-6">
      {/* সূক্ষ্ম ডেকোরেটিভ ব্যাকগ্রাউন্ড আভা (DESIGN.md-এর লাইট থিম অনুযায়ী) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 size-80 rounded-full bg-gold/10 blur-3xl"
      />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center gap-8">
        <BrandLogo />

        <Card className="w-full rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center px-6 py-10 text-center sm:px-10 sm:py-12">
            <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-accent text-primary ring-1 ring-primary/15">
              <Compass className="size-8" strokeWidth={1.75} aria-hidden="true" />
            </div>

            <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
              Error 404
            </p>
            <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Page Not Found
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              We couldn&apos;t find the page you&apos;re looking for. It may
              have been moved, removed, or the link might be incorrect.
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
                href="/packages"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-10 gap-2 rounded-lg px-5 text-sm font-medium hover:bg-secondary"
                )}
              >
                <UtensilsCrossed className="size-4" aria-hidden="true" />
                Browse Packages
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
