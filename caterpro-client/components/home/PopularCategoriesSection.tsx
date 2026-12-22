import Image from "next/image"
import Link from "next/link"
import { ArrowRight, UtensilsCrossed } from "lucide-react"

import { RevealOnScroll } from "@/components/home/RevealOnScroll"
import { Card, CardContent } from "@/components/ui/card"
import type { ApiResponse } from "@/types/api.types"
import type { Category } from "@/types/category.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

const MAX_DISPLAY_CATEGORIES = 8

/**
 * সার্ভার সাইড থেকে GET /api/v1/categories কল করে অ্যাক্টিভ ক্যাটাগরি আনে।
 */
async function fetchActiveCategories(): Promise<Category[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/categories`, {
      cache: "no-store",
    })

    if (!response.ok) {
      return []
    }

    const payload = (await response.json()) as ApiResponse<Category[]>
    if (!payload.success || !Array.isArray(payload.data)) {
      return []
    }

    return payload.data.slice(0, MAX_DISPLAY_CATEGORIES)
  } catch {
    return []
  }
}

/**
 * হোম পেজের Popular Categories সেকশন (Server Component)।
 * ডাটাবেজের আসল অ্যাক্টিভ ক্যাটাগরিগুলো দেখায় এবং প্রতিটি কার্ড সরাসরি
 * সংশ্লিষ্ট ফিল্টারসহ `/packages?category=...` লিংকে নিয়ে যায়।
 */
export async function PopularCategoriesSection() {
  const categories = await fetchActiveCategories()

  return (
    <section className="border-t border-border bg-background py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold tracking-widest text-gold uppercase">
                Browse By Occasion
              </p>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Popular Categories
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                From grand weddings and corporate seminars to intimate family
                feasts, jump straight into the occasion you are planning.
              </p>
            </div>

            <Link
              href="/packages"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary-hover"
            >
              Explore All Packages
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </RevealOnScroll>

        {categories.length === 0 ? (
          <Card className="mx-auto max-w-xl rounded-xl bg-card py-10 text-center shadow-sm ring-1 ring-border">
            <CardContent className="space-y-2 px-6">
              <UtensilsCrossed
                className="mx-auto size-8 text-gold/70"
                aria-hidden="true"
              />
              <p className="font-heading text-lg font-semibold text-foreground">
                Categories are updating
              </p>
              <p className="text-sm text-muted-foreground">
                Event categories will appear here once published by the platform
                administrator.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category, index) => {
              const hasSafeImage =
                typeof category.image === "string" &&
                category.image.startsWith("https://")

              return (
                <RevealOnScroll
                  key={category._id}
                  delay={Math.min(index * 0.04, 0.24)}
                  className="h-full"
                >
                  <Link
                    href={`/packages?category=${encodeURIComponent(category._id)}`}
                    className="group block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Card className="h-full overflow-hidden rounded-xl bg-card py-0 shadow-sm ring-1 ring-border transition-shadow duration-200 hover:shadow-md">
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                        {hasSafeImage && category.image ? (
                          <>
                            <Image
                              src={category.image}
                              alt={category.name}
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-linear-to-t from-stone-950/75 via-stone-950/25 to-transparent"
                            />
                            <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2">
                              <h3 className="line-clamp-1 font-heading text-lg font-semibold text-white">
                                {category.name}
                              </h3>
                              <ArrowRight
                                className="size-4 shrink-0 text-amber-200 transition-transform duration-200 group-hover:translate-x-0.5"
                                aria-hidden="true"
                              />
                            </div>
                          </>
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center gap-2 bg-accent/60 p-4 text-center">
                            <UtensilsCrossed
                              className="size-6 text-primary"
                              aria-hidden="true"
                            />
                            <h3 className="line-clamp-1 font-heading text-base font-semibold text-foreground">
                              {category.name}
                            </h3>
                          </div>
                        )}
                      </div>

                      {category.description ? (
                        <CardContent className="px-4 py-3">
                          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {category.description}
                          </p>
                        </CardContent>
                      ) : null}
                    </Card>
                  </Link>
                </RevealOnScroll>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
