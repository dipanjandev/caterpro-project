"use client"

import type { LenisOptions } from "lenis"
import { ReactLenis } from "lenis/react"
import "lenis/dist/lenis.css"
import { useSyncExternalStore, type ReactNode } from "react"

/**
 * পাবলিক পেজের জন্য Lenis স্মুথ স্ক্রলিং কনফিগারেশন।
 * - `autoRaf`: Lenis নিজেই requestAnimationFrame লুপ চালাবে (নন-ডেপ্রিকেটেড উপায়)
 * - `anchors.offset`: ফ্লোটিং গ্লাস ন্যাভবারের নিচে অ্যাঙ্কর সেকশন যেন ঢেকে না যায়
 * - `allowNestedScroll`: মোবাইল মেনু/ড্রপডাউন/মডালের ভেতরের স্ক্রল স্বাভাবিকভাবে চলবে
 * - `autoToggle`: কোনো মডাল বা শিট ওপেন হয়ে overflow লক করলে Lenis অটোমেটিক থামবে
 */
const LENIS_OPTIONS: LenisOptions = {
  autoRaf: true,
  lerp: 0.1,
  smoothWheel: true,
  anchors: { offset: -96 },
  allowNestedScroll: true,
  autoToggle: true,
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

/**
 * ব্রাউজারের `prefers-reduced-motion` মিডিয়া কুয়েরির পরিবর্তনে সাবস্ক্রাইব করে।
 */
function subscribeToReducedMotion(callback: () => void): () => void {
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY)
  mediaQuery.addEventListener("change", callback)
  return () => mediaQuery.removeEventListener("change", callback)
}

/**
 * ক্লায়েন্টে ইউজারের অ্যাক্সেসিবিলিটি সেটিং অনুযায়ী রিডিউসড মোশন চালু আছে কি না যাচাই করে।
 */
function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

/**
 * সার্ভার রেন্ডারিংয়ের সময় নিরাপদ ডিফল্ট হিসেবে `true` ফেরত দেয়,
 * যাতে হাইড্রেশন মিসম্যাচ ছাড়াই ক্লায়েন্টে মাউন্ট হওয়ার পর Lenis চালু হয়।
 */
function getReducedMotionServerSnapshot(): boolean {
  return true
}

/**
 * শুধু পাবলিক পেজগুলোর (`app/(main)/layout.tsx`) জন্য Lenis স্মুথ স্ক্রলিং প্রোভাইডার।
 * ড্যাশবোর্ডে এটি ব্যবহার করা হয় না, যাতে টেবিল/ফর্ম/চার্টের স্ক্রল স্বাভাবিক থাকে।
 * ইউজার OS-এ Reduced Motion চালু রাখলে Lenis মাউন্ট না করেই সরাসরি চিলড্রেন দেখায়।
 */
export function SmoothScrollProvider({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  )

  if (prefersReducedMotion) {
    return <>{children}</>
  }

  return (
    <ReactLenis root options={LENIS_OPTIONS}>
      {children}
    </ReactLenis>
  )
}
