import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Transactions — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Transactions প্লেসহোল্ডার পেজ।
 */
export default function AdminTransactionsPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Transactions
    </h1>
  )
}
