import { cache } from "react"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Info,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react"

import { PackageBookingForm } from "@/components/packages/PackageBookingForm"
import { PackageReviewsSection } from "@/components/reviews/PackageReviewsSection"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { CateringPackage, MenuItem } from "@/types/package.types"

// MongoDB-এর ২৪ অক্ষরের বৈধ ObjectId যাচাই করার রেজেক্স
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

// ব্যাকএন্ড API-এর বেস URL (পাবলিক ভ্যারিয়েবল, কোনো সিক্রেট এখানে থাকে না)
const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

interface PackageDetailsPageProps {
  params: Promise<{
    id: string
  }>
}

type PackageFetchResult =
  | { status: "found"; pkg: CateringPackage }
  | { status: "not_found" }
  | { status: "error"; message: string }

interface GroupedMenuCategory {
  category: string
  items: MenuItem[]
}

/**
 * এম্বেডেড মেনু আইটেমগুলোকে `foodCategory` অনুযায়ী গ্রুপ করে সাজায়,
 * যাতে কাস্টমার স্টার্টার, মেইন কোর্স বা ডেজার্ট আলাদাভাবে সহজে দেখতে পারে।
 */
function groupMenuItemsByCategory(
  menuItems: MenuItem[]
): GroupedMenuCategory[] {
  const categoryMap = new Map<string, MenuItem[]>()

  for (const item of menuItems) {
    const label = item.foodCategory.trim() || "Other Items"
    const existing = categoryMap.get(label)
    if (existing) {
      existing.push(item)
    } else {
      categoryMap.set(label, [item])
    }
  }

  return Array.from(categoryMap.entries()).map(([category, items]) => ({
    category,
    items,
  }))
}

/**
 * সার্ভার সাইড থেকে GET /api/v1/packages/:id কল করে একটি প্যাকেজের বিস্তারিত ডেটা আনে।
 * React-এর `cache()` ব্যবহার করায় একই রেন্ডারে `generateMetadata` ও পেজ কম্পোনেন্ট
 * দুইবার API কল না করে একটিই রেসপন্স শেয়ার করে।
 */
