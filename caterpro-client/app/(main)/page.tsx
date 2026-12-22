import { HeroSection } from "@/components/home/HeroSection"
import { TestimonialsSection } from "@/components/home/TestimonialsSection"

/**
 * CaterPro-এর মূল হোম পেজ (Server Component, SEO-বান্ধব)।
 * বর্তমানে Hero এবং ডাটাবেজের আসল রিভিউভিত্তিক Testimonials সেকশন যুক্ত আছে।
 */
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <TestimonialsSection />
    </>
  )
}
