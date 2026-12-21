import type { Metadata } from "next"

import { ManagerBookingsManager } from "@/components/dashboard/ManagerBookingsManager"

export const metadata: Metadata = {
  title: "Booking Requests — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজার ড্যাশবোর্ডের Booking Requests পেজ।
 */
export default function ManagerBookingsPage() {
  return <ManagerBookingsManager mode="requests" />
}
