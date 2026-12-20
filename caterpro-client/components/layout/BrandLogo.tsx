import Link from "next/link"
import { HandPlatter } from "lucide-react"

import { cn } from "@/lib/utils"

interface BrandLogoProps {
  /** মোবাইল মেনু থেকে লোগোতে ক্লিক করলে মেনু বন্ধ করার ঐচ্ছিক কলব্যাক */
  onClick?: () => void
  /** সাইডবার আইকন-মোডে ছোট হলে শুধু আইকন দেখানোর ঐচ্ছিক ফ্ল্যাগ */
  collapseToIcon?: boolean
  /** প্রয়োজন অনুযায়ী অতিরিক্ত স্টাইল যোগ করার জন্য */
  className?: string
}

/**
 * CaterPro-এর পুনর্ব্যবহারযোগ্য ব্র্যান্ড লোগো।
 * এটি NavBar, Footer, Login/Register এবং Dashboard সাইডবার—সব জায়গায় ব্যবহার করা যাবে।
 * কোনো `"use client"` না থাকায় এটি Server ও Client—দুই ধরনের কম্পোনেন্টেই কাজ করে।
 * সাধারণ রেস্টুরেন্টের চামচ-ছুরির বদলে ক্যাটারিং সার্ভিসের প্রতীক হিসেবে `HandPlatter` ব্যবহার করা হয়েছে।
 */
export function BrandLogo({
  onClick,
  collapseToIcon = false,
  className,
}: BrandLogoProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapseToIcon && "group-data-[collapsible=icon]:gap-0",
        className
      )}
    >
      <span
        className={cn(
          "flex size-9.5 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm ring-1 ring-gold/35 transition-transform duration-200 group-hover:scale-105",
          collapseToIcon && "group-data-[collapsible=icon]:size-8"
        )}
      >
        <HandPlatter
          className={cn(
            "size-5",
            collapseToIcon && "group-data-[collapsible=icon]:size-4"
          )}
          strokeWidth={1.75}
        />
      </span>
      <span
        className={cn(
          "flex flex-col leading-none",
          collapseToIcon && "group-data-[collapsible=icon]:hidden"
        )}
      >
        <span className="font-heading text-[21px] font-bold tracking-tight text-foreground">
          Cater<span className="text-primary">Pro</span>
        </span>
        <span className="mt-1 text-[9.5px] font-medium tracking-[0.2em] text-gold uppercase">
          Event Catering
        </span>
      </span>
    </Link>
  )
}
