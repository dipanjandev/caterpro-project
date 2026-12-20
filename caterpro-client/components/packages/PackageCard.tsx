import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Sparkles, Users, UtensilsCrossed } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { CateringPackage } from "@/types/package.types"

interface PackageCardProps {
  pkg: CateringPackage
}

/**
 * পাবলিক গ্রিড লেআউটে দেখানোর জন্য পুনঃব্যবহারযোগ্য ক্যাটারিং প্যাকেজ কার্ড।
 * এটি একটি Server Component — অযথা ক্লায়েন্ট জাভাস্ক্রিপ্ট না পাঠিয়ে
 * সমান উচ্চতার কার্ড (h-full flex flex-col + mt-auto) নিশ্চিত করে।
 */
export function PackageCard({ pkg }: PackageCardProps) {
  const formattedPrice = pkg.pricePerPerson.toLocaleString("en-US")
  const menuCount = pkg.menuItems.length

  return (
    <Card className="group h-full flex flex-col gap-0 rounded-xl bg-card py-0 shadow-sm ring-1 ring-border transition-shadow duration-200 hover:shadow-md">
      {/* সমান অনুপাতের (16:10) কভার ইমেজ ও ক্যাটাগরি/ফিচার্ড ব্যাজ */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-xl bg-muted">
        <Image
          src={pkg.image}
          alt={pkg.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />

        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="inline-flex max-w-[70%] items-center truncate rounded-full bg-card/95 px-3 py-1 text-xs font-medium text-primary shadow-sm backdrop-blur-xs">
            {pkg.categoryId.name}
          </span>

          {pkg.isFeatured && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-xs font-medium text-gold-foreground shadow-sm">
              <Sparkles className="size-3" aria-hidden="true" />
              Featured
            </span>
          )}
        </div>
      </div>

      {/* কার্ডের মূল তথ্য: শিরোনাম, সংক্ষিপ্ত বিবরণ ও প্রয়োজনীয় মেটা তথ্য */}
      <CardContent className="flex flex-1 flex-col gap-3 p-5">
        <div className="space-y-1.5">
          <h3 className="line-clamp-1 font-heading text-xl font-semibold text-foreground">
            {pkg.name}
          </h3>
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {pkg.description}
          </p>
        </div>

        {/* অতিথি সংখ্যা ও এম্বেডেড মেনু আইটেম সংখ্যা */}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5 text-primary" aria-hidden="true" />
            Min {pkg.minGuestCount} guests
          </span>
          <span className="inline-flex items-center gap-1.5">
            <UtensilsCrossed
              className="size-3.5 text-gold"
              aria-hidden="true"
            />
            {menuCount} {menuCount === 1 ? "dish" : "dishes"}
          </span>
        </div>
      </CardContent>

      {/* নিচের প্রাইস ও বিস্তারিত পেজে যাওয়ার অ্যাকশন বাটন */}
      <CardFooter className="flex items-center justify-between gap-3 rounded-b-xl border-t border-border bg-muted/40 px-5 py-4">
        <div className="flex flex-col">
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Price per person
          </span>
          <span className="text-lg font-bold text-gold tabular-nums">
            ৳{formattedPrice}
          </span>
        </div>

        <Link
          href={`/packages/${pkg._id}`}
          className={cn(
            buttonVariants({ variant: "default" }),
            "h-9 shrink-0 rounded-lg px-4 text-sm font-medium shadow-sm hover:bg-primary-hover"
          )}
        >
          View Details
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </CardFooter>
    </Card>
  )
}
