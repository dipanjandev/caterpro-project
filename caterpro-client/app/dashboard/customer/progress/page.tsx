import type { Metadata } from "next"

import { CustomerBookingProgress } from "@/components/dashboard/CustomerBookingProgress"

export const metadata: Metadata = {
  title: "Booking Progress — Customer Dashboard — CaterPro",
}

/**
 * কাস্টমার ড্যাশবোর্ডের আলাদা Booking Progress পেজ (`/dashboard/customer/progress`)।
 */
export default function CustomerBookingProgressPage() {
  return <CustomerBookingProgress />
}
