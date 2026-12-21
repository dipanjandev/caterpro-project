"use client"

import { useEffect, useState, type SubmitEvent } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  MapPin,
  RefreshCw,
  Search,
  Users,
  UtensilsCrossed,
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
import type { Booking, BookingStatus } from "@/types/booking.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")
const PAGE_LIMIT = 10

const LIFECYCLE_STEPS: readonly BookingStatus[] = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
]

type ProgressStatusFilter = "all" | BookingStatus

interface AppliedFilters {
  search: string
  bookingStatus: ProgressStatusFilter
  page: number
}

const DEFAULT_FILTERS: AppliedFilters = {
  search: "",
  bookingStatus: "all",
  page: 1,
}

const STATUS_FILTER_ITEMS: Record<ProgressStatusFilter, string> = {
  all: "All Statuses",
  Pending: "Pending",
  Confirmed: "Confirmed",
  Preparation: "Preparation",
  "In Progress": "In Progress",
  Completed: "Completed",
  Rejected: "Rejected",
  Cancelled: "Cancelled",
}

// প্রতিটি ধাপে কাস্টমারের জন্য সহজ ও স্পষ্ট স্ট্যাটাস বার্তা
const STEP_DESCRIPTIONS: Record<BookingStatus, string> = {
  Pending: "Waiting for the catering manager to review and accept your request.",
  Confirmed: "Your booking is confirmed. Event preparation will begin soon.",
  Preparation: "Ingredients and service arrangements are currently being prepared.",
  "In Progress": "Your catering event is actively underway right now.",
  Completed: "Service is completed. Final payment will be enabled in Milestone 4.",
  Rejected: "This booking request was declined by the catering manager.",
  Cancelled: "This booking was cancelled and will not proceed further.",
}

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
 * কাস্টমারের বুকিং তালিকা ব্যাকএন্ড থেকে নিয়ে আসে (একই `GET /api/v1/bookings/my` এন্ডপয়েন্ট পুনঃব্যবহার করে)।
 */
