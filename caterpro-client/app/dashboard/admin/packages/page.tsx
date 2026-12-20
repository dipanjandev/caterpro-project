import type { Metadata } from "next"

import { AdminPackagesManager } from "@/components/dashboard/AdminPackagesManager"

export const metadata: Metadata = {
  title: "All Packages — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের All Packages মডারেশন পেজ (`/dashboard/admin/packages`)।
 * SEO এবং হালকা রেন্ডারিংয়ের জন্য পেজটিকে Server Component রাখা হয়েছে;
 * সব প্যাকেজের লিস্ট, ফিল্টার, Featured/Availability টগল ও আর্কাইভ ইন্টারঅ্যাকশন
 * `AdminPackagesManager`-এ রাখা হয়েছে।
 */
export default function AdminPackagesPage() {
  return <AdminPackagesManager />
}
