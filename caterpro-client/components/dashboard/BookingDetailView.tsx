"use client"

import { authFetch } from "@/lib/api-auth"
import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Flag,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Store,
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
import { BookingReviewCard } from "@/components/reviews/BookingReviewCard"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { Booking } from "@/types/booking.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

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
 * একটি বুকিংয়ের সম্পূর্ণ বিস্তারিত, স্থির `packageSnapshot`, ইভেন্ট অগ্রগতির স্টেপার,
 * পেমেন্ট স্ট্যাটাস এবং `Pending` অবস্থায় বাতিলের সুবিধা দেখায়।
 */
export function BookingDetailView({ bookingId }: { bookingId: string }) {
  const [booking, setBooking] = useState<Booking | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [showCancelModal, setShowCancelModal] = useState<boolean>(false)
  const [isCancelling, setIsCancelling] = useState<boolean>(false)
  const [actionMessage, setActionMessage] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsLoading(true)
        setErrorMessage(null)
      }
    })

    authFetch(`${API_BASE_URL}/api/v1/bookings/${bookingId}`, {
      cache: "no-store",
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await safeParseJson<Booking>(response)
        if (!controller.signal.aborted) {
          if (!response.ok || !payload?.success || !payload.data) {
            setErrorMessage(payload?.message || "Booking not found.")
          } else {
            setBooking(payload.data)
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setErrorMessage(
            "Could not connect to the server. Please try again."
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
  }, [bookingId, reloadTick])

  /**
   * নিশ্চিত হওয়ার পর Pending বুকিংটি বাতিল করে এবং আপডেটকৃত ডেটা দেখায়।
   */
  async function handleConfirmCancel(): Promise<void> {
    if (!booking) {
      return
    }

    setIsCancelling(true)
    setActionMessage(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/bookings/${booking._id}/cancel`,
        {
          method: "PATCH",
          credentials: "include",
        }
      )

      const payload = await safeParseJson<Booking>(response)

      if (!response.ok || !payload?.success || !payload.data) {
        setActionMessage({
          type: "error",
          text: payload?.message || "Unable to cancel this booking.",
        })
        return
      }

      setBooking(payload.data)
      setShowCancelModal(false)
      setActionMessage({
        type: "success",
        text: "Your booking has been cancelled.",
      })
    } catch {
      setActionMessage({
        type: "error",
        text: "Could not reach the server. Please try again.",
      })
    } finally {
      setIsCancelling(false)
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Skeleton className="h-8 w-40 rounded-lg" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    )
  }

  if (errorMessage || !booking) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/dashboard/customer/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to My Bookings
        </Link>
        <Card className="rounded-xl bg-card py-10 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-4 px-6">
            <AlertCircle className="size-10 text-rose-600" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="font-heading text-2xl font-semibold text-foreground">
                Booking Unavailable
              </h1>
              <p className="text-sm text-muted-foreground">
                {errorMessage || "The requested booking could not be loaded."}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                onClick={() => setReloadTick((prev) => prev + 1)}
                className="h-9 px-5 text-sm hover:bg-primary-hover"
              >
                Try Again
              </Button>
              <Link
                href="/dashboard/customer/bookings"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-9 rounded-lg px-5 text-sm"
                )}
              >
                My Bookings
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isPayable =
    booking.bookingStatus === "Completed" && booking.paymentStatus !== "Paid"

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/customer/bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to My Bookings
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <BookingStatusBadge status={booking.bookingStatus} />
          <PaymentStatusBadge status={booking.paymentStatus} />
          {booking.isFlagged && <FlaggedBookingBadge />}
        </div>
      </div>

      {actionMessage && (
        <div
          role={actionMessage.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm",
            actionMessage.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          )}
        >
          {actionMessage.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* ফ্ল্যাগড বুকিং সতর্কবার্তা */}
      {booking.isFlagged && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <Flag
            className="mt-0.5 size-5 shrink-0 text-rose-700"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-semibold">This booking is under admin review</p>
            {booking.flagReason && (
              <p className="text-xs text-rose-800">{booking.flagReason}</p>
            )}
          </div>
        </div>
      )}

      {/* আলাদা Booking Progress পেজে যাওয়ার সংক্ষিপ্ত শর্টকাট */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3.5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <CalendarCheck
            className="size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            Want to see the step-by-step lifecycle of this booking and all
            upcoming events?
          </span>
        </div>
        <Link
          href="/dashboard/customer/progress"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "h-8 shrink-0 rounded-lg px-3.5 text-xs font-medium"
          )}
        >
          Track Booking Progress
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* বাম কলাম: প্যাকেজ স্ন্যাপশট ও ইভেন্টের তথ্য */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="relative aspect-16/10 w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:w-48">
                  {booking.packageSnapshot.image ? (
                    <Image
                      src={booking.packageSnapshot.image}
                      alt={booking.packageSnapshot.name}
                      fill
                      sizes="192px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-primary">
                      <UtensilsCrossed className="size-6" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-[11px] font-semibold tracking-widest text-gold uppercase">
                    Booked Package Snapshot
                  </p>
                  <h1 className="font-heading text-2xl font-bold text-foreground">
                    {booking.packageSnapshot.name}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Locked rate:{" "}
                    <span className="font-semibold text-gold tabular-nums">
                      {formatBdtAmount(booking.packageSnapshot.pricePerPerson)}
                    </span>{" "}
                    / guest
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Booking ID:{" "}
                    <span className="font-mono text-foreground">
                      {booking._id}
                    </span>
                  </p>
                </div>
              </div>

              <Separator className="my-5" />

              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Calendar
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Event Type &amp; Date
                    </dt>
                    <dd className="font-medium text-foreground">
                      {booking.eventType}
                    </dd>
                    <dd className="text-xs text-muted-foreground">
                      {formatEventDate(booking.eventDate)}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Guest Count
                    </dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {booking.guestCount} guests
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Venue Location
                    </dt>
                    <dd className="font-medium text-foreground">
                      {booking.location}
                    </dd>
                  </div>
                </div>
              </dl>

              {booking.specialInstructions && (
                <>
                  <Separator className="my-5" />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                      Special Instructions
                    </p>
                    <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
                      {booking.specialInstructions}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* বুকিংয়ের সময় সংরক্ষিত মেনু আইটেম স্ন্যাপশট */}
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border px-6 py-4">
              <CardTitle className="font-heading text-lg font-semibold text-foreground">
                Included Menu (Snapshot)
              </CardTitle>
              <span className="text-xs text-muted-foreground tabular-nums">
                {booking.packageSnapshot.menuItems.length} items
              </span>
            </CardHeader>
            <CardContent className="p-6">
              {booking.packageSnapshot.menuItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No menu items were attached to this package snapshot.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {booking.packageSnapshot.menuItems.map((item, index) => (
                    <div
                      key={`${item.name}-${index}`}
                      className="rounded-lg border border-border bg-background/60 p-3.5"
                    >
                      <p className="text-[11px] font-semibold tracking-wider text-gold uppercase">
                        {item.foodCategory}
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {item.name}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          {/* ইভেন্ট Completed হলে রিভিউ দেওয়ার ফর্ম */}
          {booking.bookingStatus === "Completed" && (
            <BookingReviewCard
              bookingId={booking._id}
              bookingCustomerId={booking.customerId._id}
              packageName={booking.packageSnapshot.name}
            />
          )}
        </div>

        {/* ডান কলাম: পেমেন্ট ও ক্যাটারার সারসংক্ষেপ */}
        <div className="space-y-6 lg:col-span-4">
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardHeader className="border-b border-border px-6 py-4">
              <CardTitle className="font-heading text-lg font-semibold text-foreground">
                Payment Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <dl className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Price / Person</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatBdtAmount(booking.packageSnapshot.pricePerPerson)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Guests</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    × {booking.guestCount}
                  </dd>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2 text-base">
                  <dt className="font-semibold text-foreground">Total</dt>
                  <dd className="font-bold text-gold tabular-nums">
                    {formatBdtAmount(booking.totalAmount)}
                  </dd>
                </div>
              </dl>

              <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2 text-xs">
                <span className="text-muted-foreground">Payment Status</span>
                <PaymentStatusBadge status={booking.paymentStatus} />
              </div>

              {booking.paymentStatus === "Paid" ? (
                <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                  <CheckCircle2
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Payment verified and completed in full.</span>
                </div>
              ) : isPayable ? (
                <div className="space-y-2">
                  <Link
                    href={`/dashboard/customer/bookings/${booking._id}/pay`}
                    className={cn(
                      buttonVariants({ variant: "default" }),
                      "h-9 w-full rounded-lg text-sm font-medium hover:bg-primary-hover"
                    )}
                  >
                    <CreditCard className="size-4" aria-hidden="true" />
                    Proceed to Payment
                  </Link>
                  <p className="text-center text-xs text-muted-foreground">
                    Your event is completed. Review your order and confirm to
                    continue to Stripe checkout.
                  </p>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Payment is strictly enabled only after the catering service is
                  marked <strong className="text-foreground">Completed</strong>.
                </p>
              )}

              {booking.bookingStatus === "Pending" && (
                <>
                  <Separator />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCancelModal(true)}
                    className="h-9 w-full border-rose-200 text-sm text-rose-700 hover:bg-rose-50"
                  >
                    <XCircle className="size-4" aria-hidden="true" />
                    Cancel Booking
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardHeader className="border-b border-border px-6 py-4">
              <CardTitle className="font-heading text-lg font-semibold text-foreground">
                Catering Provider
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-6 text-sm">
              <div className="flex items-start gap-2.5">
                <Store
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-foreground">
                    {booking.managerId.businessName || booking.managerId.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Managed by {booking.managerId.name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{booking.managerId.email}</span>
              </div>
              {booking.managerId.phone && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Phone className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{booking.managerId.phone}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* বাতিল কনফার্মেশন ডায়ালগ */}
      {showCancelModal && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="detail-cancel-booking-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <Card className="w-full max-w-md rounded-xl bg-card py-0 shadow-xl ring-1 ring-border">
            <CardContent className="space-y-4 p-6">
              <div className="space-y-1.5">
                <h2
                  id="detail-cancel-booking-title"
                  className="font-heading text-lg font-semibold text-foreground"
                >
                  Cancel This Booking?
                </h2>
                <p className="text-sm text-muted-foreground">
                  Your pending request for{" "}
                  <span className="font-medium text-foreground">
                    {booking.packageSnapshot.name}
                  </span>{" "}
                  will be marked as Cancelled.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCancelling}
                  onClick={() => setShowCancelModal(false)}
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
