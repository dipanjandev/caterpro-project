import { CaterProAssistant } from "@/components/ai/CaterProAssistant"
import { DashboardAuthGuard } from "@/components/dashboard/DashboardAuthGuard"
import { DashboardShell } from "@/components/dashboard/DashboardShell"

/**
 * সব ড্যাশবোর্ড রুটের (`/dashboard/customer`, `/dashboard/manager`, `/dashboard/admin`) শেয়ার্ড লেআউট।
 * এটি `(main)` গ্রুপের বাইরে থাকায় এখানে পাবলিক `NavBar` বা `Footer` দেখাবে না।
 * DashboardAuthGuard প্রথমে সেশন, লাইভ রোল ও অ্যাক্টিভ স্ট্যাটাস যাচাই করে—তারপরেই কেবল
 * DashboardShell ও CaterProAssistant রেন্ডার হয়।
 */
export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <DashboardAuthGuard>
      <DashboardShell>{children}</DashboardShell>
      <CaterProAssistant />
    </DashboardAuthGuard>
  )
}
