import { HandPlatter } from "lucide-react"

/**
 * অ্যাপ-ব্যাপী ডিফল্ট লোডিং পেজ (Server Component)।
 * যেসব রুটে নিজস্ব `loading.tsx` নেই (যেমন: `/packages`-এর বাইরে অন্য পেজ বা রুট নেভিগেশন),
 * সেগুলোতে ডেটা লোড হওয়ার সময় এই ব্র্যান্ডেড লোডিং স্ক্রিন দেখাবে।
 * সম্পূর্ণ CSS অ্যানিমেশন ব্যবহার করায় কোনো বাড়তি জাভাস্ক্রিপ্ট লোড হয় না এবং
 * `motion-safe:` ক্লাস থাকায় Reduced Motion চালু থাকলে অ্যানিমেশন বন্ধ থাকে।
 */
export default function Loading() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-label="Loading CaterPro"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-12"
    >
      {/* সূক্ষ্ম ডেকোরেটিভ ব্যাকগ্রাউন্ড আভা (404 ও 403 পেজের সাথে সামঞ্জস্যপূর্ণ) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 size-80 rounded-full bg-gold/10 blur-3xl"
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* ঘূর্ণায়মান গোল্ড রিং ও CaterPro আইকন ব্যাজ */}
        <div className="relative flex size-24 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-dashed border-gold/45 motion-safe:animate-[spin_6s_linear_infinite]"
          />
          <span
            aria-hidden="true"
            className="absolute inset-2 rounded-full border border-primary/20"
          />
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm ring-1 ring-gold/40 motion-safe:animate-pulse">
            <HandPlatter className="size-7" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>

        {/* ব্র্যান্ড নাম */}
        <div className="mt-6 flex flex-col items-center leading-none">
          <p className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Cater<span className="text-primary">Pro</span>
          </p>
          <p className="mt-1.5 text-[10px] font-medium tracking-[0.22em] text-gold uppercase">
            Event Catering
          </p>
        </div>

        {/* সূক্ষ্ম লোডিং বার ও টেক্সট */}
        <div
          aria-hidden="true"
          className="mt-6 h-1.5 w-40 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full w-1/2 rounded-full bg-primary/80 motion-safe:animate-[pulse_1.4s_ease-in-out_infinite]" />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Preparing your experience...
        </p>
        <span className="sr-only">Loading page content, please wait.</span>
      </div>
    </main>
  )
}
