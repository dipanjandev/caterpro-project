import type { Metadata } from "next"
import { Inter, Playfair_Display } from "next/font/google"

import { Toaster } from "@/components/ui/sonner"
import "./globals.css"
import { cn } from "@/lib/utils"

// বডি টেক্সট, সংখ্যা ও টেবিলের জন্য পরিষ্কার Inter ফন্ট লোড করা হচ্ছে
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

// হেডিংয়ে প্রিমিয়াম ওয়েডিং ও ক্যাটারিং লুকের জন্য Playfair Display ফন্ট লোড করা হচ্ছে
const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
})

// পুরো অ্যাপ্লিকেশনের ডিফল্ট SEO মেটাডেটা
export const metadata: Metadata = {
  title: "CaterPro — Premium Event & Catering Management",
  description:
    "Discover curated wedding, corporate, and event catering packages with transparent per-person pricing and pay-after-service booking.",
}

/**
 * পুরো Next.js অ্যাপের রুট লেআউট।
 * DESIGN.md অনুযায়ী এখানে শুধু Light Mode চালু রাখা হয়েছে (কোনো ThemeProvider নেই)।
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={cn(inter.variable, playfairDisplay.variable)}>
      <body className="min-h-screen bg-background font-sans text-foreground">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  )
}
