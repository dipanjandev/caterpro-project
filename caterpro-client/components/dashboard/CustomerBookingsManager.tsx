"use client"

import { authFetch } from "@/lib/api-auth"
import { toast } from "sonner"
import { useEffect, useState, type SubmitEvent } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  Users,
  UtensilsCrossed,
  X,
  XCircle,
} from "lucide-react"

import {
  BookingStatusBadge,
  FlaggedBookingBadge,
  formatBdtAmount,
  formatEventDate,
  PaymentStatusBadge,
} from "@/components/bookings/BookingStatusBadge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ApiResponse, PaginationMeta } from "@/types/api.types"
import type {
  Booking,
  BookingStatus,
  PaymentStatus,
} from "@/types/booking.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")
const PAGE_LIMIT = 10

type BookingStatusFilter = "all" | BookingStatus
type PaymentStatusFilter = "all" | PaymentStatus

interface AppliedFilters {
  search: string
  bookingStatus: BookingStatusFilter
  paymentStatus: PaymentStatusFilter
  page: number
}

const DEFAULT_FILTERS: AppliedFilters = {
  search: "",
  bookingStatus: "all",
  paymentStatus: "all",
  page: 1,
}

const BOOKING_STATUS_ITEMS: Record<BookingStatusFilter, string> = {
  all: "All Statuses",
  Pending: "Pending",
  Confirmed: "Confirmed",
  Preparation: "Preparation",
  "In Progress": "In Progress",
  Completed: "Completed",
  Rejected: "Rejected",
  Cancelled: "Cancelled",
}

const PAYMENT_STATUS_ITEMS: Record<PaymentStatusFilter, string> = {
  all: "All Payments",
  Unpaid: "Unpaid",
  Pending: "Pending",
  Paid: "Paid",
  Failed: "Failed",
  Refunded: "Refunded",
}

/**
 * JSON রেসপন্স নিরাপদভাবে পার্স করে।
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
 * কাস্টমারের নিজের করা বুকিং তালিকা ব্যাকএন্ড থেকে আনে।
 */
async function requestCustomerBookings(
  filters: AppliedFilters,
  signal?: AbortSignal
): Promise<{ bookings: Booking[]; meta: PaginationMeta }> {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(PAGE_LIMIT),
  })

  if (filters.search.trim()) {
    params.set("search", filters.search.trim())
  }
  if (filters.bookingStatus !== "all") {
    params.set("bookingStatus", filters.bookingStatus)
  }
  if (filters.paymentStatus !== "all") {
    params.set("paymentStatus", filters.paymentStatus)
  }

  const response = await authFetch(
    `${API_BASE_URL}/api/v1/bookings/my?${params.toString()}`,
    {
      cache: "no-store",
      credentials: "include",
      signal,
    }
  )

  const payload = await safeParseJson<Booking[]>(response)

  if (!response.ok || !payload?.success || !Array.isArray(payload.data)) {
    throw new Error(
      payload?.message || "Failed to load your bookings. Please try again."
    )
  }

  return {
    bookings: payload.data,
    meta: payload.meta ?? {
      page: filters.page,
      limit: PAGE_LIMIT,
      total: payload.data.length,
      totalPages: payload.data.length > 0 ? 1 : 0,
    },
  }
}

/**
 * কাস্টমার ড্যাশবোর্ডের My Bookings ম্যানেজার কম্পোনেন্ট।
 * নিজের বুকিংয়ের তালিকা, সার্চ/ফিল্টার, পেজিনেশন, বিস্তারিত লিংক এবং
 * শুধুমাত্র `Pending` বুকিং বাতিল করার সুবিধা দেয়।
 */
