import {
  Award,
  CreditCard,
  ListChecks,
  ReceiptText,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react"

import { RevealOnScroll } from "@/components/home/RevealOnScroll"
import { Card, CardContent } from "@/components/ui/card"

// CaterPro-এর মূল ৬টি বাস্তব সুবিধা (কোনো বানানো সংখ্যা বা দাবি নেই)
const BENEFITS = [
  {
    title: "Fixed Per-Person Pricing",
    description:
      "Every package lists a clear per-person rate. Your total is computed strictly server-side with zero hidden charges.",
    Icon: ReceiptText,
  },
  {
    title: "Pay After Service Completion",
    description:
      "Keep peace of mind—online checkout only becomes available once your event is marked Completed.",
    Icon: ShieldCheck,
  },
  {
    title: "Full Embedded Menus",
    description:
      "Inspect every starter, main course, dessert, and drink directly inside its package before booking.",
    Icon: UtensilsCrossed,
  },
  {
    title: "Verified Active Managers",
    description:
      "Only admin-authorized, active catering managers can showcase packages and accept event bookings.",
    Icon: Award,
  },
  {
    title: "Live Event Tracking",
    description:
      "Track each stage transparently from your dashboard—Pending, Confirmed, Preparation, In Progress, and Completed.",
    Icon: ListChecks,
  },
  {
    title: "Secure Stripe Checkout",
    description:
      "Pay the full fixed amount in one protected transaction, verified server-side to prevent duplicates.",
    Icon: CreditCard,
  },
] as const

/**
 * হোম পেজের "Why Choose CaterPro?" সেকশন (Server Component)।
 * প্ল্যাটফর্মের স্বচ্ছ মূল্য নির্ধারণ ও পে-আফটার-সার্ভিস সুবিধাগুলো তুলে ধরে।
 */
export function WhyChooseSection() {
  return (
    <section className="border-t border-border bg-muted/40 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
            <p className="text-xs font-semibold tracking-widest text-gold uppercase">
              The CaterPro Standard
            </p>
            <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Why Choose CaterPro?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Built around clarity, trust, and smooth coordination between event
              hosts and professional catering teams.
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map(({ title, description, Icon }, index) => (
            <RevealOnScroll
              key={title}
              delay={Math.min(index * 0.05, 0.25)}
              className="h-full"
            >
              <Card className="h-full rounded-xl bg-card py-0 shadow-sm ring-1 ring-border transition-shadow duration-200 hover:shadow-md">
                <CardContent className="flex h-full flex-col gap-4 p-6">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary ring-1 ring-primary/15">
                    <Icon
                      className="size-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="space-y-2">
                    <h3 className="font-heading text-xl font-semibold text-foreground">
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
  )
}
