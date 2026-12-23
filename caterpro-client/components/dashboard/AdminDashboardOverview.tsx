"use client"

import { authFetch } from "@/lib/api-auth"
import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  Flag,
  FolderKanban,
  PackageOpen,
  RefreshCw,
  ShieldCheck,
  Store,
  Users,
  Wallet,
} from "lucide-react"

import { formatBdtAmount } from "@/components/bookings/BookingStatusBadge"
import {
  BookingStatusBarChart,
  MonthlyRevenueTrendsChart,
} from "@/components/dashboard/AnalyticsCharts"
import { DashboardStatCard } from "@/components/dashboard/DashboardStatCard"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { AdminAnalyticsData } from "@/types/analytics.types"
import type { ApiResponse } from "@/types/api.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

type MonthRange = 6 | 12

/**
 * JSON রেসপন্স নিরাপদভাবে পার্স করে, যাতে নন-JSON এররে UI ক্র্যাশ না করে।
 */
async function safeParseJson<T>(
  response: Response
): Promise<ApiResponse<T> | null> {
  try {
    return (await response.json()) as ApiResponse<T>
  } catch {
    return null
  }
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের লোডিং স্কেলিটন।
 */
function AdminOverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-88 rounded-xl lg:col-span-7" />
        <Skeleton className="h-88 rounded-xl lg:col-span-5" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  )
}

/**
 * অ্যাডমিন ড্যাশবোর্ড ওভারভিউ (`/dashboard/admin`):
 * `/api/v1/analytics/admin` থেকে পুরো প্ল্যাটফর্মের KPI, মাসিক আয়/বুকিং ট্রেন্ড,
 * বুকিং স্ট্যাটাস বিতরণ, টপ প্যাকেজ এবং মডারেশন শর্টকাট দেখায়।
 */
