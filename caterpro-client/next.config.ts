import type { NextConfig } from "next"

// ব্যাকএন্ড API-এর মূল URL (শেষে অতিরিক্ত "/" থাকলে বাদ দেওয়া হচ্ছে যেন ডাবল স্ল্যাশ না হয়)
const backendApiUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/+$/, "")

/**
 * Next.js কনফিগারেশন।
 * ১. `rewrites`: ফ্রন্টএন্ডের `/api/auth/*` রিকোয়েস্ট ব্যাকএন্ডে প্রক্সি করে, যাতে
 *    কুকিগুলো থার্ড-পার্টির বদলে first-party হিসেবে সেভ হয় (Incognito ও Safari-তেও লগইন কাজ করে)।
 * ২. `images`: `next/image` দিয়ে নিরাপদভাবে ছবি দেখানোর জন্য কমন ইমেজ হোস্টগুলো যুক্ত করা হয়েছে।
 */
const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/auth/:path*",
        destination: `${backendApiUrl}/api/auth/:path*`,
      },
    ]
  },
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
