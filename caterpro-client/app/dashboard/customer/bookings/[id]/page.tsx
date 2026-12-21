import type { Metadata } from "next"

import { BookingDetailView } from "@/components/dashboard/BookingDetailView"

export const metadata: Metadata = {
  title: "Booking Details — Customer Dashboard — CaterPro",
}

interface CustomerBookingDetailPageProps {
  params: Promise<{
    id: string
  }>
}

/**
 * কাস্টমার ড্যাশবোর্ডের নির্দিষ্ট বুকিং ডিটেইলস পেজ (`/dashboard/customer/bookings/[id]`)।
 */
export default async function CustomerBookingDetailPage({
  params,
}: CustomerBookingDetailPageProps) {
  const { id } = await params
  return <BookingDetailView bookingId={id} />
}
