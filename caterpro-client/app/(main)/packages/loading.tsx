import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// ডেস্কটপে ২টি সারি পূর্ণ করে দেখানোর জন্য ৬টি স্কেলেটন কার্ড রেন্ডার করা হয়
const SKELETON_CARD_IDS = [1, 2, 3, 4, 5, 6]

/**
 * `/packages` পেজ লোড হওয়ার সময় দেখানোর shadcn/ui স্কেলেটন UI।
 * আসল `PackageCard` গ্রিডের একই লেআউট বজায় রাখে যাতে লোড শেষে পেজ লাফিয়ে না ওঠে।
 */
export default function PackagesLoading() {
  return (
    <section
      aria-label="Loading catering packages"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12"
    >
      {/* পেজ হেডার স্কেলেটন */}
      <div className="mb-8 flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-full max-w-lg" />
        </div>
        <Skeleton className="h-4 w-36" />
      </div>

      {/* প্যাকেজ কার্ড গ্রিড স্কেলেটন */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {SKELETON_CARD_IDS.map((id) => (
          <Card
            key={id}
            className="flex h-full flex-col gap-0 rounded-xl bg-card py-0 shadow-sm ring-1 ring-border"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-t-xl rounded-b-none" />

            <CardContent className="flex flex-1 flex-col gap-3 p-5">
              <Skeleton className="h-6 w-3/4" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
              <div className="mt-auto flex items-center gap-4 pt-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3.5 w-20" />
              </div>
            </CardContent>

            <CardFooter className="flex items-center justify-between gap-3 rounded-b-xl border-t border-border bg-muted/40 px-5 py-4">
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-6 w-20" />
              </div>
              <Skeleton className="h-9 w-28 rounded-lg" />
            </CardFooter>
          </Card>
        ))}
      </div>
    </section>
  )
}
