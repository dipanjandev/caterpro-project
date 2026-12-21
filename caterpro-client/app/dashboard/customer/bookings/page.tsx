import type { Metadata } from "next"

import { CustomerBookingsManager } from "@/components/dashboard/CustomerBookingsManager"

export const metadata: Metadata = {
  title: "My Bookings — Customer Dashboard — CaterPro",
}

/**
 * কাস্টমার ড্যাশবোর্ডের My Bookings পেজ।
 */
export default function CustomerBookingsPage() {
  return <CustomerBookingsManager />
}
