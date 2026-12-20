import type { Metadata } from "next"
import { CalendarCheck2 } from "lucide-react"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Customer Dashboard — CaterPro",
}

/**
 * কাস্টমার ড্যাশবোর্ডের প্রাথমিক ওভারভিউ পেজ (`/dashboard/customer`)।
 * NavBar থেকে ড্যাশবোর্ডে ক্লিক করলে 404 এড়াতে আপাতত প্লেসহোল্ডার রাখা হয়েছে;
 * পরবর্তীতে বুকিং, পেমেন্ট ও অ্যানালিটিক্স এখানে যুক্ত হবে।
 */
export default function CustomerDashboardPage() {
  return (
    <section className="space-y-4">
      <Card className="rounded-xl border-border/80 bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <CalendarCheck2 className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <CardTitle className="font-heading text-xl text-foreground">
              Customer Dashboard
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Your bookings, payments, and event updates will appear here.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </section>
  )
}
