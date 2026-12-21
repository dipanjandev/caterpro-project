"use client"

import { useEffect, useState } from "react"
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  Mail,
  MapPin,
  Phone,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Store,
  User,
  Users,
} from "lucide-react"

import {
  BookingStatusBadge,
  formatBdtAmount,
  formatEventDate,
  PaymentStatusBadge,
} from "@/components/bookings/BookingStatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import type { ApiResponse, PaginationMeta } from "@/types/api.types"
import type { PaymentRecord, PaymentRecordStatus } from "@/types/payment.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")
const PAGE_LIMIT = 10

type PaymentStatusFilter = "all" | PaymentRecordStatus

interface PaymentsTableManagerProps {
  role: "manager" | "admin"
}

const STATUS_FILTER_ITEMS: Record<PaymentStatusFilter, string> = {
  all: "All Statuses",
  Pending: "Pending",
  Paid: "Paid",
  Failed: "Failed",
  Refunded: "Refunded",
}

/**
 * সার্ভার থেকে আসা JSON রেসপন্স নিরাপদভাবে পার্স করে।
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
 * ম্যানেজার বা অ্যাডমিনের জন্য পেজিনেটেড ও স্ট্যাটাস-ফিল্টার্ড পেমেন্ট তালিকা ব্যাকএন্ড থেকে আনে।
 */
async function requestPayments(
  role: "manager" | "admin",
  statusFilter: PaymentStatusFilter,
  page: number,
  managerId: string | null,
  signal?: AbortSignal
): Promise<{ payments: PaymentRecord[]; meta: PaginationMeta }> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_LIMIT),
  })

  if (statusFilter !== "all") {
    params.set("status", statusFilter)
  }

  let endpoint = `${API_BASE_URL}/api/v1/payments`
  if (role === "manager") {
    if (!managerId) {
      throw new Error("Manager session not found.")
    }
    params.set("managerId", managerId)
    endpoint = `${API_BASE_URL}/api/v1/payments/manager`
  }

  const response = await fetch(`${endpoint}?${params.toString()}`, {
    cache: "no-store",
    credentials: "include",
    signal,
  })

  const payload = await safeParseJson<PaymentRecord[]>(response)

  if (!response.ok || !payload?.success || !Array.isArray(payload.data)) {
    throw new Error(
      payload?.message || "Failed to load payment records. Please try again."
    )
  }

  return {
    payments: payload.data,
    meta: payload.meta ?? {
      page,
      limit: PAGE_LIMIT,
      total: payload.data.length,
      totalPages: payload.data.length > 0 ? 1 : 0,
    },
  }
}

/**
 * ম্যানেজার (`Payments`) ও অ্যাডমিন (`Transactions`) ড্যাশবোর্ডের শেয়ার্ড রিড-অনলি পেমেন্ট টেবিল।
 * নিরাপত্তা নীতি: এখান থেকে কোনো পেমেন্ট ম্যানুয়ালি Paid করা যায় না — শুধু Stripe সার্ভার যাচাইয়ে Paid হয়।
 */
