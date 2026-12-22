"use client"

import type { ReactNode } from "react"
import { MotionConfig, motion } from "motion/react"

interface RevealOnScrollProps {
  children: ReactNode
  delay?: number
  className?: string
}

// হিরো সেকশনের সাথে মিল রেখে একই মসৃণ ইজিং কার্ভ
const REVEAL_EASE = [0.22, 1, 0.36, 1] as const

/**
 * স্ক্রল করলে হালকা ফেড-ইন ও উপরে ওঠার অ্যানিমেশন র‍্যাপার (Client Component)।
 * পুরো সেকশনগুলোকে SEO-বান্ধব Server Component হিসেবে রেখে শুধু অ্যানিমেশনের অংশটুকু
 * এখানে আলাদা রাখা হয়েছে। `reducedMotion="user"` থাকায় অ্যাক্সেসিবিলিটি নিরাপদ।
 */
export function RevealOnScroll({
  children,
  delay = 0,
  className,
}: RevealOnScrollProps) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={{ duration: 0.5, delay, ease: REVEAL_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    </MotionConfig>
  )
}
