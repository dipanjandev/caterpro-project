import type { Metadata } from "next"

import { AdminDashboardOverview } from "@/components/dashboard/AdminDashboardOverview"

export const metadata: Metadata = {
  title: "Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের মূল ওভারভিউ পেজ (`/dashboard/admin`)।
 * প্ল্যাটফর্ম KPI, মাসিক ট্রেন্ড চার্ট ও মডারেশন শর্টকাট দেখাতে `AdminDashboardOverview` রেন্ডার করে।
 */
export default function AdminDashboardPage() {
  return <AdminDashboardOverview />
}