export function PaymentsTableManager({ role }: PaymentsTableManagerProps) {
  const isAdmin = role === "admin"
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const managerId = session?.user?.id ?? null

  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>("all")
  const [page, setPage] = useState<number>(1)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(
    null
  )

  useEffect(() => {
    // ম্যানেজার রুটে সেশন থেকে managerId পাওয়ার আগে API কল করা হয় না
    if (!isAdmin && (isSessionPending || !managerId)) {
      return
    }

    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsLoading(true)
        setLoadError(null)
      }
    })

    requestPayments(role, statusFilter, page, managerId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setPayments(result.payments)
          setMeta(result.meta)
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Failed to load payment records."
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
  }, [
    isAdmin,
    isSessionPending,
    managerId,
    page,
    reloadTick,
    role,
    statusFilter,
  ])

  const totalCount = meta?.total ?? 0
  const totalPages = meta?.totalPages ?? 0
  const showWaitingForSession = !isAdmin && isSessionPending
  const showMissingManagerSession = !isAdmin && !isSessionPending && !managerId

  const rangeStart = totalCount === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1
  const rangeEnd = Math.min(page * PAGE_LIMIT, totalCount)

  /**
   * স্ট্যাটাস ফিল্টার বদলালে পেজ সবসময় ১-এ রিসেট করে নতুন তালিকা আনে।
   */
  function handleStatusChange(nextValue: string | null): void {
    const resolved = (nextValue ?? "all") as PaymentStatusFilter
    setStatusFilter(resolved)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      {/* পেজ হেডার ও মোট লেনদেন সংখ্যা */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary ring-1 ring-primary/15">
            {isAdmin ? (
              <ReceiptText className="size-5" aria-hidden="true" />
            ) : (
              <CreditCard className="size-5" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {isAdmin ? "Transactions" : "Payments"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isAdmin
                ? "Monitor all Stripe payment transactions across the CaterPro platform."
                : "Track verified Stripe payments received for your completed catering bookings."}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg bg-card px-3.5 py-2 text-sm font-medium text-foreground shadow-xs ring-1 ring-border">
          <span className="text-muted-foreground">Total:</span>
          <span className="font-semibold tabular-nums">{totalCount}</span>
        </div>
      </div>

      {/* ফিল্টার ও রিফ্রেশ বার */}
      <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
            <ShieldCheck
              className="size-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <span>
              Read-only ledger — status updates only via Stripe server
              verification.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={statusFilter}
              items={STATUS_FILTER_ITEMS}
              onValueChange={handleStatusChange}
            >
              <SelectTrigger
                aria-label="Filter payments by status"
                className="h-9 w-40 rounded-lg bg-background text-sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_FILTER_ITEMS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Refresh payments"
              onClick={() => setReloadTick((prev) => prev + 1)}
              disabled={isLoading || showWaitingForSession}
              className="size-9 rounded-lg"
            >
              <RefreshCw
                className={isLoading ? "size-4 animate-spin" : "size-4"}
                aria-hidden="true"
              />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* এরর বার্তা */}
      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          <div className="flex items-center gap-2">
            <AlertCircle
              className="size-4 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <span>{loadError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadTick((prev) => prev + 1)}
            className="h-8 rounded-lg border-rose-300 bg-white text-xs text-rose-800 hover:bg-rose-50"
          >
            Try Again
          </Button>
        </div>
      )}

      {/* মূল ডেটা টেবিল কার্ড */}
      <Card className="overflow-hidden rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
        {showWaitingForSession || isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : showMissingManagerSession ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
            <AlertCircle className="size-10 text-rose-600" aria-hidden="true" />
            <h2 className="font-heading text-xl font-semibold text-foreground">
              Session Not Found
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              Please sign in again with your manager account to view received
              payments.
            </p>
          </div>
        ) : payments.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary ring-1 ring-primary/15">
              <ReceiptText className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                No {statusFilter === "all" ? "" : `${statusFilter} `}
                {isAdmin ? "transactions" : "payments"} yet
              </h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                {statusFilter !== "all"
                  ? "Try switching the status filter to view other payment records."
                  : isAdmin
                    ? "Stripe transactions will appear here once customers pay for completed bookings."
                    : "Customer payments for your completed bookings will appear here automatically."}
              </p>
            </div>
            {statusFilter !== "all" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleStatusChange("all")}
                className="mt-1 h-8 rounded-lg px-4 text-xs"
              >
                Show All Statuses
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-195 border-collapse text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Transaction</th>
                    <th className="px-4 py-3.5">Booking &amp; Package</th>
                    <th className="px-4 py-3.5">Customer</th>
                    {isAdmin && <th className="px-4 py-3.5">Caterer</th>}
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {payments.map((payment) => (
                    <tr
                      key={payment._id}
                      className="transition-colors hover:bg-muted/25"
                    >
                      <td className="px-5 py-4 align-middle">
                        <p className="font-mono text-xs font-semibold text-foreground">
                          {payment.transactionId}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <CreditCard className="size-3" aria-hidden="true" />
                          Stripe
                        </p>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <p className="max-w-50 truncate font-medium text-foreground">
                          {payment.bookingId?.packageSnapshot?.name ||
                            "Catering Package"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {payment.bookingId?.eventType || "Event"} ·{" "}
                          <span className="tabular-nums">
                            {payment.bookingId?.guestCount ?? 0} guests
                          </span>
                        </p>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <p className="font-medium text-foreground">
                          {payment.customerId?.name || "Customer"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {payment.customerId?.email || "—"}
                        </p>
                      </td>

                      {isAdmin && (
                        <td className="px-4 py-4 align-middle">
                          <p className="max-w-45 truncate font-medium text-foreground">
                            {payment.managerId?.businessName ||
                              payment.managerId?.name ||
                              "Manager"}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {payment.managerId?.email || "—"}
                          </p>
                        </td>
                      )}

                      <td className="px-4 py-4 align-middle">
                        <span className="font-semibold text-gold tabular-nums">
                          {formatBdtAmount(payment.amount)}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <PaymentStatusBadge status={payment.status} />
                      </td>

                      <td className="px-4 py-4 align-middle text-xs whitespace-nowrap text-muted-foreground">
                        {formatEventDate(
                          payment.paidAt ?? payment.createdAt,
                          false
                        )}
                      </td>

                      <td className="px-5 py-4 text-right align-middle">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedPayment(payment)}
                          className="h-8 gap-1.5 rounded-lg px-3 text-xs font-medium"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* পেজিনেশন ফুটার */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5 text-xs text-muted-foreground">
              <p>
                Showing{" "}
                <span className="font-medium text-foreground tabular-nums">
                  {rangeStart}–{rangeEnd}
                </span>{" "}
                of{" "}
                <span className="font-medium text-foreground tabular-nums">
                  {totalCount}
                </span>{" "}
                {isAdmin ? "transactions" : "payments"}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="h-8 gap-1 rounded-lg px-3 text-xs"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </Button>
                <span className="px-1 font-medium text-foreground tabular-nums">
                  Page {page} of {Math.max(1, totalPages)}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={totalPages === 0 || page >= totalPages}
                  onClick={() => setPage((prev) => prev + 1)}
                  className="h-8 gap-1 rounded-lg px-3 text-xs"
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* নির্দিষ্ট লেনদেনের রিড-অনলি বিস্তারিত দেখার সাইড শিট */}
      <Sheet
        open={Boolean(selectedPayment)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedPayment(null)
          }
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="font-heading text-xl font-bold text-foreground">
              Payment Details
            </SheetTitle>
            <SheetDescription>
              Verified Stripe transaction summary (read-only record).
            </SheetDescription>
          </SheetHeader>

          {selectedPayment && (
            <div className="space-y-5 p-4 text-sm">
              {/* মূল টাকার অঙ্ক ও স্ট্যাটাস */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/70 p-4">
                <div>
                  <p className="text-xs text-muted-foreground">Total Amount</p>
                  <p className="mt-0.5 text-2xl font-bold text-gold tabular-nums">
                    {formatBdtAmount(selectedPayment.amount)}
                  </p>
                </div>
                <PaymentStatusBadge status={selectedPayment.status} />
              </div>

              {/* ট্রানজেকশন মেটাডাটা */}
              <dl className="space-y-3">
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Transaction ID
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs font-semibold break-all text-foreground">
                    {selectedPayment.transactionId}
                  </dd>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-xs text-muted-foreground">Method</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-foreground">
                      <CreditCard
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                      Stripe Checkout
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {selectedPayment.paidAt ? "Paid On" : "Created On"}
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatEventDate(
                        selectedPayment.paidAt ?? selectedPayment.createdAt
                      )}
                    </dd>
                  </div>
                </div>
              </dl>

              <Separator />

              {/* সংশ্লিষ্ট বুকিং তথ্য */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold tracking-widest text-gold uppercase">
                    Booking Summary
                  </p>
                  {selectedPayment.bookingId?.bookingStatus && (
                    <BookingStatusBadge
                      status={selectedPayment.bookingId.bookingStatus}
                    />
                  )}
                </div>
                <p className="font-heading text-lg font-semibold text-foreground">
                  {selectedPayment.bookingId?.packageSnapshot?.name ||
                    "Catering Package"}
                </p>
                <dl className="space-y-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar
                      className="size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="text-foreground">
                      {selectedPayment.bookingId?.eventType || "Event"} ·{" "}
                      {formatEventDate(selectedPayment.bookingId?.eventDate)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users
                      className="size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="text-foreground tabular-nums">
                      {selectedPayment.bookingId?.guestCount ?? 0} guests
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="text-foreground">
                      {selectedPayment.bookingId?.location || "—"}
                    </span>
                  </div>
                </dl>
              </div>

              <Separator />

              {/* কাস্টমার তথ্য */}
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-widest text-gold uppercase">
                  Customer
                </p>
                <div className="space-y-1.5 text-xs">
                  <p className="flex items-center gap-2 font-medium text-foreground">
                    <User
                      className="size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {selectedPayment.customerId?.name || "—"}
                  </p>
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                    {selectedPayment.customerId?.email || "—"}
                  </p>
                  {selectedPayment.customerId?.phone && (
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                      {selectedPayment.customerId.phone}
                    </p>
                  )}
                </div>
              </div>

              {/* অ্যাডমিন ভিউতে ক্যাটারার/ম্যানেজার তথ্যও দেখানো হয় */}
              {isAdmin && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <p className="text-xs font-semibold tracking-widest text-gold uppercase">
                      Caterer / Manager
                    </p>
                    <div className="space-y-1.5 text-xs">
                      <p className="flex items-center gap-2 font-medium text-foreground">
                        <Store
                          className="size-3.5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        {selectedPayment.managerId?.businessName ||
                          selectedPayment.managerId?.name ||
                          "—"}
                      </p>
                      <p className="flex items-center gap-2 text-muted-foreground">
                        <Mail
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        {selectedPayment.managerId?.email || "—"}
                      </p>
                      {selectedPayment.managerId?.phone && (
                        <p className="flex items-center gap-2 text-muted-foreground">
                          <Phone
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          {selectedPayment.managerId.phone}
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-900">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <span>
                  Payment status cannot be edited manually. Only verified Stripe
                  Checkout sessions update this record to Paid.
                </span>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
