"use client"

import { authFetch } from "@/lib/api-auth"
import { useEffect, useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  CreditCard,
  MapPin,
  RefreshCw,
  Users,
  Wallet,
} from "lucide-react"

import {
  BookingStatusBadge,
  formatBdtAmount,
  formatEventDate,
  PaymentStatusBadge,
} from "@/components/bookings/BookingStatusBadge"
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
import type {
  CustomerAnalyticsData,
  CustomerBookingPreview,
} from "@/types/analytics.types"
import type { ApiResponse } from "@/types/api.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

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
 * কাস্টমারের আসন্ন/সাম্প্রতিক বুকিং তালিকার একটি সংক্ষিপ্ত রো আইটেম।
 */
function BookingPreviewRow({ booking }: { booking: CustomerBookingPreview }) {
  const needsPayment =
    booking.bookingStatus === "Completed" && booking.paymentStatus !== "Paid"

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border/70 bg-background/60 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard/customer/bookings/${booking._id}`}
            className="truncate font-medium text-foreground hover:text-primary hover:underline"
          >
            {booking.packageName}
          </Link>
          <BookingStatusBadge status={booking.bookingStatus} />
          <PaymentStatusBadge status={booking.paymentStatus} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>{booking.eventType}</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="size-3.5" />
            {formatEventDate(booking.eventDate)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" />
            {booking.guestCount} guests
          </span>
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{booking.location}</span>
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1.5">
        <span className="text-sm font-semibold text-foreground">
          {formatBdtAmount(booking.totalAmount)}
        </span>
        <Link
          href={`/dashboard/customer/bookings/${booking._id}`}
          className={cn(
            buttonVariants({
              variant: needsPayment ? "default" : "outline",
              size: "sm",
            }),
            "h-8 rounded-lg px-3 text-xs"
          )}
        >
          {needsPayment ? "Pay Now" : "View Details"}
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  )
}

/**
 * কাস্টমার ড্যাশবোর্ডের লোডিং স্কেলিটন।
 */
function CustomerOverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  )
}

/**
 * কাস্টমার ড্যাশবোর্ড ওভারভিউ (`/dashboard/customer`):
 * `/api/v1/analytics/customer` থেকে KPI কার্ড, পেমেন্ট বকেয়ার সতর্কবার্তা,
 * আসন্ন ইভেন্ট ও সাম্প্রতিক বুকিং তালিকা দেখায়।
 */
export function CustomerDashboardOverview() {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const customerId = session?.user?.id ?? null

  const [analytics, setAnalytics] = useState<CustomerAnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  useEffect(() => {
    if (isSessionPending) {
      return
    }

    if (!customerId) {
      const frameId = requestAnimationFrame(() => {
        setIsLoading(false)
        setErrorMessage("Please sign in to view your dashboard overview.")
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
      `${API_BASE_URL}/api/v1/analytics/customer`,
      {
        cache: "no-store",
        credentials: "include",
        signal: controller.signal,
      }
    )
      .then(async (response) => {
        const payload = await safeParseJson<CustomerAnalyticsData>(response)
        if (!response.ok || !payload?.success || !payload.data) {
          throw new Error(
            payload?.message ?? "Failed to load customer analytics."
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
            : "Failed to load customer analytics."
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
  }, [customerId, isSessionPending, reloadTick])

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome back{session?.user?.name ? `, ${session.user.name}` : ""}
          </h1>
          <p className="text-sm text-muted-foreground">
            Track your catering bookings, upcoming events, and completed
            payments at a glance.
          </p>
        </div>

        <div className="flex items-center gap-2">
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
            href="/dashboard/customer/bookings"
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "rounded-lg"
            )}
          >
            My Bookings
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <CustomerOverviewSkeleton />
      ) : errorMessage || !analytics ? (
        <Card className="rounded-xl border-rose-200 bg-rose-50/70 shadow-sm">
          <CardContent className="flex flex-col items-start justify-between gap-3 py-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div>
                <p className="text-sm font-medium text-rose-950">
                  Unable to load dashboard stats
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
          {analytics.summary.awaitingPaymentCount > 0 ? (
            <Card className="rounded-xl border-amber-300 bg-amber-50/80 shadow-sm">
              <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                    <CreditCard className="size-5" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-amber-950">
                      {analytics.summary.awaitingPaymentCount} completed event
                      {analytics.summary.awaitingPaymentCount > 1 ? "s" : ""}{" "}
                      awaiting payment
                    </p>
                    <p className="text-xs text-amber-900/90">
                      Total due:{" "}
                      <span className="font-semibold">
                        {formatBdtAmount(
                          analytics.summary.awaitingPaymentAmount
                        )}
                      </span>{" "}
                      — pay securely via Stripe in a single full transaction.
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard/customer/bookings"
                  className={cn(
                    buttonVariants({ size: "sm" }),
                    "shrink-0 rounded-lg bg-amber-800 text-white hover:bg-amber-900"
                  )}
                >
                  Review &amp; Pay
                  <ArrowRight className="size-4" />
                </Link>
              </CardContent>
            </Card>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DashboardStatCard
              title="Total Bookings"
              value={analytics.summary.totalBookings}
              subtitle={`${analytics.summary.cancelledOrRejectedBookings} cancelled or rejected`}
              icon={CalendarCheck2}
              tone="primary"
            />
            <DashboardStatCard
              title="Active Events"
              value={analytics.summary.activeBookings}
              subtitle="Pending to In Progress"
              icon={Clock3}
              tone="gold"
            />
            <DashboardStatCard
              title="Completed Events"
              value={analytics.summary.completedBookings}
              subtitle={`${analytics.summary.paidTransactions} paid transaction${analytics.summary.paidTransactions === 1 ? "" : "s"}`}
              icon={CheckCircle2}
              tone="neutral"
            />
            <DashboardStatCard
              title="Total Spent"
              value={formatBdtAmount(analytics.summary.totalSpent)}
              subtitle={
                analytics.summary.awaitingPaymentAmount > 0
                  ? `${formatBdtAmount(analytics.summary.awaitingPaymentAmount)} due`
                  : "All completed events settled"
              }
              icon={Wallet}
              tone={
                analytics.summary.awaitingPaymentCount > 0
                  ? "danger"
                  : "primary"
              }
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-xl border-border/80 bg-card shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="font-heading text-lg text-foreground">
                    Upcoming Events
                  </CardTitle>
                  <CardDescription>
                    Your next active catering bookings sorted by date.
                  </CardDescription>
                </div>
                <Link
                  href="/dashboard/customer/progress"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Track Progress
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {analytics.upcomingBookings.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border bg-background/50 p-6 text-center text-sm text-muted-foreground">
                    <p>No upcoming active events right now.</p>
                    <Link
                      href="/packages"
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "mt-3 rounded-lg"
                      )}
                    >
                      Explore Catering Packages
                    </Link>
                  </div>
                ) : (
                  analytics.upcomingBookings.map((booking) => (
                    <BookingPreviewRow key={booking._id} booking={booking} />
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border/80 bg-card shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="font-heading text-lg text-foreground">
                    Recent Bookings
                  </CardTitle>
                  <CardDescription>
                    Latest catering requests and event statuses.
                  </CardDescription>
                </div>
                <Link
                  href="/dashboard/customer/bookings"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  View All
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {analytics.recentBookings.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border bg-background/50 p-6 text-center text-sm text-muted-foreground">
                    You have not placed any catering bookings yet.
                  </div>
                ) : (
                  analytics.recentBookings.map((booking) => (
                    <BookingPreviewRow key={booking._id} booking={booking} />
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
