import Image from "next/image"
import Link from "next/link"
import { Quote, Star } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { Testimonial } from "@/types/review.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

const STAR_VALUES = [1, 2, 3, 4, 5] as const

/**
 * ছবি না থাকলে কাস্টমারের নামের আদ্যক্ষর তৈরি করে।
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
 * সার্ভার সাইড থেকে GET /api/v1/reviews/testimonials কল করে
 * হোম পেজে দেখানোর জন্য ৪ ও ৫ স্টার রেটিংয়ের আসল টেস্টিমোনিয়াল আনে।
 */
async function fetchTestimonials(): Promise<Testimonial[]> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/reviews/testimonials?limit=6`,
      { cache: "no-store" }
    )

    if (!response.ok) {
      return []
    }

    const payload = (await response.json()) as ApiResponse<Testimonial[]>
    if (!payload.success || !Array.isArray(payload.data)) {
      return []
    }

    return payload.data
  } catch {
    return []
  }
}

/**
 * হোম পেজের Testimonials সেকশন (Server Component)।
 * ডাটাবেজের আসল ভেরিফায়েড ৪–৫ স্টার রিভিউ দেখায়; কোনো বানানো/ডামি রিভিউ ব্যবহার করা হয় না।
 */
export async function TestimonialsSection() {
  const testimonials = await fetchTestimonials()

  return (
    <section className="border-t border-border bg-card/50 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
          <p className="text-xs font-semibold tracking-widest text-gold uppercase">
            Client Stories
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Trusted by Event Hosts
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Read verified reviews shared by customers after their completed
            weddings, corporate gatherings, and celebrations.
          </p>
        </div>

        {testimonials.length === 0 ? (
          <Card className="mx-auto max-w-xl rounded-xl bg-card py-10 text-center shadow-sm ring-1 ring-border">
            <CardContent className="space-y-2 px-6">
              <Quote
                className="mx-auto size-8 text-gold/70"
                aria-hidden="true"
              />
              <p className="font-heading text-lg font-semibold text-foreground">
                Verified reviews are on their way
              </p>
              <p className="text-sm text-muted-foreground">
                Customer testimonials appear here automatically once hosts rate
                their completed catering events.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((item) => {
              const hasSafeImage =
                typeof item.customerId.image === "string" &&
                item.customerId.image.startsWith("https://")

              return (
                <Card
                  key={item._id}
                  className="flex h-full flex-col rounded-xl bg-card py-0 shadow-sm ring-1 ring-border transition-shadow hover:shadow-md"
                >
                  <CardContent className="flex h-full flex-col justify-between gap-5 p-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={`Rated ${item.rating} out of 5 stars`}
                        >
                          {STAR_VALUES.map((star) => (
                            <Star
                              key={star}
                              className={cn(
                                "size-4",
                                star <= item.rating
                                  ? "fill-amber-600 text-amber-600"
                                  : "text-border"
                              )}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <Quote
                          className="size-5 text-gold/50"
                          aria-hidden="true"
                        />
                      </div>

                      <p className="line-clamp-5 text-sm leading-relaxed text-muted-foreground">
                        &ldquo;{item.comment}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center gap-3 border-t border-border pt-4">
                      {hasSafeImage && item.customerId.image ? (
                        <div className="relative size-10 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border">
                          <Image
                            src={item.customerId.image}
                            alt={item.customerId.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
                          {getInitials(item.customerId.name)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {item.customerId.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.bookingId?.eventType
                            ? `${item.bookingId.eventType} · `
                            : ""}
                          {item.packageId?._id ? (
                            <Link
                              href={`/packages/${item.packageId._id}`}
                              className="transition-colors hover:text-primary hover:underline"
                            >
                              {item.packageId.name}
                            </Link>
                          ) : (
                            item.packageId?.name
                          )}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
