import { FeaturedPackagesSection } from "@/components/home/FeaturedPackagesSection"
import { HeroSection } from "@/components/home/HeroSection"
import { HowItWorksSection } from "@/components/home/HowItWorksSection"
import { PartnerCtaSection } from "@/components/home/PartnerCtaSection"
import { PopularCategoriesSection } from "@/components/home/PopularCategoriesSection"
import { TestimonialsSection } from "@/components/home/TestimonialsSection"
import { WhyChooseSection } from "@/components/home/WhyChooseSection"

/**
 * CaterPro-এর মূল হোম পেজ (Server Component, SEO-বান্ধব)।
 * Hero, Featured Packages, How It Works, Popular Categories, Why Choose,
 * Testimonials এবং Catering Partner CTA—সবগুলো সেকশন ক্রমানুসারে সাজানো হয়েছে।
 */
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <FeaturedPackagesSection />
      <HowItWorksSection />
      <PopularCategoriesSection />
      <WhyChooseSection />
      <TestimonialsSection />
      <PartnerCtaSection />
    </>
  )
}
