import type { Metadata } from "next"

import { PaymentsTableManager } from "@/components/dashboard/PaymentsTableManager"

export const metadata: Metadata = {
  title: "Payments — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজার ড্যাশবোর্ডের Payments পেজ (`/dashboard/manager/payments`)।
 */
export default function ManagerPaymentsPage() {
  return <PaymentsTableManager role="manager" />
}
