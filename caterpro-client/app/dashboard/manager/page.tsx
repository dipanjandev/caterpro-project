import type { Metadata } from "next"

import { ManagerDashboardOverview } from "@/components/dashboard/ManagerDashboardOverview"

export const metadata: Metadata = {
  title: "Manager Dashboard — CaterPro",
}

/**
 * ক্যাটারিং ম্যানেজার ড্যাশবোর্ডের মূল ওভারভিউ পেজ (`/dashboard/manager`)।
 * চার্ট, KPI ও বকেয়া ইভেন্ট তালিকা দেখাতে `ManagerDashboardOverview` রেন্ডার করে।
 */
export default function ManagerDashboardPage() {
  return <ManagerDashboardOverview />
}
