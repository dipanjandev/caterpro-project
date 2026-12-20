import { DashboardShell } from "@/components/dashboard/DashboardShell"

/**
 * সব ড্যাশবোর্ড রুটের (`/dashboard/customer`, `/dashboard/manager`, `/dashboard/admin`) শেয়ার্ড লেআউট।
 * এটি `(main)` গ্রুপের বাইরে থাকায় এখানে পাবলিক `NavBar` বা `Footer` দেখাবে না।
 */
export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <DashboardShell>{children}</DashboardShell>
}
