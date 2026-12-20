import type { Metadata } from "next"
import { UtensilsCrossed } from "lucide-react"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Manager Dashboard — CaterPro",
}

/**
 * ক্যাটারিং ম্যানেজার ড্যাশবোর্ডের প্রাথমিক ওভারভিউ পেজ (`/dashboard/manager`)।
 * আপাতত লেআউট ও রাউট যাচাইয়ের জন্য প্লেসহোল্ডার রাখা হয়েছে;
 * পরবর্তীতে প্যাকেজ, বুকিং রিকোয়েস্ট, ইভেন্ট প্রগ্রেস ও চার্ট এখানে যুক্ত হবে।
 */
export default function ManagerDashboardPage() {
  return (
    <section className="space-y-4">
      <Card className="rounded-xl border-border/80 bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <UtensilsCrossed className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <CardTitle className="font-heading text-xl text-foreground">
              Manager Dashboard
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Your packages, booking requests, and event progress will appear
              here.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </section>
  )
}
