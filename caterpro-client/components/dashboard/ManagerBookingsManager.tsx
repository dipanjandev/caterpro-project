"use client"

import { authFetch } from "@/lib/api-auth"
import { toast } from "sonner"
import { useEffect, useState, type SubmitEvent } from "react"
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  Flag,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react"

import {
  BookingStatusBadge,
  FlaggedBookingBadge,
  formatBdtAmount,
  formatEventDate,
  PaymentStatusBadge,
} from "@/components/bookings/BookingStatusBadge"
import { useManagerStatus } from "@/components/dashboard/ManagerStatusProvider"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ApiResponse, PaginationMeta } from "@/types/api.types"
import type {
  Booking,
  BookingStatus,
  ManagerDecisionStatus,
  ManagerProgressStatus,
} from "@/types/booking.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")
const PAGE_LIMIT = 10

type StatusFilter = "all" | BookingStatus

interface AppliedFilters {
  search: string
  status: StatusFilter
  page: number
}

interface ManagerBookingsManagerProps {
  mode: "requests" | "events"
}

const REQUEST_STATUS_ITEMS: Record<StatusFilter, string> = {
  all: "All Statuses",
  Pending: "Pending",
  Confirmed: "Confirmed",
  Preparation: "Preparation",
  "In Progress": "In Progress",
  Completed: "Completed",
  Rejected: "Rejected",
  Cancelled: "Cancelled",
}

const EVENT_STATUS_ITEMS: Record<string, string> = {
  all: "All Active & Completed",
  Confirmed: "Confirmed",
  Preparation: "Preparation",
  "In Progress": "In Progress",
  Completed: "Completed",
}

// ব্যাকএন্ডের কঠোর এক-ধাপ সামনের ক্রমের সাথে মিলিয়ে পরবর্তী অনুমোদিত স্ট্যাটাস
const NEXT_PROGRESS_ACTION: Partial<
  Record<BookingStatus, { status: ManagerProgressStatus; label: string }>
