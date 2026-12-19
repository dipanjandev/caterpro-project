import { NavBar } from "@/components/layout/NavBar"

/**
 * পাবলিক পেজগুলোর (`(main)` রুট গ্রুপ) শেয়ার্ড লেআউট।
 * এখানে `NavBar` (এবং পরে `Footer`) রাখা হয়েছে যাতে ড্যাশবোর্ড রুটগুলোতে
 * (`/dashboard/...`) পাবলিক ন্যাভবার কখনোই না দেখায়।
 * বন্ধনী থাকায় `(main)` নামটি URL-এ যুক্ত হয় না (যেমন: হোম পেজ `/` হিসেবেই থাকবে)।
 */
export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1">{children}</main>
    </div>
  )
}
