import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Booking Requests — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজার ড্যাশবোর্ডের Booking Requests প্লেসহোল্ডার পেজ।
 */
export default function ManagerBookingsPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Booking Requests
    </h1>
  )
}