> = {
  Confirmed: { status: "Preparation", label: "Move to Preparation" },
  Preparation: { status: "In Progress", label: "Start Event" },
  "In Progress": { status: "Completed", label: "Mark Completed" },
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
 * নির্দিষ্ট ম্যানেজারের কাছে আসা বুকিং তালিকা ব্যাকএন্ড থেকে আনে।
 */
async function requestManagerBookings(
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
  if (filters.status !== "all") {
    params.set("bookingStatus", filters.status)
  }

  const response = await authFetch(
    `${API_BASE_URL}/api/v1/bookings/manager?${params.toString()}`,
    {
      cache: "no-store",
      credentials: "include",
      signal,
    }
  )

  const payload = await safeParseJson<Booking[]>(response)

  if (!response.ok || !payload?.success || !Array.isArray(payload.data)) {
    throw new Error(
      payload?.message || "Failed to load manager bookings. Please try again."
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
 * ম্যানেজার ড্যাশবোর্ডের বুকিং রিকোয়েস্ট (`mode="requests"`) ও ইভেন্ট অগ্রগতি (`mode="events"`)
 * পরিচালনার সমন্বিত কম্পোনেন্ট।
 * ম্যানেজার ইনঅ্যাক্টিভ হলে কোনো অ্যাকশন বাটন কাজ করে না, এবং এখান থেকে কখনোই paymentStatus বদলানো যায় না।
 */
export function ManagerBookingsManager({ mode }: ManagerBookingsManagerProps) {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const managerId = session?.user?.id ?? null
  const managerStatus = useManagerStatus()
  const isManagerInactive = managerStatus?.isManagerInactive ?? false

  const [bookings, setBookings] = useState<Booking[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState<string>("")
  const [filters, setFilters] = useState<AppliedFilters>({
    search: "",
    status: mode === "requests" ? "Pending" : "all",
    page: 1,
  })
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [activeActionId, setActiveActionId] = useState<string | null>(null)
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [decisionModal, setDecisionModal] = useState<{
    booking: Booking
    decision: ManagerDecisionStatus
  } | null>(null)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)

  useEffect(() => {
    if (isSessionPending || !managerId) {
      return
    }

    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsLoading(true)
        setLoadError(null)
      }
    })

    requestManagerBookings(filters, controller.signal)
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
              : "Failed to load bookings."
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
  }, [filters, isSessionPending, managerId, reloadTick])

  // ইভেন্ট পেজে "all" থাকলে শুধু গ্রহণকৃত/চলমান/সম্পন্ন ইভেন্টগুলো দেখানো হয়
  const displayedBookings =
    mode === "events" && filters.status === "all"
      ? bookings.filter(
          (item) =>
            item.bookingStatus === "Confirmed" ||
            item.bookingStatus === "Preparation" ||
            item.bookingStatus === "In Progress" ||
            item.bookingStatus === "Completed"
        )
      : bookings

  function handleSearchSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFilters((prev) => ({ ...prev, search: searchInput, page: 1 }))
  }

  /**
   * Pending বুকিং গ্রহণ (Confirmed) অথবা প্রত্যাখ্যান (Rejected) করে।
   */
  async function handleConfirmDecision(): Promise<void> {
    if (!decisionModal || isManagerInactive) {
      return
    }

    const { booking, decision } = decisionModal
    setActiveActionId(booking._id)
    setFeedback(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/bookings/${booking._id}/decision`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ decision }),
        }
      )

      const payload = await safeParseJson<Booking>(response)

      if (!response.ok || !payload?.success) {
        const message =
          payload?.message || "Could not update booking decision."
        setFeedback({
          type: "error",
          message,
        })
        toast.error(message)
        return
      }

      const message =
        decision === "Confirmed"
          ? "Booking accepted and confirmed."
          : "Booking request rejected."
      setFeedback({
        type: "success",
        message,
      })
      toast.success(message)
      setDecisionModal(null)
      if (selectedBooking?._id === booking._id && payload.data) {
        setSelectedBooking(payload.data)
      }
      setReloadTick((prev) => prev + 1)
    } catch {
      const message = "Could not reach the server. Please try again."
      setFeedback({
        type: "error",
        message,
      })
      toast.error(message)
    } finally {
      setActiveActionId(null)
    }
  }

  /**
   * ইভেন্টের অগ্রগতি কঠোরভাবে এক ধাপ করে সামনে এগিয়ে নেয়।
   */
  async function handleAdvanceStatus(
    booking: Booking,
    nextStatus: ManagerProgressStatus
  ): Promise<void> {
    if (isManagerInactive) {
      return
    }

    setActiveActionId(booking._id)
    setFeedback(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/bookings/${booking._id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ bookingStatus: nextStatus }),
        }
      )

      const payload = await safeParseJson<Booking>(response)

      if (!response.ok || !payload?.success || !payload.data) {
        const message = payload?.message || "Could not update event status."
        setFeedback({
          type: "error",
          message,
        })
        toast.error(message)
        return
      }

      const message = `Event status moved to ${nextStatus}.`
      setFeedback({
        type: "success",
        message,
      })
      toast.success(message)
      if (selectedBooking?._id === booking._id) {
        setSelectedBooking(payload.data)
      }
      setReloadTick((prev) => prev + 1)
    } catch {
      const message = "Could not reach the server. Please try again."
      setFeedback({
        type: "error",
        message,
      })
      toast.error(message)
    } finally {
      setActiveActionId(null)
    }
  }

  const totalBookings = meta?.total ?? displayedBookings.length
  const totalPages = meta?.totalPages ?? 0
  const statusItems =
    mode === "requests" ? REQUEST_STATUS_ITEMS : EVENT_STATUS_ITEMS
  const PageIcon = mode === "requests" ? ClipboardList : CalendarCheck

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* হেডার */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <PageIcon className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
              {mode === "requests" ? "Booking Requests" : "Event Progress"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {mode === "requests"
                ? "Review incoming customer booking requests and confirm or reject pending bookings."
                : "Advance confirmed events step by step through Preparation, In Progress, and Completed."}
            </p>
          </div>
        </div>
      </div>

      {/* ফিডব্যাক */}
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
                placeholder="Search by package, event type, or venue..."
                className="h-9 bg-background pl-9 text-sm"
              />
            </div>

            <Button type="submit" variant="outline" className="h-9 px-4 text-sm">
              Search
            </Button>

            <div className="w-full md:w-52">
              <Select
                value={filters.status}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    status: (value ?? "all") as StatusFilter,
                    page: 1,
                  }))
                }
                items={statusItems}
              >
                <SelectTrigger className="w-full bg-background data-[size=default]:h-9">
                  <SelectValue placeholder="Filter status" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(statusItems).map(([val, label]) => (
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
      ) : displayedBookings.length === 0 ? (
        <Card className="rounded-xl bg-card py-12 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-3 px-6">
            <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <PageIcon className="size-6" aria-hidden="true" />
            </div>
            <h2 className="font-heading text-xl font-semibold text-foreground">
              {mode === "requests"
                ? "No Booking Requests Found"
                : "No Active or Completed Events"}
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {mode === "requests"
                ? "Customer booking requests matching your filter will appear here."
                : "Confirmed bookings will appear here so you can update event progress step by step."}
            </p>
            {filters.status !== "all" && (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setFilters((prev) => ({ ...prev, status: "all", page: 1 }))
                }
                className="h-9 px-4 text-sm"
              >
                Show All
              </Button>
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
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Date &amp; Guests</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {displayedBookings.map((booking) => {
                  const nextAction = NEXT_PROGRESS_ACTION[booking.bookingStatus]
                  const isBusy = activeActionId === booking._id

                  return (
                    <tr
                      key={booking._id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-foreground">
                          {booking.packageSnapshot.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {booking.eventType}
                        </p>
                        {booking.isFlagged && (
                          <FlaggedBookingBadge className="mt-1" />
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-foreground">
                          {booking.customerId.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {booking.customerId.phone || booking.customerId.email}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-muted-foreground">
                        <p className="whitespace-nowrap text-foreground">
                          {formatEventDate(booking.eventDate, false)}
                        </p>
                        <p className="tabular-nums">
                          {booking.guestCount} guests
                        </p>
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
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedBooking(booking)}
                            className="h-8 px-2.5 text-xs"
                          >
                            <Eye className="size-3.5" aria-hidden="true" />
                            Details
                          </Button>

                          {booking.bookingStatus === "Pending" && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={isManagerInactive || isBusy}
                                onClick={() =>
                                  setDecisionModal({
                                    booking,
                                    decision: "Confirmed",
                                  })
                                }
                                className="h-8 bg-emerald-600 px-3 text-xs text-white hover:bg-emerald-700"
                              >
                                <Check className="size-3.5" aria-hidden="true" />
                                Accept
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isManagerInactive || isBusy}
                                onClick={() =>
                                  setDecisionModal({
                                    booking,
                                    decision: "Rejected",
                                  })
                                }
                                className="h-8 border-rose-200 px-3 text-xs text-rose-700 hover:bg-rose-50"
                              >
                                <X className="size-3.5" aria-hidden="true" />
                                Reject
                              </Button>
                            </>
                          )}

                          {nextAction && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isManagerInactive || isBusy}
                              onClick={() =>
                                handleAdvanceStatus(booking, nextAction.status)
                              }
                              className="h-8 px-3 text-xs hover:bg-primary-hover"
                            >
                              {isBusy ? (
                                <Loader2
                                  className="size-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ArrowRight
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              )}
                              {nextAction.label}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* মোবাইল কার্ড ভিউ */}
          <div className="divide-y divide-border md:hidden">
            {displayedBookings.map((booking) => {
              const nextAction = NEXT_PROGRESS_ACTION[booking.bookingStatus]
              const isBusy = activeActionId === booking._id

              return (
                <div key={booking._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {booking.packageSnapshot.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {booking.customerId.name} • {booking.eventType}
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

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedBooking(booking)}
                      className="h-8 px-3 text-xs"
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      Details
                    </Button>

                    {booking.bookingStatus === "Pending" && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          disabled={isManagerInactive || isBusy}
                          onClick={() =>
                            setDecisionModal({ booking, decision: "Confirmed" })
                          }
                          className="h-8 bg-emerald-600 px-3 text-xs text-white hover:bg-emerald-700"
                        >
                          Accept
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isManagerInactive || isBusy}
                          onClick={() =>
                            setDecisionModal({ booking, decision: "Rejected" })
                          }
                          className="h-8 border-rose-200 px-3 text-xs text-rose-700 hover:bg-rose-50"
                        >
                          Reject
                        </Button>
                      </>
                    )}

                    {nextAction && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isManagerInactive || isBusy}
                        onClick={() =>
                          handleAdvanceStatus(booking, nextAction.status)
                        }
                        className="h-8 px-3 text-xs hover:bg-primary-hover"
                      >
                        {nextAction.label}
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* পেজিনেশন */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-3.5 text-xs text-muted-foreground sm:flex-row">
            <span className="tabular-nums">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {displayedBookings.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">
                {totalBookings}
              </span>{" "}
              records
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

      {/* ডান পাশের বিস্তারিত ড্রয়ার */}
      <Sheet
        open={Boolean(selectedBooking)}
        onOpenChange={(open) => {
          if (!open) setSelectedBooking(null)
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selectedBooking && (
            <>
              <SheetHeader>
                <SheetTitle className="font-heading text-xl">
                  {selectedBooking.packageSnapshot.name}
                </SheetTitle>
                <SheetDescription>
                  Booking ID: {selectedBooking._id}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 px-4 pb-6 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <BookingStatusBadge status={selectedBooking.bookingStatus} />
                  <PaymentStatusBadge status={selectedBooking.paymentStatus} />
                  {selectedBooking.isFlagged && <FlaggedBookingBadge />}
                </div>

                {selectedBooking.isFlagged && selectedBooking.flagReason && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <Flag
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Flag reason: {selectedBooking.flagReason}</span>
                  </div>
                )}

                <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-4">
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Customer Contact
                  </p>
                  <p className="font-semibold text-foreground">
                    {selectedBooking.customerId.name}
                  </p>
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Mail className="size-3.5" aria-hidden="true" />
                    {selectedBooking.customerId.email}
                  </p>
                  {selectedBooking.customerId.phone && (
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Phone className="size-3.5" aria-hidden="true" />
                      {selectedBooking.customerId.phone}
                    </p>
                  )}
                </div>

                <dl className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">Event Type</dt>
                    <dd className="font-medium text-foreground">
                      {selectedBooking.eventType}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">Event Date</dt>
                    <dd className="font-medium text-foreground">
                      {formatEventDate(selectedBooking.eventDate)}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="size-3.5" aria-hidden="true" />
                      Location
                    </dt>
                    <dd className="text-right font-medium text-foreground">
                      {selectedBooking.location}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">Guests</dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {selectedBooking.guestCount}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">Rate / Person</dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {formatBdtAmount(
                        selectedBooking.packageSnapshot.pricePerPerson
                      )}
                    </dd>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between gap-2 text-base">
                    <dt className="font-semibold text-foreground">
                      Server Total
                    </dt>
                    <dd className="font-bold text-gold tabular-nums">
                      {formatBdtAmount(selectedBooking.totalAmount)}
                    </dd>
                  </div>
                </dl>

                {selectedBooking.specialInstructions && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                      Special Instructions
                    </p>
                    <p className="rounded-lg bg-muted/40 p-3 text-xs leading-relaxed whitespace-pre-line text-foreground">
                      {selectedBooking.specialInstructions}
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Snapshot Menu ({selectedBooking.packageSnapshot.menuItems.length})
                  </p>
                  <div className="space-y-2">
                    {selectedBooking.packageSnapshot.menuItems.map(
                      (item, idx) => (
                        <div
                          key={`${item.name}-${idx}`}
                          className="rounded-lg border border-border p-2.5 text-xs"
                        >
                          <p className="font-semibold text-foreground">
                            {item.name}
                          </p>
                          <p className="text-gold">{item.foodCategory}</p>
                        </div>
                      )
                    )}
                  </div>
                </div>

                <p className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                  Managers cannot manually mark a booking as{" "}
                  <strong className="text-foreground">Paid</strong>. Payment
                  status updates automatically only after server-side gateway
                  verification.
                </p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Accept / Reject কনফার্মেশন ডায়ালগ */}
      {decisionModal && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="manager-decision-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <Card className="w-full max-w-md rounded-xl bg-card py-0 shadow-xl ring-1 ring-border">
            <CardContent className="space-y-4 p-6">
              <div className="space-y-1.5">
                <h2
                  id="manager-decision-title"
                  className="font-heading text-lg font-semibold text-foreground"
                >
                  {decisionModal.decision === "Confirmed"
                    ? "Accept Booking Request?"
                    : "Reject Booking Request?"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {decisionModal.decision === "Confirmed"
                    ? `Confirm catering for ${decisionModal.booking.customerId.name} (${decisionModal.booking.guestCount} guests, ${formatBdtAmount(decisionModal.booking.totalAmount)})?`
                    : `Reject this pending request from ${decisionModal.booking.customerId.name}? This action cannot be undone.`}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={activeActionId === decisionModal.booking._id}
                  onClick={() => setDecisionModal(null)}
                  className="h-9 px-4 text-sm"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={activeActionId === decisionModal.booking._id}
                  onClick={handleConfirmDecision}
                  className={cn(
                    "h-9 px-4 text-sm text-white",
                    decisionModal.decision === "Confirmed"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  )}
                >
                  {activeActionId === decisionModal.booking._id ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Saving...
                    </>
                  ) : decisionModal.decision === "Confirmed" ? (
                    "Yes, Accept"
                  ) : (
                    "Yes, Reject"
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
