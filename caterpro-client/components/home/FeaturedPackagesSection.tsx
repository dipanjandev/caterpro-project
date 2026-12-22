import Link from "next/link"
import { ArrowRight, UtensilsCrossed } from "lucide-react"

import { RevealOnScroll } from "@/components/home/RevealOnScroll"
import { PackageCard } from "@/components/packages/PackageCard"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { CateringPackage } from "@/types/package.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

interface FeaturedPackagesResult {
  packages: CateringPackage[]
  isFallbackLatest: boolean
}

/**
 * সার্ভার সাইড থেকে ফিচার্ড প্যাকেজ আনে।
 * কোনো প্যাকেজ এখনো `isFeatured` মার্ক করা না থাকলে খালি দেখানোর বদলে
 * ডাটাবেজের আসল সাম্প্রতিক অ্যাক্টিভ প্যাকেজগুলো দেখায় (কোনো ডামি ডেটা নয়)।
 */
async function fetchFeaturedPackages(): Promise<FeaturedPackagesResult> {
  try {
    const featuredResponse = await fetch(
      `${API_BASE_URL}/api/v1/packages?featured=true&limit=6`,
      { cache: "no-store" }
    )

    if (featuredResponse.ok) {
      const payload = (await featuredResponse.json()) as ApiResponse<
        CateringPackage[]
      >
      if (
        payload.success &&
        Array.isArray(payload.data) &&
        payload.data.length > 0
      ) {
        return { packages: payload.data, isFallbackLatest: false }
      }
    }

    const latestResponse = await fetch(
      `${API_BASE_URL}/api/v1/packages?limit=6`,
      { cache: "no-store" }
    )

    if (!latestResponse.ok) {
      return { packages: [], isFallbackLatest: false }
    }

    const latestPayload = (await latestResponse.json()) as ApiResponse<
      CateringPackage[]
    >
    if (!latestPayload.success || !Array.isArray(latestPayload.data)) {
      return { packages: [], isFallbackLatest: false }
    }

    return { packages: latestPayload.data, isFallbackLatest: true }
  } catch {
    return { packages: [], isFallbackLatest: false }
  }
}

/**
 * হোম পেজের Featured Packages সেকশন (Server Component)।
 * `/packages` পেজের একই `PackageCard` পুনর্ব্যবহার করে সমান উচ্চতার কার্ড গ্রিড দেখায়।
 */
export async function FeaturedPackagesSection() {
  const { packages, isFallbackLatest } = await fetchFeaturedPackages()

  return (
    <section className="bg-background py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealOnScroll>
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold tracking-widest text-gold uppercase">
                {isFallbackLatest ? "Curated Menus" : "Handpicked Highlights"}
              </p>
              <h2 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Featured Packages
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {isFallbackLatest
                  ? "Explore our latest active catering packages with fixed per-person pricing and full embedded menus."
                  : "Discover admin-featured catering packages chosen for memorable weddings, corporate gatherings, and celebrations."}
              </p>
            </div>

            <Link
              href="/packages"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-10 shrink-0 self-start rounded-lg px-5 text-sm font-medium hover:bg-secondary sm:self-auto"
              )}
            >
              View All Packages
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </RevealOnScroll>

        {packages.length === 0 ? (
          <Card className="mx-auto max-w-xl rounded-xl bg-card py-10 text-center shadow-sm ring-1 ring-border">
            <CardContent className="space-y-3 px-6">
              <UtensilsCrossed
                className="mx-auto size-8 text-gold/70"
                aria-hidden="true"
              />
              <p className="font-heading text-lg font-semibold text-foreground">
                New packages are being prepared
              </p>
              <p className="text-sm text-muted-foreground">
                Active catering packages will appear here as soon as our
                verified managers publish them.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg, index) => (
              <RevealOnScroll
                key={pkg._id}
                delay={Math.min(index * 0.06, 0.24)}
                className="h-full"
              >
                <PackageCard pkg={pkg} />
              </RevealOnScroll>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
