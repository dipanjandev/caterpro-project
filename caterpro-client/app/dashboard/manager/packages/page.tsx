import type { Metadata } from "next"

import { ManagerPackagesManager } from "@/components/dashboard/ManagerPackagesManager"

export const metadata: Metadata = {
  title: "My Packages — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজারের প্যাকেজ ও এম্বেডেড মেনু ম্যানেজমেন্ট পেজ (`/dashboard/manager/packages`)।
 * SEO এবং হালকা রেন্ডারিংয়ের জন্য পেজটিকে Server Component রাখা হয়েছে;
 * লিস্ট, ফিল্টার, তৈরি, এডিট ও আর্কাইভ ইন্টারঅ্যাকশন `ManagerPackagesManager`-এ রাখা হয়েছে।
 */
export default function ManagerPackagesPage() {
  return <ManagerPackagesManager />
}