const fetchPublicPackageById = cache(
  async (id: string): Promise<PackageFetchResult> => {
    if (!OBJECT_ID_REGEX.test(id)) {
      return { status: "not_found" }
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/packages/${id}`, {
        // আপডেট বা আর্কাইভ হওয়া তথ্য সাথে সাথে প্রতিফলিত করতে ক্যাশ বন্ধ রাখা হয়েছে
        cache: "no-store",
      })

      if (response.status === 400 || response.status === 404) {
        return { status: "not_found" }
      }

      const payload = (await response.json()) as ApiResponse<CateringPackage>

      if (!response.ok || !payload.success || !payload.data) {
        return {
          status: "error",
          message:
            payload.message ||
            "Unable to load this catering package right now.",
        }
      }

      return { status: "found", pkg: payload.data }
    } catch {
      return {
        status: "error",
        message:
          "Could not connect to the catering server. Please make sure the backend is running and try again.",
      }
    }
  }
)

/**
 * ডায়নামিক SEO মেটাডেটা: প্রতিটি প্যাকেজের নাম ও বিবরণ অনুযায়ী পেজের টাইটেল তৈরি করে।
 */
export async function generateMetadata({
  params,
}: PackageDetailsPageProps): Promise<Metadata> {
  const { id } = await params
  const result = await fetchPublicPackageById(id)

  if (result.status !== "found") {
    return {
      title: "Package Not Found | CaterPro",
      description: "The requested catering package could not be found.",
    }
  }

  return {
    title: `${result.pkg.name} | CaterPro`,
    description: result.pkg.description.slice(0, 155),
  }
}

/**
 * ডায়নামিক পাবলিক প্যাকেজ ডিটেইলস পেজ (`/packages/[id]`)।
 * এটি একটি Server Component — কভার ছবি, পুরো বিবরণ, ফিক্সড প্রাইস সারসংক্ষেপ এবং
 * প্যাকেজের ভেতরে এম্বেডেড মেনু আইটেমগুলো ক্যাটাগরি অনুযায়ী দেখায়।
 */
export default async function PackageDetailsPage({
  params,
}: PackageDetailsPageProps) {
  const { id } = await params
  const result = await fetchPublicPackageById(id)

  if (result.status === "not_found") {
    notFound()
  }

  if (result.status === "error") {
    return (
      <section className="mx-auto max-w-7xl px-4 pt-28 pb-12 sm:px-6 lg:px-8">
        <Link
          href="/packages"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Packages
        </Link>

        <Card className="mx-auto max-w-lg rounded-xl bg-card py-10 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-4 px-6">
            <div className="flex size-12 items-center justify-center rounded-full bg-rose-100 text-rose-700">
              <AlertCircle className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-heading text-2xl font-semibold text-foreground">
                Failed to Load Package
              </h1>
              <p className="text-sm text-muted-foreground">{result.message}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href={`/packages/${id}`}
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-9 rounded-lg px-5 text-sm font-medium hover:bg-primary-hover"
                )}
              >
                Try Again
              </Link>
              <Link
                href="/packages"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-9 rounded-lg px-5 text-sm font-medium"
                )}
              >
                Browse Packages
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    )
  }

  const { pkg } = result
  const formattedPrice = pkg.pricePerPerson.toLocaleString("en-US")
  const minimumOrderPreview = (
    pkg.pricePerPerson * pkg.minGuestCount
  ).toLocaleString("en-US")
  const menuCount = pkg.menuItems.length
  const groupedMenus = groupMenuItemsByCategory(pkg.menuItems)
  const manager = pkg.manager
  // ম্যানেজারের বিজনেস ছবি থাকলে সেটি, না হলে প্রোফাইল ছবি (শুধু নিরাপদ https:// URL)
  const managerDisplayImage =
    manager?.businessImage?.startsWith("https://")
      ? manager.businessImage
      : manager?.image?.startsWith("https://")
        ? manager.image
        : null
  const managerHeading = manager?.businessName?.trim() || manager?.name || ""

  return (
    <section className="mx-auto max-w-7xl px-4 pt-28 pb-8 sm:px-6 lg:px-8 lg:pt-32 lg:pb-12">
      {/* প্যাকেজ তালিকায় ফিরে যাওয়ার লিংক */}
      <Link
        href="/packages"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Packages
      </Link>

      {/* প্রধান ২-কলাম লেআউট: বামে বিস্তারিত ও মেনু, ডানে স্টিকি প্রাইস ও বুকিং কার্ড */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-8">
          {/* কভার ইমেজ ও ক্যাটাগরি/ফিচার্ড ব্যাজ */}
          <div className="relative aspect-16/10 w-full overflow-hidden rounded-xl border border-border bg-muted shadow-sm">
            <Image
              src={pkg.image}
              alt={pkg.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 66vw"
              className="object-cover"
            />

            <div className="absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-card/95 px-3.5 py-1 text-xs font-medium text-primary shadow-sm backdrop-blur-xs">
                {pkg.categoryId.name}
              </span>

              {pkg.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-xs font-medium text-gold-foreground shadow-sm">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  Featured Package
                </span>
              )}
            </div>
          </div>

          {/* শিরোনাম ও মূল মেটা তথ্য */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                Available for Booking
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-muted-foreground">
                <Users className="size-3.5 text-primary" aria-hidden="true" />
                Minimum {pkg.minGuestCount} guests
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-muted-foreground">
                <UtensilsCrossed
                  className="size-3.5 text-gold"
                  aria-hidden="true"
                />
                {menuCount} {menuCount === 1 ? "dish" : "dishes"} included
              </span>
            </div>

            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {pkg.name}
            </h1>
          </div>

          {/* বিস্তারিত বিবরণ কার্ড */}
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardHeader className="border-b border-border px-6 py-4">
              <CardTitle className="font-heading text-xl font-semibold text-foreground">
                About This Package
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6 py-5">
              <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground sm:text-base">
                {pkg.description}
              </p>
            </CardContent>
          </Card>

          {/* এম্বেডেড মেনু আইটেম (আলাদা /menus রুট নয় — প্যাকেজের ভেতর থেকেই প্রদর্শিত) */}
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border px-6 py-4">
              <div className="flex items-center gap-2">
                <UtensilsCrossed
                  className="size-5 text-primary"
                  aria-hidden="true"
                />
                <CardTitle className="font-heading text-xl font-semibold text-foreground">
                  Included Menu
                </CardTitle>
              </div>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {menuCount} {menuCount === 1 ? "item" : "items"}
              </span>
            </CardHeader>

            <CardContent className="space-y-6 px-6 py-5">
              {groupedMenus.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Menu items for this package have not been listed yet.
                </p>
              ) : (
                groupedMenus.map((group) => (
                  <div key={group.category} className="space-y-3">
                    <h2 className="text-xs font-semibold tracking-widest text-gold uppercase">
                      {group.category}
                    </h2>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {group.items.map((item, index) => (
                        <div
                          key={
                            item._id ??
                            `${group.category}-${item.name}-${index}`
                          }
                          className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-3.5"
                        >
                          {item.image ? (
                            <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                              <Image
                                src={item.image}
                                alt={item.name}
                                fill
                                sizes="64px"
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                              <UtensilsCrossed
                                className="size-5"
                                aria-hidden="true"
                              />
                            </div>
                          )}

                          <div className="min-w-0 space-y-1">
                            <h3 className="text-sm font-semibold text-foreground">
                              {item.name}
                            </h3>
                            {item.description && (
                              <p className="text-xs leading-relaxed text-muted-foreground">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* অতিরিক্ত তথ্য (যদি ম্যানেজার যোগ করে থাকেন) */}
          {pkg.additionalInfo && (
            <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
              <CardHeader className="flex flex-row items-center gap-2 border-b border-border px-6 py-4">
                <Info className="size-5 text-gold" aria-hidden="true" />
                <CardTitle className="font-heading text-xl font-semibold text-foreground">
                  Additional Information
                </CardTitle>
              </CardHeader>
              <CardContent className="px-6 py-5">
                <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                  {pkg.additionalInfo}
                </p>
              </CardContent>
            </Card>
          )}
          {/* ক্যাটারিং ম্যানেজার / পার্টনার পরিচিতি (শুধু নিরাপদ পাবলিক তথ্য) */}
          {manager && (
            <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
              <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border px-6 py-4">
                <div className="flex items-center gap-2">
                  <Store className="size-5 text-primary" aria-hidden="true" />
                  <CardTitle className="font-heading text-xl font-semibold text-foreground">
                    Catered By
                  </CardTitle>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Active Partner
                </span>
              </CardHeader>

              <CardContent className="px-6 py-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {managerDisplayImage ? (
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border">
                      <Image
                        src={managerDisplayImage}
                        alt={managerHeading}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-accent text-primary ring-1 ring-primary/15">
                      <Store
                        className="size-7"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="space-y-0.5">
                      <h3 className="font-heading text-lg font-semibold text-foreground">
                        {managerHeading}
                      </h3>
                      {manager.businessName?.trim() && (
                        <p className="text-xs text-muted-foreground">
                          Managed by{" "}
                          <span className="font-medium text-foreground">
                            {manager.name}
                          </span>
                        </p>
                      )}
                    </div>

                    {manager.businessDescription?.trim() && (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {manager.businessDescription}
                      </p>
                    )}

                    {manager.address?.trim() && (
                      <p className="inline-flex items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
                        <MapPin
                          className="size-3.5 shrink-0 text-gold"
                          aria-hidden="true"
                        />
                        <span>{manager.address}</span>
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          {/* ভেরিফায়েড কাস্টমার রিভিউ ও গড় রেটিং সেকশন */}
          <PackageReviewsSection packageId={pkg._id} />
        </div>

        {/* ডান পাশের স্টিকি প্রাইস ও বুকিং সারসংক্ষেপ কার্ড */}
        <aside className="lg:sticky lg:top-24 lg:col-span-4">
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardContent className="space-y-5 p-6">
              <div className="space-y-1">
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  Fixed Price Per Person
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-gold tabular-nums">
                    ৳{formattedPrice}
                  </span>
                  <span className="text-sm text-muted-foreground">/ guest</span>
                </div>
              </div>

              <Separator />

              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Category</dt>
                  <dd className="font-medium text-foreground">
                    {pkg.categoryId.name}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Minimum Guests</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {pkg.minGuestCount} guests
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Estimated Min Order</dt>
                  <dd className="font-semibold text-foreground tabular-nums">
                    ৳{minimumOrderPreview}
                  </dd>
                </div>
              </dl>

              <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                Illustrative preview only. Final total amount is always
                calculated securely on the server during booking.
              </p>

              <ul className="space-y-2.5 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    No negotiation — transparent fixed per-person rate.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    Single full payment strictly after service completion.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    All listed menu dishes are included in this package.
                  </span>
                </li>
              </ul>

              {/* ইন্টারঅ্যাক্টিভ বুকিং ফর্ম (কাস্টমার ও অন্যের প্যাকেজ বুক করতে চাওয়া ম্যানেজারের জন্য) */}
              <PackageBookingForm
                packageId={pkg._id}
                packageManagerId={pkg.managerId}
                pricePerPerson={pkg.pricePerPerson}
                minGuestCount={pkg.minGuestCount}
              />

              <Separator />

              <Link
                href="/packages"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-9 w-full rounded-lg text-sm font-medium"
                )}
              >
                Browse Other Packages
              </Link>
            </CardContent>
          </Card>
        </aside>
      </div>
    </section>
  )
}
