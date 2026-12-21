import type { Metadata } from "next"

import { ManagerBookingsManager } from "@/components/dashboard/ManagerBookingsManager"

export const metadata: Metadata = {
  title: "Event Progress — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজার ড্যাশবোর্ডের Event Progress পেজ।
 */
export default function ManagerEventsPage() {
  return <ManagerBookingsManager mode="events" />
}
