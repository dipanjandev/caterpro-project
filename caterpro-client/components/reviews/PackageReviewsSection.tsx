import Image from "next/image"
import { MessageSquareQuote, Star } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { PackageReviewsData } from "@/types/review.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

const STAR_VALUES = [1, 2, 3, 4, 5] as const

interface PackageReviewsSectionProps {
  packageId: string
}

/**
 * রিভিউয়ের তারিখকে সহজবোধ্য ইংরেজি ফরম্যাটে দেখায়।
 */
function formatReviewDate(dateString?: string): string {
  if (!dateString) {
    return ""
  }
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) {
    return ""
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date)
}

/**
 * ছবি না থাকলে নামের আদ্যক্ষর দিয়ে ছোট ফলব্যাক অবতার টেক্সট তৈরি করে।
 */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return "C"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

/**
 * সার্ভার সাইড থেকে GET /api/v1/reviews/package/:packageId কল করে
 * প্যাকেজের গড় রেটিং ও রিভিউ তালিকা আনে।
 */
async function fetchPackageReviews(
  packageId: string
): Promise<PackageReviewsData | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/reviews/package/${packageId}?limit=10`,
      { cache: "no-store" }
    )

    if (!response.ok) {
      return null
    }

    const payload = (await response.json()) as ApiResponse<PackageReviewsData>
    if (!payload.success || !payload.data) {
      return null
    }

    return payload.data
  } catch {
    return null
  }
}

/**
 * প্যাকেজ ডিটেইলস পেজে দেখানো গড় রেটিং ও ভেরিফায়েড কাস্টমার রিভিউ সেকশন (Server Component)।
 */
export async function PackageReviewsSection({
  packageId,
}: PackageReviewsSectionProps) {
  const data = await fetchPackageReviews(packageId)

  return (
    <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <MessageSquareQuote
            className="size-5 text-primary"
            aria-hidden="true"
          />
          <CardTitle className="font-heading text-xl font-semibold text-foreground">
            Customer Reviews
          </CardTitle>
        </div>

        {data && data.summary.totalReviews > 0 && (
          <div className="flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 ring-1 ring-amber-200">
            <Star
              className="size-4 fill-amber-600 text-amber-600"
              aria-hidden="true"
            />
            <span className="text-sm font-bold text-gold tabular-nums">
              {data.summary.averageRating.toFixed(1)}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              ({data.summary.totalReviews}{" "}
              {data.summary.totalReviews === 1 ? "review" : "reviews"})
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent className="px-6 py-5">
        {!data ? (
          <p className="text-sm text-muted-foreground">
            Reviews could not be loaded right now. Please try again later.
          </p>
        ) : data.reviews.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-background/60 px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No reviews yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Verified reviews from customers will appear here once an event is
              completed.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.reviews.map((review) => {
              const hasSafeImage =
                typeof review.customerId.image === "string" &&
                review.customerId.image.startsWith("https://")
              const formattedDate = formatReviewDate(review.createdAt)

              return (
                <article
                  key={review._id}
                  className="space-y-3 rounded-lg border border-border bg-background/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {hasSafeImage && review.customerId.image ? (
                        <div className="relative size-9 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border">
                          <Image
                            src={review.customerId.image}
                            alt={review.customerId.name}
                            fill
                            sizes="36px"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
                          {getInitials(review.customerId.name)}
                        </div>
                      )}

                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {review.customerId.name}
                        </p>
                        {formattedDate && (
                          <p className="text-xs text-muted-foreground">
                            {formattedDate}
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`Rated ${review.rating} out of 5 stars`}
                    >
                      {STAR_VALUES.map((star) => (
                        <Star
                          key={star}
                          className={cn(
                            "size-4",
                            star <= review.rating
                              ? "fill-amber-600 text-amber-600"
                              : "text-border"
                          )}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                    {review.comment}
                  </p>
                </article>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
