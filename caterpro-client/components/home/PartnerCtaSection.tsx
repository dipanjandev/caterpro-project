import Link from "next/link"
import { ArrowRight, ChefHat, Mail } from "lucide-react"

import { RevealOnScroll } from "@/components/home/RevealOnScroll"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * হোম পেজের Catering Partner CTA সেকশন (Server Component)।
 * হিরো ব্যানারের Deep Maroon ও শ্যাম্পেইন-গোল্ড রিং ডিজাইনের সাথে মিল রেখে
 * পেশাদার ক্যাটারিং টিমগুলোকে প্ল্যাটফর্মে যুক্ত হওয়ার আহ্বান জানায়।
 */
export function PartnerCtaSection() {
  return (
    <section className="relative overflow-hidden bg-primary py-16 text-primary-foreground lg:py-20">
      {/* হিরো সেকশনের সাথে সামঞ্জস্যপূর্ণ সূক্ষ্ম গোল্ড ডেকোরেটিভ রিং */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full border border-dashed border-amber-200/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 size-80 rounded-full border border-amber-200/15"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-white/10 text-amber-200 ring-1 ring-amber-200/30">
            <ChefHat className="size-7" strokeWidth={1.75} aria-hidden="true" />
          </div>

          <p className="text-xs font-semibold tracking-[0.2em] text-amber-200 uppercase">
            For Catering Businesses
          </p>
          <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Become a CaterPro Partner
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            Showcase your signature packages with embedded menus, manage event
            bookings smoothly from a dedicated dashboard, and receive verified
            payments with zero commission confusion. Contact our team to request
            manager authorization.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/contact"
              className={cn(
                buttonVariants({ variant: "secondary" }),
                "h-11 w-full gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-primary shadow-sm hover:bg-amber-50 sm:w-auto"
              )}
            >
              <Mail className="size-4" aria-hidden="true" />
              Partner Inquiry
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-11 w-full gap-2 rounded-lg border-white/35 bg-transparent px-6 text-sm font-medium text-white hover:bg-white/10 hover:text-white sm:w-auto"
              )}
            >
              Create Account
            </Link>
          </div>
        </RevealOnScroll>
      </div>
    </section>
  )
}
