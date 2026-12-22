import {
  CalendarCheck,
  Search,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react"

import { RevealOnScroll } from "@/components/home/RevealOnScroll"
import { Card, CardContent } from "@/components/ui/card"

// CaterPro বুকিং ও পেমেন্ট ফ্লোর ৪টি বাস্তব ধাপ
const PROCESS_STEPS = [
  {
    step: "01",
    title: "Browse Packages",
    description:
      "Filter active catering packages by category and budget, and inspect every embedded dish before choosing.",
    Icon: Search,
  },
  {
    step: "02",
    title: "Book Your Event",
    description:
      "Submit your event date, venue, and guest count. Your full fixed total is calculated securely on our server.",
    Icon: CalendarCheck,
  },
  {
    step: "03",
    title: "Host & Track Progress",
    description:
      "Follow real-time event milestones—from Confirmed and Preparation to In Progress and Completed.",
    Icon: UtensilsCrossed,
  },
  {
    step: "04",
    title: "Pay After Completion",
    description:
      "Only after your event is completed does full single-transaction Stripe checkout unlock for peace of mind.",
    Icon: ShieldCheck,
  },
] as const

/**
 * হোম পেজের "How CaterPro Works" সেকশন (Server Component)।
 * প্ল্যাটফর্মের বাস্তব বুকিং ও পে-আফটার-সার্ভিস প্রক্রিয়া ৪টি সহজ ধাপে উপস্থাপন করে।
 */
export function HowItWorksSection() {
  return (
    <section className="border-t border-border bg-card/70 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
            <p className="text-xs font-semibold tracking-widest text-gold uppercase">
              Simple Process
            </p>
            <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              How CaterPro Works
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              No back-and-forth negotiation or surprise deposits—plan your event
              in four transparent steps.
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map(({ step, title, description, Icon }, index) => (
            <RevealOnScroll key={step} delay={index * 0.06} className="h-full">
              <Card className="h-full rounded-xl bg-background py-0 shadow-sm ring-1 ring-border transition-shadow duration-200 hover:shadow-md">
                <CardContent className="flex h-full flex-col gap-4 p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-primary ring-1 ring-primary/15">
                      <Icon
                        className="size-5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-heading text-2xl font-bold text-gold/70 tabular-nums">
                      {step}
                    </span>
                  </div>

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
