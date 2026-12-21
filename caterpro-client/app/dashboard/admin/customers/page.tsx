import type { Metadata } from "next"

import { AdminUsersManager } from "@/components/dashboard/AdminUsersManager"

export const metadata: Metadata = {
  title: "Customers — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Customers তালিকা পেজ।
 * সব নিবন্ধিত কাস্টমার অ্যাকাউন্ট দেখার ও ফিল্টার করার জন্য AdminUsersManager রেন্ডার করে।
 */
export default function AdminCustomersPage() {
  return (
    <AdminUsersManager
      role="customer"
      title="Customers"
      description="View and search registered customer accounts and their account statuses."
    />
  )
}
