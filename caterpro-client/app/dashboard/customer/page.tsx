import type { Metadata } from "next"

import { CustomerDashboardOverview } from "@/components/dashboard/CustomerDashboardOverview"

export const metadata: Metadata = {
  title: "Customer Dashboard — CaterPro",
}

/**
 * কাস্টমার ড্যাশবোর্ডের মূল ওভারভিউ পেজ (`/dashboard/customer`)।
 * SEO ও পরিষ্কার কাঠামোর জন্য পেজটি Server Component রেখে ইন্টারঅ্যাক্টিভ
 * ডেটা লোডিং ও কার্ড অংশটুকু `CustomerDashboardOverview`-এ আলাদা করা হয়েছে।
 */
export default function CustomerDashboardPage() {
  return <CustomerDashboardOverview />
}
