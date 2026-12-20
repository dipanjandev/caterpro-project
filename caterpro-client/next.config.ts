import type { NextConfig } from "next"

/**
 * Next.js কনফিগারেশন।
 * `next/image` দিয়ে নিরাপদভাবে ছবি দেখানোর জন্য কমন ইমেজ হোস্টগুলো স্পষ্টভাবে
 * তালিকাভুক্ত করা হয়েছে, এবং যেকোনো র‍্যান্ডম বাহ্যিক HTTPS লিংকও যেন এরর ছাড়া
 * লোড হয় তার জন্য একটি ফলব্যাক ওয়াইল্ডকার্ড রুল রাখা হয়েছে।
 */
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // ImgBB (কভার ছবি ও প্রোফাইল পিকচার আপলোডের মূল হোস্ট)
      {
        protocol: "https",
        hostname: "i.ibb.co",
        pathname: "/**",
      },
      // Google OAuth প্রোফাইল পিকচার
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
      // Cloudinary CDN
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      // Unsplash স্টক ফটো
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      // Pexels স্টক ফটো
      {
        protocol: "https",
        hostname: "images.pexels.com",
        pathname: "/**",
      },
      // যেকোনো অন্যান্য HTTPS উৎস থেকে আসা ছবির ফলব্যাক।
      // নোট: প্রোডাকশন সিকিউরিটি কঠোর করতে চাইলে ভবিষ্যতে এটি বাদ দিয়ে
      // শুধু নির্দিষ্ট হোস্ট রাখা যাবে (আর র‍্যান্ডম প্রিভিউতে `unoptimized` ব্যবহার করা হবে)।
      {
        protocol: "https",
        hostname: "**",
        pathname: "/**",
      },
    ],
  },
}

export default nextConfig
