import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "My Bookings — Customer Dashboard — CaterPro",
}

/**
 * কাস্টমার ড্যাশবোর্ডের My Bookings প্লেসহোল্ডার পেজ।
 */
export default function CustomerBookingsPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      My Bookings
    </h1>
  )
}
