import type { Metadata } from "next"

import { AdminBookingsManager } from "@/components/dashboard/AdminBookingsManager"

export const metadata: Metadata = {
  title: "Bookings — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Bookings মনিটরিং ও মডারেশন পেজ।
 */
export default function AdminBookingsPage() {
  return <AdminBookingsManager />
}
