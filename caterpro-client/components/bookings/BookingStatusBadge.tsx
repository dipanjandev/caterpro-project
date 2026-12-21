import { Flag } from "lucide-react"

import { cn } from "@/lib/utils"
import type { BookingStatus, PaymentStatus } from "@/types/booking.types"

// প্রতিটি বুকিং স্ট্যাটাসের জন্য সামঞ্জস্যপূর্ণ Light Mode ব্যাজ কালার
const BOOKING_STATUS_STYLES: Record<BookingStatus, string> = {
  Pending: "bg-amber-50 text-amber-800 ring-amber-200",
  Confirmed: "bg-sky-50 text-sky-800 ring-sky-200",
  Preparation: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  "In Progress": "bg-violet-50 text-violet-800 ring-violet-200",
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  Cancelled: "bg-stone-100 text-stone-700 ring-stone-200",
}

// প্রতিটি পেমেন্ট স্ট্যাটাসের জন্য সামঞ্জস্যপূর্ণ Light Mode ব্যাজ কালার
const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  Unpaid: "bg-stone-100 text-stone-700 ring-stone-200",
  Pending: "bg-amber-50 text-amber-800 ring-amber-200",
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Failed: "bg-rose-50 text-rose-700 ring-rose-200",
  Refunded: "bg-sky-50 text-sky-800 ring-sky-200",
}

/**
 * ISO তারিখ স্ট্রিংকে মানুষের পাঠযোগ্য ফরম্যাটে (যেমন Jan 15, 2027, 6:00 PM) রূপান্তর করে।
 */
export function formatEventDate(value?: string, includeTime = true): string {
  if (!value) {
    return "—"
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }

  return new Intl.DateTimeFormat(
    "en-US",
    includeTime
      ? {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }
      : {
          month: "short",
          day: "numeric",
          year: "numeric",
        }
  ).format(date)
}

/**
 * টাকার অঙ্ককে BDT (`৳`) ফরম্যাটে সাজিয়ে দেয়।
 */
export function formatBdtAmount(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`
}

/**
 * বুকিং স্ট্যাটাস দেখানোর পুনঃব্যবহারযোগ্য ব্যাজ কম্পোনেন্ট।
 */
export function BookingStatusBadge({
  status,
  className,
}: {
  status: BookingStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1",
        BOOKING_STATUS_STYLES[status],
        className
      )}
    >
      {status}
    </span>
  )
}

/**
 * পেমেন্ট স্ট্যাটাস দেখানোর পুনঃব্যবহারযোগ্য ব্যাজ কম্পোনেন্ট।
 */
export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1",
        PAYMENT_STATUS_STYLES[status],
        className
      )}
    >
      {status}
    </span>
  )
}

/**
 * অ্যাডমিন কর্তৃক ফ্ল্যাগ করা সন্দেহজনক বুকিং চিহ্নিত করার ব্যাজ।
 */
export function FlaggedBookingBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-rose-800 ring-1 ring-rose-300",
        className
      )}
    >
      <Flag className="size-3" aria-hidden="true" />
      Flagged
    </span>
  )
}
