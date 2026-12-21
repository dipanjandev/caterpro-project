import type { Metadata } from "next"

import { AdminUsersManager } from "@/components/dashboard/AdminUsersManager"

export const metadata: Metadata = {
  title: "Managers — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Managers তালিকা পেজ।
 * সব ক্যাটারিং ম্যানেজার অ্যাকাউন্ট দেখার ও ফিল্টার করার জন্য AdminUsersManager রেন্ডার করে।
 */
export default function AdminManagersPage() {
  return (
    <AdminUsersManager
      role="manager"
      title="Managers"
      description="View and search catering manager accounts, business info, and account statuses."
    />
  )
}
