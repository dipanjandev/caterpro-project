import { HeroSection } from "@/components/home/HeroSection"

/**
 * CaterPro-এর মূল হোম পেজ (Server Component, SEO-বান্ধব)।
 * আপাতত ব্যানার/হিরো সেকশনটি যুক্ত করা হয়েছে; পরবর্তী ধাপে বাকি সেকশনগুলো
 * (Featured Packages, How It Works, Testimonials ইত্যাদি) নিচে যোগ করা হবে।
 */
export default function HomePage() {
  return <HeroSection />
}
