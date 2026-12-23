import { Footer } from "@/components/layout/Footer"
import { NavBar } from "@/components/layout/NavBar"
import { SmoothScrollProvider } from "@/components/layout/SmoothScrollProvider"

/**
 * পাবলিক পেজগুলোর (`(main)` রুট গ্রুপ) শেয়ার্ড লেআউট।
 * এখানে `NavBar`, `Footer` এবং `SmoothScrollProvider` (Lenis) রাখা হয়েছে যাতে
 * ড্যাশবোর্ড রুটগুলোতে (`/dashboard/...`) পাবলিক হেডার, ফুটার বা Lenis স্ক্রলিং না যায়।
 * বন্ধনী থাকায় `(main)` নামটি URL-এ যুক্ত হয় না (যেমন: হোম পেজ `/` হিসেবেই থাকবে)।
 */
export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <SmoothScrollProvider>
      <div className="flex min-h-screen flex-col">
        <NavBar />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </SmoothScrollProvider>
  )
}
