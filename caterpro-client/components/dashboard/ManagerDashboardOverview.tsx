"use client"

import { authFetch } from "@/lib/api-auth"
import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  Clock3,
  CreditCard,
  PackageOpen,
  RefreshCw,
  Users,
  Wallet,
} from "lucide-react"

import {
  formatBdtAmount,
  formatEventDate,
  PaymentStatusBadge,
} from "@/components/bookings/BookingStatusBadge"
import {
  BookingStatusBarChart,
  MonthlyRevenueChart,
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
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ManagerAnalyticsData } from "@/types/analytics.types"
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
 * ম্যানেজার ড্যাশবোর্ডের লোডিং স্কেলিটন।
 */
function ManagerOverviewSkeleton() {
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
 * ম্যানেজার ড্যাশবোর্ড ওভারভিউ (`/dashboard/manager`):
 * `/api/v1/analytics/manager` থেকে আয়, মাসিক আয়ের চার্ট, বুকিং স্ট্যাটাস বিতরণ,
 * জনপ্রিয় প্যাকেজ এবং পেমেন্ট বাকি থাকা সম্পন্ন ইভেন্টগুলো দেখায়।
 */
export function ManagerDashboardOverview() {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const managerId = session?.user?.id ?? null

  const [months, setMonths] = useState<MonthRange>(6)
  const [analytics, setAnalytics] = useState<ManagerAnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  useEffect(() => {
    if (isSessionPending) {
      return
    }

    if (!managerId) {
      const frameId = requestAnimationFrame(() => {
        setIsLoading(false)
        setErrorMessage("Please sign in to view your manager dashboard.")
      })
      return () => cancelAnimationFrame(frameId)
    }

    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsLoading(true)
        setErrorMessage(null)
      }
    })

    authFetch(
      `${API_BASE_URL}/api/v1/analytics/manager?months=${months}`,
      {
        cache: "no-store",
        credentials: "include",
        signal: controller.signal,
      }
    )
      .then(async (response) => {
        const payload = await safeParseJson<ManagerAnalyticsData>(response)
        if (!response.ok || !payload?.success || !payload.data) {
          throw new Error(
            payload?.message ?? "Failed to load manager analytics."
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
            : "Failed to load manager analytics."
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
  }, [isSessionPending, managerId, months, reloadTick])

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Manager Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitor catering revenue, booking pipeline, popular packages, and
            pending payments.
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
            href="/dashboard/manager/bookings"
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "rounded-lg"
            )}
          >
            Booking Requests
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <ManagerOverviewSkeleton />
      ) : errorMessage || !analytics ? (
        <Card className="rounded-xl border-rose-200 bg-rose-50/70 shadow-sm">
          <CardContent className="flex flex-col items-start justify-between gap-3 py-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div>
                <p className="text-sm font-medium text-rose-950">
                  Unable to load manager analytics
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
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DashboardStatCard
              title="Total Revenue"
              value={formatBdtAmount(analytics.summary.totalRevenue)}
              subtitle={`${analytics.summary.paidTransactions} verified payment${analytics.summary.paidTransactions === 1 ? "" : "s"}`}
              icon={Wallet}
              tone="primary"
            />
            <DashboardStatCard
              title="Pending Requests"
              value={analytics.summary.pendingRequests}
              subtitle={`${analytics.summary.activeEvents} ongoing event${analytics.summary.activeEvents === 1 ? "" : "s"}`}
              icon={Clock3}
              tone="gold"
            />
            <DashboardStatCard
              title="Awaiting Payment"
              value={formatBdtAmount(analytics.summary.awaitingPaymentAmount)}
              subtitle={`${analytics.summary.awaitingPaymentCount} completed event${analytics.summary.awaitingPaymentCount === 1 ? "" : "s"}`}
              icon={CreditCard}
              tone={
                analytics.summary.awaitingPaymentCount > 0
                  ? "danger"
                  : "neutral"
              }
            />
            <DashboardStatCard
              title="Active Packages"
              value={analytics.summary.activePackages}
              subtitle={`${analytics.summary.totalPackages} total (${analytics.summary.archivedPackages} archived)`}
              icon={PackageOpen}
              tone="neutral"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="rounded-xl border-border/80 bg-card shadow-sm lg:col-span-7">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-lg text-foreground">
                  Monthly Revenue ({months} Months)
                </CardTitle>
                <CardDescription>
                  Verified Stripe payments grouped by month (BDT).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MonthlyRevenueChart data={analytics.monthlyRevenue} />
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border/80 bg-card shadow-sm lg:col-span-5">
              <CardHeader className="pb-2">
                <CardTitle className="font-heading text-lg text-foreground">
                  Booking Status Distribution
                </CardTitle>
                <CardDescription>
                  {analytics.summary.totalBookings} total booking
                  {analytics.summary.totalBookings === 1 ? "" : "s"} across all
                  stages.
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
                    Popular Packages
                  </CardTitle>
                  <CardDescription>
                    Top booked packages (excluding cancelled and rejected).
                  </CardDescription>
                </div>
                <Link
                  href="/dashboard/manager/packages"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Manage Packages
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {analytics.popularPackages.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border bg-background/50 p-6 text-center text-sm text-muted-foreground">
                    No active package bookings yet.
                  </div>
                ) : (
                  analytics.popularPackages.map((pkg, index) => (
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
                          <span className="inline-flex items-center gap-1">
                            <CalendarCheck2 className="size-3.5" />
                            {pkg.bookingCount} booking
                            {pkg.bookingCount === 1 ? "" : "s"}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-3.5" />
                            {pkg.totalGuests} guests
                          </span>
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
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="font-heading text-lg text-foreground">
                    Completed — Awaiting Payment
                  </CardTitle>
                  <CardDescription>
                    Events completed but not yet paid by the customer.
                  </CardDescription>
                </div>
                <Link
                  href="/dashboard/manager/payments"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Payments
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {analytics.awaitingPaymentBookings.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border bg-background/50 p-6 text-center text-sm text-muted-foreground">
                    All completed events have been paid.
                  </div>
                ) : (
                  analytics.awaitingPaymentBookings.map((item) => (
                    <div
                      key={item._id}
                      className="flex flex-col gap-2 rounded-lg border border-amber-200/80 bg-amber-50/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-medium text-foreground">
                            {item.packageName}
                          </p>
                          <PaymentStatusBadge status={item.paymentStatus} />
                        </div>
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          <span>{item.eventType}</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="size-3.5" />
                            {formatEventDate(item.eventDate)}
                          </span>
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-amber-900">
                        {formatBdtAmount(item.totalAmount)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </section>
  )
}
