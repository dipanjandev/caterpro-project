import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Bookings — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Bookings প্লেসহোল্ডার পেজ।
 */
export default function AdminBookingsPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Bookings
    </h1>
  )
}
