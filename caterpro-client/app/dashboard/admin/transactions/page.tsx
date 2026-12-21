import type { Metadata } from "next"

import { PaymentsTableManager } from "@/components/dashboard/PaymentsTableManager"

export const metadata: Metadata = {
  title: "Transactions — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Transactions পেজ (`/dashboard/admin/transactions`)।
 */
export default function AdminTransactionsPage() {
  return <PaymentsTableManager role="admin" />
}
