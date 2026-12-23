"use client"

import { authFetch } from "@/lib/api-auth"
import { toast } from "sonner"
import { useEffect, useState, type SubmitEvent } from "react"
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Flag,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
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
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ApiResponse, PaginationMeta } from "@/types/api.types"
import type {
  AdminModerationStatus,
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
type FlagFilter = "all" | "flagged" | "unflagged"
type OverrideStatusChoice = "keep" | AdminModerationStatus

interface AppliedFilters {
  search: string
  bookingStatus: BookingStatusFilter
  paymentStatus: PaymentStatusFilter
  flagFilter: FlagFilter
  page: number
}

interface ModerationDraft {
  isFlagged: boolean
  flagReason: string
  adminNote: string
  overrideStatus: OverrideStatusChoice
}

const DEFAULT_FILTERS: AppliedFilters = {
  search: "",
  bookingStatus: "all",
  paymentStatus: "all",
  flagFilter: "all",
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

const FLAG_FILTER_ITEMS: Record<FlagFilter, string> = {
  all: "All Flags",
  flagged: "Flagged Only",
  unflagged: "Not Flagged",
}

const OVERRIDE_STATUS_ITEMS: Record<OverrideStatusChoice, string> = {
  keep: "Keep Current Status",
  Cancelled: "Cancel Booking",
  Rejected: "Reject Booking",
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
 * অ্যাডমিন মডারেশনের জন্য প্ল্যাটফর্মের সব বুকিংয়ের ফিল্টার্ড তালিকা আনে।
 */
async function requestAdminBookings(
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
  if (filters.flagFilter === "flagged") {
    params.set("isFlagged", "true")
  } else if (filters.flagFilter === "unflagged") {
    params.set("isFlagged", "false")
  }

  const response = await authFetch(
    `${API_BASE_URL}/api/v1/bookings?${params.toString()}`,
    {
      cache: "no-store",
      credentials: "include",
      signal,
    }
  )

  const payload = await safeParseJson<Booking[]>(response)

  if (!response.ok || !payload?.success || !Array.isArray(payload.data)) {
    throw new Error(
      payload?.message || "Failed to load platform bookings. Please try again."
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
 * অ্যাডমিন ড্যাশবোর্ডের Bookings মনিটরিং ও মডারেশন কম্পোনেন্ট।
 * সব বুকিং ফিল্টার, রিপোর্টেড/সন্দেহজনক বুকিং ফ্ল্যাগ, অ্যাডমিন নোট সংযোজন এবং
 * প্রয়োজনে অসম্পূর্ণ ও অপরিশোধিত বুকিং বাতিল/প্রত্যাখ্যান করার সুবিধা দেয়।
 */
export function AdminBookingsManager() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState<string>("")
  const [filters, setFilters] = useState<AppliedFilters>(DEFAULT_FILTERS)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [draft, setDraft] = useState<ModerationDraft>({
    isFlagged: false,
    flagReason: "",
    adminNote: "",
    overrideStatus: "keep",
  })
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [sheetError, setSheetError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsLoading(true)
        setLoadError(null)
      }
    })

    requestAdminBookings(filters, controller.signal)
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
              : "Failed to load platform bookings."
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
  }, [filters, reloadTick])

  function openModerationSheet(booking: Booking): void {
    setSelectedBooking(booking)
    setDraft({
      isFlagged: booking.isFlagged,
      flagReason: booking.flagReason ?? "",
      adminNote: booking.adminNote ?? "",
      overrideStatus: "keep",
    })
    setSheetError(null)
  }

  function handleSearchSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFilters((prev) => ({ ...prev, search: searchInput, page: 1 }))
  }

  /**
   * PATCH /api/v1/bookings/:id/moderate কল করে ফ্ল্যাগ, নোট ও ঐচ্ছিক স্ট্যাটাস সংরক্ষণ করে।
   */
  async function handleSaveModeration(
    event: SubmitEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault()
    if (!selectedBooking) {
      return
    }

    setIsSaving(true)
    setSheetError(null)
    setFeedback(null)

    const body: {
      isFlagged: boolean
      flagReason: string
      adminNote: string
      bookingStatus?: AdminModerationStatus
    } = {
      isFlagged: draft.isFlagged,
      flagReason: draft.flagReason.trim(),
      adminNote: draft.adminNote.trim(),
    }

    if (draft.overrideStatus !== "keep") {
      body.bookingStatus = draft.overrideStatus
    }

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/bookings/${selectedBooking._id}/moderate`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(body),
        }
      )

      const payload = await safeParseJson<Booking>(response)

      if (!response.ok || !payload?.success || !payload.data) {
        const message =
          payload?.message || "Failed to update booking moderation."
        setSheetError(message)
        toast.error(message)
        return
      }

      const message = "Booking moderation updated successfully."
      setFeedback({
        type: "success",
        message,
      })
      toast.success(message)
      setSelectedBooking(null)
      setReloadTick((prev) => prev + 1)
    } catch {
      const message = "Could not reach the server. Please try again."
      setSheetError(message)
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  const totalBookings = meta?.total ?? bookings.length
  const totalPages = meta?.totalPages ?? 0
  const canOverrideSelected =
    selectedBooking !== null &&
    selectedBooking.bookingStatus !== "Completed" &&
    selectedBooking.paymentStatus !== "Paid"

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* হেডার */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <ClipboardList className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
              Bookings Moderation
            </h1>
            <p className="text-sm text-muted-foreground">
              Monitor all platform bookings, flag suspicious requests, and
              manage disputes.
            </p>
          </div>
        </div>
        <div className="shrink-0 rounded-lg border border-border bg-card px-3.5 py-2 text-sm text-muted-foreground shadow-sm tabular-nums">
          Total:{" "}
          <span className="font-semibold text-foreground">{totalBookings}</span>
        </div>
      </div>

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
            className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center"
          >
            <div className="relative md:col-span-4">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search package, event, or venue..."
                className="h-9 bg-background pl-9 text-sm"
              />
            </div>

            <div className="md:col-span-1">
              <Button
                type="submit"
                variant="outline"
                className="h-9 w-full px-3 text-sm"
              >
                Search
              </Button>
            </div>

            <div className="md:col-span-2">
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

            <div className="md:col-span-2">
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

            <div className="md:col-span-2">
              <Select
                value={filters.flagFilter}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    flagFilter: (value ?? "all") as FlagFilter,
                    page: 1,
                  }))
                }
                items={FLAG_FILTER_ITEMS}
              >
                <SelectTrigger className="w-full bg-background data-[size=default]:h-9">
                  <SelectValue placeholder="All Flags" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(FLAG_FILTER_ITEMS).map(([val, label]) => (
                    <SelectItem key={val} value={val}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end md:col-span-1">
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
            </div>
          </form>
        </CardContent>
      </Card>

      {/* বুকিং তালিকা */}
      {isLoading ? (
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
          <CardContent className="flex flex-col items-center gap-3 px-6">
            <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <ClipboardList className="size-6" aria-hidden="true" />
            </div>
            <h2 className="font-heading text-xl font-semibold text-foreground">
              No Bookings Found
            </h2>
            <p className="text-sm text-muted-foreground">
              No bookings matched your current search or moderation filters.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearchInput("")
                setFilters(DEFAULT_FILTERS)
              }}
              className="h-9 px-4 text-sm"
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <tr>
                  <th className="px-5 py-3.5">Package &amp; Event</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Manager</th>
                  <th className="px-5 py-3.5">Date &amp; Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {bookings.map((booking) => (
                  <tr
                    key={booking._id}
                    className={cn(
                      "transition-colors hover:bg-muted/30",
                      booking.isFlagged && "bg-rose-50/40"
                    )}
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-foreground">
                        {booking.packageSnapshot.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {booking.eventType} • {booking.guestCount} guests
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
                        {booking.customerId.email}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-foreground">
                        {booking.managerId.businessName ||
                          booking.managerId.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {booking.managerId.name}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p className="whitespace-nowrap text-foreground">
                        {formatEventDate(booking.eventDate, false)}
                      </p>
                      <p className="font-semibold text-gold tabular-nums">
                        {formatBdtAmount(booking.totalAmount)}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <BookingStatusBadge status={booking.bookingStatus} />
                    </td>
                    <td className="px-5 py-4">
                      <PaymentStatusBadge status={booking.paymentStatus} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openModerationSheet(booking)}
                        className="h-8 px-3 text-xs"
                      >
                        <ShieldAlert className="size-3.5" aria-hidden="true" />
                        Moderate
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* মোবাইল কার্ড ভিউ */}
          <div className="divide-y divide-border md:hidden">
            {bookings.map((booking) => (
              <div
                key={booking._id}
                className={cn("space-y-3 p-4", booking.isFlagged && "bg-rose-50/40")}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {booking.packageSnapshot.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {booking.customerId.name} →{" "}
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

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openModerationSheet(booking)}
                  className="h-8 w-full text-xs"
                >
                  <ShieldAlert className="size-3.5" aria-hidden="true" />
                  Moderate Booking
                </Button>
              </div>
            ))}
          </div>

          {/* পেজিনেশন */}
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

      {/* ডান পাশের অ্যাডমিন মডারেশন ড্রয়ার */}
      <Sheet
        open={Boolean(selectedBooking)}
        onOpenChange={(open) => {
          if (!open) setSelectedBooking(null)
        }}
      >
        <SheetContent className="flex w-full flex-col overflow-y-auto sm:max-w-lg">
          {selectedBooking && (
            <form
              onSubmit={handleSaveModeration}
              className="flex flex-1 flex-col"
            >
              <SheetHeader>
                <SheetTitle className="font-heading text-xl">
                  Moderate Booking
                </SheetTitle>
                <SheetDescription>
                  {selectedBooking.packageSnapshot.name} • ID:{" "}
                  {selectedBooking._id}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 px-4 py-4 text-sm">
                {sheetError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
                  >
                    <AlertCircle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{sheetError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <BookingStatusBadge status={selectedBooking.bookingStatus} />
                  <PaymentStatusBadge status={selectedBooking.paymentStatus} />
                  {selectedBooking.isFlagged && <FlaggedBookingBadge />}
                </div>

                <dl className="space-y-2 rounded-lg border border-border bg-muted/40 p-3.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Customer</dt>
                    <dd className="font-medium text-foreground">
                      {selectedBooking.customerId.name} (
                      {selectedBooking.customerId.email})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Provider</dt>
                    <dd className="font-medium text-foreground">
                      {selectedBooking.managerId.businessName ||
                        selectedBooking.managerId.name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Event</dt>
                    <dd className="font-medium text-foreground">
                      {selectedBooking.eventType} •{" "}
                      {formatEventDate(selectedBooking.eventDate, false)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Total Amount</dt>
                    <dd className="font-bold text-gold tabular-nums">
                      {formatBdtAmount(selectedBooking.totalAmount)} (
                      {selectedBooking.guestCount} guests)
                    </dd>
                  </div>
                </dl>

                <Separator />

                {/* ফ্ল্যাগ টগল */}
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border p-3 text-sm hover:bg-muted/40">
                  <input
                    type="checkbox"
                    checked={draft.isFlagged}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        isFlagged: event.target.checked,
                      }))
                    }
                    className="size-4 accent-primary"
                  />
                  <Flag className="size-4 text-rose-600" aria-hidden="true" />
                  <span className="font-medium text-foreground">
                    Flag this booking for review
                  </span>
                </label>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="mod-flag-reason" className="text-xs">
                      Flag Reason
                    </Label>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {draft.flagReason.length}/500
                    </span>
                  </div>
                  <textarea
                    id="mod-flag-reason"
                    rows={3}
                    maxLength={500}
                    value={draft.flagReason}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        flagReason: event.target.value,
                      }))
                    }
                    placeholder="Reason for flagging this booking (leave empty to clear)..."
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="mod-admin-note" className="text-xs">
                      Internal Admin Note
                    </Label>
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {draft.adminNote.length}/1000
                    </span>
                  </div>
                  <textarea
                    id="mod-admin-note"
                    rows={3}
                    maxLength={1000}
                    value={draft.adminNote}
                    onChange={(event) =>
                      setDraft((prev) => ({
                        ...prev,
                        adminNote: event.target.value,
                      }))
                    }
                    placeholder="Internal resolution note (leave empty to clear)..."
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mod-override-status" className="text-xs">
                    Override Booking Status
                  </Label>
                  <Select
                    value={draft.overrideStatus}
                    disabled={!canOverrideSelected}
                    onValueChange={(value) =>
                      setDraft((prev) => ({
                        ...prev,
                        overrideStatus: (value ?? "keep") as OverrideStatusChoice,
                      }))
                    }
                    items={OVERRIDE_STATUS_ITEMS}
                  >
                    <SelectTrigger
                      id="mod-override-status"
                      className="w-full bg-background data-[size=default]:h-9"
                    >
                      <SelectValue placeholder="Keep Current Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(OVERRIDE_STATUS_ITEMS).map(
                        ([val, label]) => (
                          <SelectItem key={val} value={val}>
                            {label}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                  {!canOverrideSelected && (
                    <p className="text-xs text-muted-foreground">
                      Completed or Paid bookings cannot be cancelled or rejected
                      via moderation.
                    </p>
                  )}
                </div>
              </div>

              <SheetFooter className="border-t border-border px-4 py-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() => setSelectedBooking(null)}
                  className="h-9 px-4 text-sm"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-9 px-5 text-sm hover:bg-primary-hover"
                >
                  {isSaving ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Saving...
                    </>
                  ) : (
                    "Save Moderation"
                  )}
                </Button>
              </SheetFooter>
            </form>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
