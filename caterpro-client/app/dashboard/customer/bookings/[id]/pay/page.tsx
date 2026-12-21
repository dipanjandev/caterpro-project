import type { Metadata } from "next"

import { BookingPaymentConfirm } from "@/components/dashboard/BookingPaymentConfirm"

export const metadata: Metadata = {
  title: "Confirm Payment — Customer Dashboard — CaterPro",
}

interface CustomerBookingPaymentPageProps {
  params: Promise<{
    id: string
  }>
}

/**
 * কাস্টমার ড্যাশবোর্ডের পেমেন্ট কনফার্মেশন পেজ (`/dashboard/customer/bookings/[id]/pay`)।
 */
export default async function CustomerBookingPaymentPage({
  params,
}: CustomerBookingPaymentPageProps) {
  const { id } = await params
  return <BookingPaymentConfirm bookingId={id} />
}
