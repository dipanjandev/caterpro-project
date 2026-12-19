import type { NextConfig } from "next"

/**
 * Next.js কনফিগারেশন।
 * ImgBB থেকে আসা প্রোফাইল পিকচার `next/image` দিয়ে নিরাপদভাবে দেখানোর জন্য
 * `i.ibb.co` হোস্টটি এখানে অনুমোদন করা হয়েছে (ভবিষ্যতে Google ছবির হোস্টও এখানে যোগ হবে)।
 */
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.ibb.co",
        pathname: "/**",
      },
    ],
  },
}

export default nextConfig
