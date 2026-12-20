import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Customers — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Customers প্লেসহোল্ডার পেজ।
 */
export default function AdminCustomersPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Customers
    </h1>
  )
}