export function CustomerBookingsManager() {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const customerId = session?.user?.id ?? null

  const [bookings, setBookings] = useState<Booking[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState<string>("")
  const [filters, setFilters] = useState<AppliedFilters>(DEFAULT_FILTERS)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null)
  const [isCancelling, setIsCancelling] = useState<boolean>(false)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)

  useEffect(() => {
    if (isSessionPending || !customerId) {
      return
    }

    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsLoading(true)
        setLoadError(null)
      }
    })

    requestCustomerBookings(filters, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setBookings(result.bookings)
          setMeta(result.meta)
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Failed to load your bookings."
          )
        }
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
  }, [customerId, filters, isSessionPending, reloadTick])

  function handleSearchSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFilters((prev) => ({ ...prev, search: searchInput, page: 1 }))
  }

  function handleResetFilters(): void {
    setSearchInput("")
    setFilters(DEFAULT_FILTERS)
  }

  /**
   * নিশ্চিত হওয়ার পর PATCH /api/v1/bookings/:id/cancel কল করে Pending বুকিং বাতিল করে।
   */
  async function handleConfirmCancel(): Promise<void> {
    if (!cancelTarget) {
      return
    }

    setIsCancelling(true)
    setFeedback(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/bookings/${cancelTarget._id}/cancel`,
        {
          method: "PATCH",
          credentials: "include",
        }
      )

      const payload = await safeParseJson<Booking>(response)

      if (!response.ok || !payload?.success) {
        const message = payload?.message || "Could not cancel this booking."
        setFeedback({
          type: "error",
          message,
        })
        toast.error(message)
        return
      }

      const message = "Booking cancelled successfully."
      setFeedback({
        type: "success",
        message,
      })
      toast.success(message)
      setCancelTarget(null)
      setReloadTick((prev) => prev + 1)
    } catch {
      const message = "Could not reach the server. Please try again."
      setFeedback({
        type: "error",
        message,
      })
      toast.error(message)
    } finally {
      setIsCancelling(false)
    }
  }

  const totalBookings = meta?.total ?? bookings.length
  const totalPages = meta?.totalPages ?? 0
  const hasFilters = Boolean(
    filters.search.trim() ||
      filters.bookingStatus !== "all" ||
      filters.paymentStatus !== "all"
  )

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* হেডার ও প্যাকেজ ব্রাউজ করার শর্টকাট */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <ClipboardList className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
              My Bookings
            </h1>
            <p className="text-sm text-muted-foreground">
              View and manage your catering booking requests and payment status.
            </p>
          </div>
        </div>

        <Link
          href="/packages"
          className={cn(
            buttonVariants({ variant: "default" }),
            "h-9 shrink-0 rounded-lg px-4 text-sm font-medium hover:bg-primary-hover"
          )}
        >
          <UtensilsCrossed className="size-4" aria-hidden="true" />
          Browse Packages
        </Link>
      </div>

      {/* ফিডব্যাক মেসেজ */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          )}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            )}
            {feedback.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* সার্চ ও ফিল্টার বার */}
      <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
        <CardContent className="p-4">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col gap-3 md:flex-row md:items-center"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by package, event type, or location..."
                className="h-9 bg-background pl-9 text-sm"
              />
            </div>

            <Button type="submit" variant="outline" className="h-9 px-4 text-sm">
              Search
            </Button>

            <div className="w-full md:w-44">
              <Select
                value={filters.bookingStatus}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    bookingStatus: (value ?? "all") as BookingStatusFilter,
                    page: 1,
                  }))
                }
                items={BOOKING_STATUS_ITEMS}
              >
                <SelectTrigger className="w-full bg-background data-[size=default]:h-9">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(BOOKING_STATUS_ITEMS).map(([val, label]) => (
                    <SelectItem key={val} value={val}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-full md:w-40">
              <Select
                value={filters.paymentStatus}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    paymentStatus: (value ?? "all") as PaymentStatusFilter,
                    page: 1,
                  }))
                }
                items={PAYMENT_STATUS_ITEMS}
              >
                <SelectTrigger className="w-full bg-background data-[size=default]:h-9">
                  <SelectValue placeholder="All Payments" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_STATUS_ITEMS).map(([val, label]) => (
                    <SelectItem key={val} value={val}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setReloadTick((prev) => prev + 1)}
              aria-label="Refresh bookings"
              className="size-9 shrink-0"
            >
              <RefreshCw
                className={cn("size-4", isLoading && "animate-spin")}
                aria-hidden="true"
              />
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* বুকিং তালিকা */}
      {isSessionPending || isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : loadError ? (
        <Card className="rounded-xl bg-card py-10 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-3 px-6">
            <AlertCircle className="size-8 text-rose-600" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">{loadError}</p>
            <Button
              type="button"
              onClick={() => setReloadTick((prev) => prev + 1)}
              className="h-9 px-5 text-sm hover:bg-primary-hover"
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      ) : bookings.length === 0 ? (
        <Card className="rounded-xl bg-card py-12 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-4 px-6">
            <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <ClipboardList className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                {hasFilters ? "No Matching Bookings" : "No Bookings Yet"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {hasFilters
                  ? "No bookings matched your current filters."
                  : "Start exploring catering packages to request your first event."}
              </p>
            </div>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilters}
                className="h-9 px-5 text-sm"
              >
                Clear Filters
              </Button>
            ) : (
              <Link
                href="/packages"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-9 rounded-lg px-5 text-sm font-medium hover:bg-primary-hover"
                )}
              >
                Browse Packages
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
          {/* ডেস্কটপ টেবিল */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <tr>
                  <th className="px-5 py-3.5">Package &amp; Event</th>
                  <th className="px-5 py-3.5">Event Date</th>
                  <th className="px-5 py-3.5">Guests</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {bookings.map((booking) => (
                  <tr
                    key={booking._id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                          {booking.packageSnapshot.image ? (
                            <Image
                              src={booking.packageSnapshot.image}
                              alt={booking.packageSnapshot.name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center text-primary">
                              <UtensilsCrossed
                                className="size-4"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {booking.packageSnapshot.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {booking.eventType} •{" "}
                            {booking.managerId.businessName ||
                              booking.managerId.name}
                          </p>
                          {booking.isFlagged && (
                            <FlaggedBookingBadge className="mt-1" />
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs whitespace-nowrap text-muted-foreground">
                      {formatEventDate(booking.eventDate, false)}
                    </td>
                    <td className="px-5 py-4 font-medium tabular-nums">
                      {booking.guestCount}
                    </td>
                    <td className="px-5 py-4 font-semibold text-gold tabular-nums">
                      {formatBdtAmount(booking.totalAmount)}
                    </td>
                    <td className="px-5 py-4">
                      <BookingStatusBadge status={booking.bookingStatus} />
                    </td>
                    <td className="px-5 py-4">
                      <PaymentStatusBadge status={booking.paymentStatus} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/dashboard/customer/bookings/${booking._id}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "h-8 rounded-lg px-3 text-xs font-medium"
                          )}
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          View
                        </Link>
                        {booking.bookingStatus === "Pending" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelTarget(booking)}
                            className="h-8 border-rose-200 px-3 text-xs text-rose-700 hover:bg-rose-50"
                          >
                            <XCircle className="size-3.5" aria-hidden="true" />
                            Cancel
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* মোবাইল কার্ড ভিউ */}
          <div className="divide-y divide-border md:hidden">
            {bookings.map((booking) => (
              <div key={booking._id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {booking.packageSnapshot.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {booking.eventType} •{" "}
                      {booking.managerId.businessName || booking.managerId.name}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-gold tabular-nums">
                    {formatBdtAmount(booking.totalAmount)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5" aria-hidden="true" />
                    {formatEventDate(booking.eventDate, false)}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Users className="size-3.5" aria-hidden="true" />
                    {booking.guestCount} guests
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <BookingStatusBadge status={booking.bookingStatus} />
                  <PaymentStatusBadge status={booking.paymentStatus} />
                  {booking.isFlagged && <FlaggedBookingBadge />}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Link
                    href={`/dashboard/customer/bookings/${booking._id}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "h-8 flex-1 rounded-lg text-xs font-medium"
                    )}
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    View Details
                  </Link>
                  {booking.bookingStatus === "Pending" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCancelTarget(booking)}
                      className="h-8 flex-1 border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="size-3.5" aria-hidden="true" />
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* পেজিনেশন ফুটার */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-3.5 text-xs text-muted-foreground sm:flex-row">
            <span className="tabular-nums">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {bookings.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">
                {totalBookings}
              </span>{" "}
              bookings
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={filters.page <= 1}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
                  }
                  className="h-8 px-3 text-xs"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </Button>
                <span className="px-2 tabular-nums">
                  Page {filters.page} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={filters.page >= totalPages}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                  className="h-8 px-3 text-xs"
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* বাতিল কনফার্মেশন ডায়ালগ */}
      {cancelTarget && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="cancel-booking-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <Card className="w-full max-w-md rounded-xl bg-card py-0 shadow-xl ring-1 ring-border">
            <CardContent className="space-y-4 p-6">
              <div className="space-y-1.5">
                <h2
                  id="cancel-booking-title"
                  className="font-heading text-lg font-semibold text-foreground"
                >
                  Cancel Pending Booking?
                </h2>
                <p className="text-sm text-muted-foreground">
                  Are you sure you want to cancel your booking for{" "}
                  <span className="font-medium text-foreground">
                    {cancelTarget.packageSnapshot.name}
                  </span>{" "}
                  ({formatEventDate(cancelTarget.eventDate, false)})? This
                  action cannot be undone.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCancelling}
                  onClick={() => setCancelTarget(null)}
                  className="h-9 px-4 text-sm"
                >
                  Keep Booking
                </Button>
                <Button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleConfirmCancel}
                  className="h-9 bg-rose-600 px-4 text-sm text-white hover:bg-rose-700"
                >
                  {isCancelling ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Cancelling...
                    </>
                  ) : (
                    "Yes, Cancel Booking"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
