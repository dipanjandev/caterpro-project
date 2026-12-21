import type { ReactNode } from "react"

import { ManagerStatusProvider } from "@/components/dashboard/ManagerStatusProvider"

/**
 * ম্যানেজার ড্যাশবোর্ডের সব পেজের (`/dashboard/manager/*`) শেয়ার্ড লেআউট।
 * শুধুমাত্র ম্যানেজারের কাজের পেজগুলোতেই ইনঅ্যাক্টিভ সতর্কবার্তা ও স্ট্যাটাস সিঙ্ক চালু রাখে।
 */
export default function ManagerDashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  return <ManagerStatusProvider>{children}</ManagerStatusProvider>
}
