import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Payments — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজার ড্যাশবোর্ডের Payments প্লেসহোল্ডার পেজ।
 */
export default function ManagerPaymentsPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Payments
    </h1>
  )
}