async function requestCustomerBookings(
  customerId: string,
  filters: AppliedFilters,
  signal?: AbortSignal
): Promise<{ bookings: Booking[]; meta: PaginationMeta }> {
  const params = new URLSearchParams({
    customerId,
    page: String(filters.page),
    limit: String(PAGE_LIMIT),
  })

  if (filters.search.trim()) {
    params.set("search", filters.search.trim())
  }
  if (filters.bookingStatus !== "all") {
    params.set("bookingStatus", filters.bookingStatus)
  }

  const response = await fetch(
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
      payload?.message || "Failed to load booking progress. Please try again."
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
 * কাস্টমার ড্যাশবোর্ডের আলাদা Booking Progress পেজের (`CustomerBookingProgress`) মূল কম্পোনেন্ট।
 * My Bookings টেবিল থেকে ধাপভিত্তিক লাইফসাইকেল স্টেপারটি আলাদা করে এখানে দেখানো হয়,
 * যাতে কাস্টমার এক নজরে প্রতিটি ইভেন্টের বর্তমান অগ্রগতি ট্র্যাক করতে পারে।
 */
export function CustomerBookingProgress() {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const customerId = session?.user?.id ?? null

  const [bookings, setBookings] = useState<Booking[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState<string>("")
  const [filters, setFilters] = useState<AppliedFilters>(DEFAULT_FILTERS)
  const [reloadTick, setReloadTick] = useState<number>(0)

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

    requestCustomerBookings(customerId, filters, controller.signal)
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
              : "Failed to load booking progress."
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

  const totalBookings = meta?.total ?? bookings.length
  const totalPages = meta?.totalPages ?? 0
  const hasFilters = Boolean(
    filters.search.trim() || filters.bookingStatus !== "all"
  )

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* হেডার */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <CalendarCheck className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
              Booking Progress
            </h1>
            <p className="text-sm text-muted-foreground">
              Follow each catering event step by step from booking request to
              completion.
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/customer/bookings"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-9 shrink-0 rounded-lg px-4 text-sm font-medium"
          )}
        >
          Manage My Bookings
        </Link>
      </div>

      {/* সার্চ ও স্ট্যাটাস ফিল্টার */}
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

            <div className="w-full md:w-48">
              <Select
                value={filters.bookingStatus}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    bookingStatus: (value ?? "all") as ProgressStatusFilter,
                    page: 1,
                  }))
                }
                items={STATUS_FILTER_ITEMS}
              >
                <SelectTrigger className="w-full bg-background data-[size=default]:h-9">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_FILTER_ITEMS).map(([val, label]) => (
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
              aria-label="Refresh booking progress"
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

      {/* বুকিং অগ্রগতির কার্ড তালিকা */}
      {isSessionPending || isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-44 w-full rounded-xl" />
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
              <CalendarCheck className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                {hasFilters
                  ? "No Matching Bookings"
                  : "No Bookings to Track Yet"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {hasFilters
                  ? "Try clearing your search or choosing another status."
                  : "Once you book a catering package, its live progress will appear here."}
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
                Explore Packages
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const currentStepIndex = LIFECYCLE_STEPS.indexOf(
              booking.bookingStatus
            )
            const isTerminalNegative =
              booking.bookingStatus === "Cancelled" ||
              booking.bookingStatus === "Rejected"

            return (
              <Card
                key={booking._id}
                className="overflow-hidden rounded-xl bg-card py-0 shadow-sm ring-1 ring-border"
              >
                <CardContent className="space-y-5 p-5 sm:p-6">
                  {/* উপরের সারি: প্যাকেজ পরিচিতি ও স্ট্যাটাস */}
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                        {booking.packageSnapshot.image ? (
                          <Image
                            src={booking.packageSnapshot.image}
                            alt={booking.packageSnapshot.name}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex size-full items-center justify-center text-primary">
                            <UtensilsCrossed
                              className="size-5"
                              aria-hidden="true"
                            />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-heading truncate text-lg font-semibold text-foreground">
                            {booking.packageSnapshot.name}
                          </h2>
                          {booking.isFlagged && <FlaggedBookingBadge />}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {booking.eventType} •{" "}
                          {booking.managerId.businessName ||
                            booking.managerId.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Calendar
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            {formatEventDate(booking.eventDate, false)}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Users
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                            {booking.guestCount} guests
                          </span>
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <MapPin
                              className="size-3.5 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span className="truncate">{booking.location}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end">
                      <span className="text-base font-bold text-gold tabular-nums">
                        {formatBdtAmount(booking.totalAmount)}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <BookingStatusBadge status={booking.bookingStatus} />
                        <PaymentStatusBadge status={booking.paymentStatus} />
                      </div>
                    </div>
                  </div>

                  {/* ফ্ল্যাগড বুকিং সতর্কবার্তা */}
                  {booking.isFlagged && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
                    >
                      <Flag
                        className="mt-0.5 size-4 shrink-0 text-rose-700"
                        aria-hidden="true"
                      />
                      <span>
                        Under admin review
                        {booking.flagReason ? `: ${booking.flagReason}` : "."}
                      </span>
                    </div>
                  )}

                  {/* ৫-ধাপের লাইফসাইকেল প্রগ্রেস স্টেপার */}
                  {isTerminalNegative ? (
                    <div className="flex items-center gap-2.5 rounded-lg bg-muted/70 px-4 py-3 text-xs text-muted-foreground">
                      <XCircle
                        className="size-4 shrink-0 text-rose-600"
                        aria-hidden="true"
                      />
                      <span>
                        {STEP_DESCRIPTIONS[booking.bookingStatus]}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <ol
                        aria-label={`Progress for ${booking.packageSnapshot.name}`}
                        className="grid grid-cols-2 gap-2.5 sm:grid-cols-5"
                      >
                        {LIFECYCLE_STEPS.map((step, index) => {
                          const isCompletedStep = index < currentStepIndex
                          const isCurrentStep = index === currentStepIndex
                          const isFinalCompleted =
                            step === "Completed" &&
                            booking.bookingStatus === "Completed"

                          return (
                            <li
                              key={step}
                              className={cn(
                                "flex flex-col items-center gap-1.5 rounded-lg border px-2.5 py-2.5 text-center text-xs transition-colors",
                                isCurrentStep && !isFinalCompleted
                                  ? "border-primary bg-accent/60 font-semibold text-primary"
                                  : isCompletedStep || isFinalCompleted
                                    ? "border-emerald-200 bg-emerald-50 font-medium text-emerald-800"
                                    : "border-border bg-background text-muted-foreground"
                              )}
                            >
                              <span
                                className={cn(
                                  "flex size-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums",
                                  isCurrentStep && !isFinalCompleted
                                    ? "bg-primary text-primary-foreground"
                                    : isCompletedStep || isFinalCompleted
                                      ? "bg-emerald-600 text-white"
                                      : "bg-muted text-muted-foreground"
                                )}
                              >
                                {isCompletedStep || isFinalCompleted ? (
                                  <Check
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  index + 1
                                )}
                              </span>
                              <span>{step}</span>
                            </li>
                          )
                        })}
                      </ol>

                      <p className="text-xs text-muted-foreground">
                        {STEP_DESCRIPTIONS[booking.bookingStatus]}
                      </p>
                    </div>
                  )}

                  {/* নিচের ফুটার অ্যাকশন */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5 text-xs">
                    <span className="font-mono text-muted-foreground">
                      ID: {booking._id}
                    </span>
                    <Link
                      href={`/dashboard/customer/bookings/${booking._id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "h-8 rounded-lg px-3.5 text-xs font-medium"
                      )}
                    >
                      View Full Details
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}

          {/* পেজিনেশন ফুটার */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3.5 text-xs text-muted-foreground shadow-sm sm:flex-row">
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
        </div>
      )}
    </div>
  )
}