export function AdminDashboardOverview() {
  const [months, setMonths] = useState<MonthRange>(6)
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  useEffect(() => {
    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsLoading(true)
        setErrorMessage(null)
      }
    })

    authFetch(`${API_BASE_URL}/api/v1/analytics/admin?months=${months}`, {
      cache: "no-store",
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await safeParseJson<AdminAnalyticsData>(response)
        if (!response.ok || !payload?.success || !payload.data) {
          throw new Error(
            payload?.message ?? "Failed to load platform analytics."
          )
        }
        if (!controller.signal.aborted) {
          setAnalytics(payload.data)
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Failed to load platform analytics."
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelAnimationFrame(frameId)
      controller.abort()
    }
  }, [months, reloadTick])

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Admin Platform Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitor users, packages, bookings, revenue trends, and flagged items
            across CaterPro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
            {([6, 12] as const).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setMonths(range)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  months === range
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {range}M
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadTick((prev) => prev + 1)}
            disabled={isLoading}
            className="rounded-lg"
          >
            <RefreshCw className={cn("size-4", isLoading && "animate-spin")} />
            Refresh
          </Button>
          <Link
            href="/dashboard/admin/bookings"
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "rounded-lg"
            )}
          >
            Monitor Bookings
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <AdminOverviewSkeleton />
      ) : errorMessage || !analytics ? (
        <Card className="rounded-xl border-rose-200 bg-rose-50/70 shadow-sm">
          <CardContent className="flex flex-col items-start justify-between gap-3 py-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div>
                <p className="text-sm font-medium text-rose-950">
                  Unable to load admin analytics
                </p>
                <p className="text-xs text-rose-800/90">
                  {errorMessage ?? "Please try again in a moment."}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadTick((prev) => prev + 1)}
              className="rounded-lg border-rose-300 bg-white text-rose-800 hover:bg-rose-100"
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {analytics.summary.flaggedBookings > 0 ? (
            <Card className="rounded-xl border-rose-200 bg-rose-50/80 shadow-sm">
              <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-destructive">
                    <Flag className="size-5" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-rose-950">
                      {analytics.summary.flaggedBookings} flagged booking
                      {analytics.summary.flaggedBookings > 1 ? "s" : ""} need
                      moderation review
                    </p>
                    <p className="text-xs text-rose-800/90">
                      Inspect flagged records in the Bookings panel to add notes
                      or take action.
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard/admin/bookings"
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "shrink-0 rounded-lg bg-destructive text-white hover:bg-rose-700"
                  )}
                >
                  Review Flagged
                  <ArrowRight className="size-4" />
                </Link>
              </CardContent>
            </Card>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DashboardStatCard
              title="Platform Revenue"
              value={formatBdtAmount(analytics.summary.totalRevenue)}
              subtitle={`${analytics.summary.paidTransactions} verified payments`}
              icon={Wallet}
              tone="primary"
            />
            <DashboardStatCard
              title="Total Bookings"
              value={analytics.summary.totalBookings}
              subtitle={`${analytics.summary.pendingBookings} pending · ${analytics.summary.flaggedBookings} flagged`}
              icon={CalendarCheck2}
              tone={analytics.summary.flaggedBookings > 0 ? "danger" : "gold"}
            />
            <DashboardStatCard
              title="Users & Managers"
              value={
                analytics.summary.totalCustomers +
                analytics.summary.totalManagers
              }
              subtitle={`${analytics.summary.activeCustomers} active customers · ${analytics.summary.activeManagers} active managers`}
              icon={Users}
              tone="neutral"
            />
            <DashboardStatCard
              title="Packages & Categories"
              value={analytics.summary.activePackages}
              subtitle={`${analytics.summary.totalPackages} packages · ${analytics.summary.activeCategories}/${analytics.summary.totalCategories} active categories`}
              icon={PackageOpen}
              tone="neutral"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="rounded-xl border-border/80 bg-card shadow-sm lg:col-span-7">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="font-heading text-lg text-foreground">
                      Revenue &amp; Booking Trends ({months} Months)
                    </CardTitle>
                    <CardDescription>
                      Verified revenue (maroon) alongside monthly bookings
                      (gold).
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-[#881337]" />
                      Revenue
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-[#b45309]" />
                      Bookings
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <MonthlyRevenueTrendsChart data={analytics.monthlyTrends} />
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border/80 bg-card shadow-sm lg:col-span-5">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-lg text-foreground">
                  Booking Status Distribution
                </CardTitle>
                <CardDescription>
                  Platform-wide breakdown across all {analytics.summary.totalBookings} bookings.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BookingStatusBarChart data={analytics.statusDistribution} />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-xl border-border/80 bg-card shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="font-heading text-lg text-foreground">
                    Top Performing Packages
                  </CardTitle>
                  <CardDescription>
                    Most booked catering packages across the platform.
                  </CardDescription>
                </div>
                <Link
                  href="/dashboard/admin/packages"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  All Packages
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {analytics.topPackages.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border bg-background/50 p-6 text-center text-sm text-muted-foreground">
                    No active package bookings recorded yet.
                  </div>
                ) : (
                  analytics.topPackages.map((pkg, index) => (
                    <div
                      key={pkg.packageId}
                      className="flex items-center gap-3 rounded-lg border border-border/70 bg-background/60 p-3"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
                        {index + 1}
                      </span>
                      {pkg.image.startsWith("https://") ? (
                        <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-border/70">
                          <Image
                            src={pkg.image}
                            alt={pkg.name}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <PackageOpen className="size-5" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {pkg.name}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          <span>
                            {pkg.bookingCount} booking
                            {pkg.bookingCount === 1 ? "" : "s"}
                          </span>
                          <span>{pkg.totalGuests} guests</span>
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-foreground">
                        {formatBdtAmount(pkg.totalValue)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border/80 bg-card shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="font-heading text-lg text-foreground">
                  Quick Management Shortcuts
                </CardTitle>
                <CardDescription>
                  Jump directly to core administrative controls.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                <Link
                  href="/dashboard/admin/managers"
                  className="flex items-start gap-3 rounded-lg border border-border/70 bg-background/60 p-3.5 transition-colors hover:border-primary/40 hover:bg-accent/40"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                    <Store className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      Managers
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {analytics.summary.activeManagers} active of{" "}
                      {analytics.summary.totalManagers}
                    </p>
                  </div>
                </Link>

                <Link
                  href="/dashboard/admin/customers"
                  className="flex items-start gap-3 rounded-lg border border-border/70 bg-background/60 p-3.5 transition-colors hover:border-primary/40 hover:bg-accent/40"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                    <Users className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      Customers
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {analytics.summary.activeCustomers} active of{" "}
                      {analytics.summary.totalCustomers}
                    </p>
                  </div>
                </Link>

                <Link
                  href="/dashboard/admin/categories"
                  className="flex items-start gap-3 rounded-lg border border-border/70 bg-background/60 p-3.5 transition-colors hover:border-primary/40 hover:bg-accent/40"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                    <FolderKanban className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      Categories
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {analytics.summary.activeCategories} active of{" "}
                      {analytics.summary.totalCategories}
                    </p>
                  </div>
                </Link>

                <Link
                  href="/dashboard/admin/transactions"
                  className="flex items-start gap-3 rounded-lg border border-border/70 bg-background/60 p-3.5 transition-colors hover:border-primary/40 hover:bg-accent/40"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                    <ShieldCheck className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      Transactions
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatBdtAmount(analytics.summary.awaitingPaymentAmount)}{" "}
                      awaiting
                    </p>
                  </div>
                </Link>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </section>
  )
}
