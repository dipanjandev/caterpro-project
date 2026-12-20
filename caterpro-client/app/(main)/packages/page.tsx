import type { Metadata } from "next"
import Link from "next/link"
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  UtensilsCrossed,
} from "lucide-react"

import { PackageCard } from "@/components/packages/PackageCard"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { ApiResponse, PaginationMeta } from "@/types/api.types"
import type { CateringPackage } from "@/types/package.types"

export const metadata: Metadata = {
  title: "Catering Packages | CaterPro",
  description:
    "Browse curated wedding, corporate, and private event catering packages with fixed per-person pricing.",
}

// ৩-কলামের ডেস্কটপ গ্রিডে সমানভাবে বসানোর জন্য প্রতি পেজে ৯টি প্যাকেজ দেখানো হয়
const PACKAGES_PER_PAGE = 9

// ব্যাকএন্ড API-এর বেস URL (পাবলিক ভ্যারিয়েবল, কোনো সিক্রেট এখানে থাকে না)
const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

interface PackagesPageProps {
  searchParams: Promise<{
    page?: string | string[]
  }>
}

interface PackagesFetchResult {
  packages: CateringPackage[]
  meta: PaginationMeta | null
  errorMessage: string | null
}

/**
 * URL-এর page কুয়েরি প্যারামিটার নিরাপদ ধনাত্মক পূর্ণসংখ্যায় রূপান্তর করে।
 * ভুল মান এলে (যেমন ?page=abc বা ?page=-2) ডিফল্টভাবে 1 রিটার্ন করে।
 */
function parsePageParam(rawPage?: string | string[]): number {
  const value = Array.isArray(rawPage) ? rawPage[0] : rawPage
  if (!value) return 1

  const parsed = Number.parseInt(value, 10)
  if (Number.isNaN(parsed) || parsed < 1) return 1

  return parsed
}

/**
 * সার্ভার সাইড থেকে GET /api/v1/packages কল করে পাবলিক প্যাকেজ তালিকা আনে।
 * সার্ভার বন্ধ থাকলে বা এরর এলে পুরো পেজ ক্র্যাশ না করে নিরাপদ এরর মেসেজ রিটার্ন করে।
 */
async function fetchPublicPackages(page: number): Promise<PackagesFetchResult> {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(PACKAGES_PER_PAGE),
  })

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/packages?${query.toString()}`,
      {
        // নতুন যোগ হওয়া বা আপডেট হওয়া প্যাকেজ সাথে সাথে দেখাতে ক্যাশ বন্ধ রাখা হয়েছে
        cache: "no-store",
      }
    )

    const payload = (await response.json()) as ApiResponse<CateringPackage[]>

    if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
      return {
        packages: [],
        meta: null,
        errorMessage:
          payload.message || "Unable to load catering packages right now.",
      }
    }

    return {
      packages: payload.data,
      meta: payload.meta ?? null,
      errorMessage: null,
    }
  } catch {
    return {
      packages: [],
      meta: null,
      errorMessage:
        "Could not connect to the catering server. Please make sure the backend is running and try again.",
    }
  }
}

/**
 * পাবলিক ক্যাটারিং প্যাকেজ লিস্ট পেজ (`/packages`)।
 * এটি একটি Server Component — SEO-বান্ধব রেন্ডারিংয়ের জন্য সার্ভারেই ডেটা এনে
 * সমান উচ্চতার `PackageCard` গ্রিড এবং Prev/Next পেজিনেশন দেখায়।
 */
export default async function PackagesPage({
  searchParams,
}: PackagesPageProps) {
  const resolvedParams = await searchParams
  const currentPage = parsePageParam(resolvedParams.page)
  const { packages, meta, errorMessage } =
    await fetchPublicPackages(currentPage)

  const totalPackages = meta?.total ?? packages.length
  const totalPages = meta?.totalPages ?? 1
  const hasPrevPage = currentPage > 1
  const hasNextPage = currentPage < totalPages

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      {/* পেজ হেডার ও মোট প্যাকেজ সারসংক্ষেপ */}
      <div className="mb-8 flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-widest text-gold uppercase">
            Curated Menus
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Catering Packages
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Explore fixed per-person catering packages with embedded menus. No
            negotiation—pay in full after your event is completed.
          </p>
        </div>

        {!errorMessage && totalPackages > 0 && (
          <p className="shrink-0 text-sm text-muted-foreground tabular-nums">
            Showing{" "}
            <span className="font-semibold text-foreground">
              {packages.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-foreground">
              {totalPackages}
            </span>{" "}
            {totalPackages === 1 ? "package" : "packages"}
          </p>
        )}
      </div>

      {/* এরর স্টেট: ব্যাকএন্ড বন্ধ থাকলে বা API ফেইল করলে */}
      {errorMessage ? (
        <Card className="mx-auto max-w-lg rounded-xl bg-card py-10 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-4 px-6">
            <div className="flex size-12 items-center justify-center rounded-full bg-rose-100 text-rose-700">
              <AlertCircle className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Failed to Load Packages
              </h2>
              <p className="text-sm text-muted-foreground">{errorMessage}</p>
            </div>
            <Link
              href="/packages"
              className={cn(
                buttonVariants({ variant: "default" }),
                "h-9 rounded-lg px-5 text-sm font-medium hover:bg-primary-hover"
              )}
            >
              Try Again
            </Link>
          </CardContent>
        </Card>
      ) : packages.length === 0 ? (
        /* খালি স্টেট: কোনো প্যাকেজ না থাকলে বা ভুল পেজ নম্বরে চলে গেলে */
        <Card className="mx-auto max-w-lg rounded-xl bg-card py-12 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-4 px-6">
            <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <UtensilsCrossed className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                {currentPage > 1
                  ? "No Packages on This Page"
                  : "No Packages Available Yet"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {currentPage > 1
                  ? "The page you requested has no catering packages. Return to the first page to browse available menus."
                  : "New catering packages are being curated right now. Please check back soon."}
              </p>
            </div>
            <Link
              href={currentPage > 1 ? "/packages" : "/"}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-9 rounded-lg px-5 text-sm font-medium"
              )}
            >
              {currentPage > 1 ? "Back to Page 1" : "Back to Home"}
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* রেসপন্সিভ প্যাকেজ গ্রিড (মোবাইলে ১, ট্যাবলেটে ২, ডেস্কটপে ৩ কলাম) */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <PackageCard key={pkg._id} pkg={pkg} />
            ))}
          </div>

          {/* Prev / Next পেজিনেশন (একাধিক পেজ থাকলেই শুধু দেখাবে) */}
          {totalPages > 1 && (
            <nav
              aria-label="Packages pagination"
              className="mt-10 flex flex-wrap items-center justify-center gap-3"
            >
              {hasPrevPage ? (
                <Link
                  href={`/packages?page=${currentPage - 1}`}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-9 rounded-lg px-4 text-sm font-medium"
                  )}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Previous
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "pointer-events-none h-9 rounded-lg px-4 text-sm font-medium opacity-50"
                  )}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Previous
                </span>
              )}

              <span className="px-3 text-sm font-medium text-muted-foreground tabular-nums">
                Page{" "}
                <span className="font-semibold text-foreground">
                  {currentPage}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-foreground">
                  {totalPages}
                </span>
              </span>

              {hasNextPage ? (
                <Link
                  href={`/packages?page=${currentPage + 1}`}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-9 rounded-lg px-4 text-sm font-medium"
                  )}
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "pointer-events-none h-9 rounded-lg px-4 text-sm font-medium opacity-50"
                  )}
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden="true" />
                </span>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  )
}
