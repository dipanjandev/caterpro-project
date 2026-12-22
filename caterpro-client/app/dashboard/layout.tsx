import { CaterProAssistant } from "@/components/ai/CaterProAssistant"
import { DashboardShell } from "@/components/dashboard/DashboardShell"

/**
 * সব ড্যাশবোর্ড রুটের (`/dashboard/customer`, `/dashboard/manager`, `/dashboard/admin`) শেয়ার্ড লেআউট।
 * এটি `(main)` গ্রুপের বাইরে থাকায় এখানে পাবলিক `NavBar` বা `Footer` দেখাবে না।
 * CaterProAssistant শুধু এখানেই মাউন্ট করা হয়েছে যাতে সব রোলের ড্যাশবোর্ডে কাজ করে,
 * কিন্তু ড্যাশবোর্ডের বাইরে কোনো পাবলিক পেজেই লোড বা রেন্ডার না হয়।
 */
export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <DashboardShell>{children}</DashboardShell>
      <CaterProAssistant />
    </>
  )
}
