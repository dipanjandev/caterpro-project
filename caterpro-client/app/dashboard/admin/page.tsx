import type { Metadata } from "next"
import { ShieldCheck } from "lucide-react"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের প্রাথমিক ওভারভিউ পেজ (`/dashboard/admin`)।
 * আপাতত লেআউট ও রাউট যাচাইয়ের জন্য প্লেসহোল্ডার রাখা হয়েছে;
 * পরবর্তীতে ইউজার ম্যানেজমেন্ট, ক্যাটাগরি, প্যাকেজ মডারেশন ও চার্ট এখানে যুক্ত হবে।
 */
export default function AdminDashboardPage() {
  return (
    <section className="space-y-4">
      <Card className="rounded-xl border-border/80 bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <ShieldCheck className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <CardTitle className="font-heading text-xl text-foreground">
              Admin Dashboard
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Platform analytics, users, categories, and moderation tools will
              appear here.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </section>
  )
}
