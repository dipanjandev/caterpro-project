import type { Metadata } from "next"

import { AdminCategoriesManager } from "@/components/dashboard/AdminCategoriesManager"

export const metadata: Metadata = {
  title: "Categories — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Categories ম্যানেজমেন্ট পেজ।
 */
export default function AdminCategoriesPage() {
  return <AdminCategoriesManager />
}
