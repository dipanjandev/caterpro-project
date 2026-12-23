"use client"

import { authFetch } from "@/lib/api-auth"
import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react"

import {
  BookingStatusBadge,
  formatBdtAmount,
  formatEventDate,
  PaymentStatusBadge,
} from "@/components/bookings/BookingStatusBadge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { Booking } from "@/types/booking.types"
import type { InitiatePaymentData } from "@/types/payment.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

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

interface BookingPaymentConfirmProps {
  bookingId: string
}

/**
 * সম্পন্ন হওয়া বুকিংয়ের জন্য পেমেন্ট কনফার্মেশন পেজ (`/dashboard/customer/bookings/[id]/pay`)।
 * এখানে কাস্টমার চূড়ান্ত অর্ডার ও ফিক্সড সম্পূর্ণ টাকার পরিমাণ দেখে নিশ্চিত করেন।
 * কনফার্ম করলে ব্যাকএন্ডের `/api/v1/payments/initiate` কল করে Stripe Checkout-এ পাঠানো হয়।
 */
export function BookingPaymentConfirm({
  bookingId,
}: BookingPaymentConfirmProps) {
  const [booking, setBooking] = useState<Booking | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [isConfirmed, setIsConfirmed] = useState<boolean>(false)
  const [isInitiating, setIsInitiating] = useState<boolean>(false)
  const [initiateError, setInitiateError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsLoading(true)
        setErrorMessage(null)
      }
    })

    // আপাতত শুধুমাত্র বিদ্যমান রিড-অনলি বুকিং ডিটেইল API কল করা হচ্ছে (ব্যাকএন্ড অপরিবর্তিত)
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
   * ব্যাকএন্ডে শুধু bookingId পাঠিয়ে Stripe Checkout Session তৈরি করে।
   * সার্ভার থেকে নিরাপদ paymentUrl পাওয়া গেলে সরাসরি Stripe চেকআউট পেজে রিডাইরেক্ট করে।
   */
  async function handleProceedToStripe(): Promise<void> {
    if (!isConfirmed || isInitiating) {
      return
    }

    setIsInitiating(true)
    setInitiateError(null)

    try {
      const response = await authFetch(`${API_BASE_URL}/api/v1/payments/initiate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        // নিরাপত্তা নীতি: ফ্রন্টএন্ড থেকে কখনোই price বা totalAmount পাঠানো হয় না
        body: JSON.stringify({ bookingId }),
      })

      const payload = await safeParseJson<InitiatePaymentData>(response)

      if (!response.ok || !payload?.success || !payload.data?.paymentUrl) {
        setInitiateError(
          payload?.message ||
            "Could not start Stripe Checkout. Please try again."
        )
        setIsInitiating(false)
        return
      }

      const redirectUrl = payload.data.paymentUrl
      if (
        !redirectUrl.startsWith("https://") &&
        !redirectUrl.startsWith("http://")
      ) {
        setInitiateError("Received an invalid payment URL from the server.")
        setIsInitiating(false)
        return
      }

      // রিডাইরেক্ট চলাকালীন বাটন লোডিং অবস্থায় রেখে ডাবল সাবমিট আটকানো হচ্ছে
      window.location.href = redirectUrl
    } catch {
      setInitiateError(
        "Could not connect to the payment server. Please check your connection and try again."
      )
      setIsInitiating(false)
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Skeleton className="h-8 w-44 rounded-lg" />
        <Skeleton className="h-16 w-full max-w-xl rounded-xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-80 rounded-xl lg:col-span-7" />
          <Skeleton className="h-80 rounded-xl lg:col-span-5" />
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
                Payment Page Unavailable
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

  const bookingDetailHref = `/dashboard/customer/bookings/${booking._id}`
  const isAlreadyPaid = booking.paymentStatus === "Paid"
  const isCompleted = booking.bookingStatus === "Completed"

  // বুকিং ইতিমধ্যে পরিশোধিত হলে ডুপ্লিকেট পেমেন্ট এড়িয়ে স্পষ্ট সফলতার কার্ড দেখানো হয়
  if (isAlreadyPaid) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href={bookingDetailHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Booking Details
        </Link>
        <Card className="rounded-xl bg-card py-10 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-4 px-6">
            <div className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="size-7" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-heading text-2xl font-bold text-foreground">
                Already Paid in Full
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                Your payment of{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {formatBdtAmount(booking.totalAmount)}
                </span>{" "}
                for{" "}
                <span className="font-medium text-foreground">
                  {booking.packageSnapshot.name}
                </span>{" "}
                has already been completed.
              </p>
            </div>
            <Link
              href={bookingDetailHref}
              className={cn(
                buttonVariants({ variant: "default" }),
                "h-9 rounded-lg px-5 text-sm hover:bg-primary-hover"
              )}
            >
              View Booking Details
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  // সার্ভিস Completed না হওয়া পর্যন্ত পেমেন্ট অনুমোদিত নয় (Pay After Service Completion)
  if (!isCompleted) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href={bookingDetailHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Booking Details
        </Link>
        <Card className="rounded-xl bg-card py-10 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-4 px-6">
            <div className="flex size-14 items-center justify-center rounded-full bg-amber-50 text-gold ring-1 ring-amber-200">
              <Clock className="size-7" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-heading text-2xl font-bold text-foreground">
                Payment Not Available Yet
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                At CaterPro, payment is strictly requested only after your event
                is marked as{" "}
                <strong className="text-foreground">Completed</strong>. Your
                current booking status is:
              </p>
              <div className="flex justify-center pt-1">
                <BookingStatusBadge status={booking.bookingStatus} />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Link
                href="/dashboard/customer/progress"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-9 rounded-lg px-5 text-sm hover:bg-primary-hover"
                )}
              >
                <CalendarCheck className="size-4" aria-hidden="true" />
                Track Booking Progress
              </Link>
              <Link
                href={bookingDetailHref}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-9 rounded-lg px-5 text-sm"
                )}
              >
                Booking Details
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* উপরে ফিরে যাওয়ার লিংক ও বর্তমান স্ট্যাটাস ব্যাজ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={bookingDetailHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Booking Details
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <BookingStatusBadge status={booking.bookingStatus} />
          <PaymentStatusBadge status={booking.paymentStatus} />
        </div>
      </div>

      {/* পেজের শিরোনাম */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-gold uppercase">
          <CreditCard className="size-4" aria-hidden="true" />
          Pay After Service Completion
        </div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
          Confirm Your Payment
        </h1>
        <p className="text-sm text-muted-foreground">
          Please review your completed catering order below and confirm that you
          are ready to pay in full via Stripe Checkout.
        </p>
      </div>

      {/* প্রধান ২-কলাম লেআউট */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* বাম কলাম: অর্ডার সারাংশ ও পেমেন্ট মেথড তথ্য */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardHeader className="border-b border-border px-6 py-4">
              <CardTitle className="font-heading text-lg font-semibold text-foreground">
                Completed Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 p-6">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="relative aspect-16/10 w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:w-40">
                  {booking.packageSnapshot.image ? (
                    <Image
                      src={booking.packageSnapshot.image}
                      alt={booking.packageSnapshot.name}
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-primary">
                      <UtensilsCrossed className="size-6" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-[11px] font-semibold tracking-widest text-gold uppercase">
                    Package Snapshot
                  </p>
                  <h2 className="font-heading text-xl font-bold text-foreground">
                    {booking.packageSnapshot.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Booking ID:{" "}
                    <span className="font-mono text-foreground">
                      {booking._id}
                    </span>
                  </p>
                  <div className="flex items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
                    <Store
                      className="size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-foreground">
                      {booking.managerId.businessName || booking.managerId.name}
                    </span>
                  </div>
                </div>
              </div>

              <Separator />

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
                      Total Guests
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
                      Event Venue
                    </dt>
                    <dd className="font-medium text-foreground">
                      {booking.location}
                    </dd>
                  </div>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* পেমেন্ট গেটওয়ে পরিচিতি কার্ড (Stripe) */}
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardHeader className="border-b border-border px-6 py-4">
              <CardTitle className="font-heading text-lg font-semibold text-foreground">
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-accent/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-xs ring-1 ring-border">
                    <CreditCard className="size-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-foreground">
                      Stripe Secure Checkout
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Pay the single fixed full amount safely by debit or credit
                      card. Partial payments and price negotiation are not
                      supported.
                    </p>
                  </div>
                </div>
                <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-card px-2.5 py-1 text-xs font-semibold text-primary ring-1 ring-border">
                  <Lock className="size-3" aria-hidden="true" />
                  Encrypted
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ডান কলাম: টাকার হিসাব ও চূড়ান্ত কনফার্মেশন কার্ড */}
        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
            <CardHeader className="border-b border-border px-6 py-4">
              <CardTitle className="font-heading text-lg font-semibold text-foreground">
                Amount Payable
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 p-6">
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">
                    Fixed Price Per Person
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatBdtAmount(booking.packageSnapshot.pricePerPerson)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Guest Count</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    × {booking.guestCount}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Payment Type</dt>
                  <dd className="font-medium text-foreground">
                    Full Amount (One-time)
                  </dd>
                </div>
                <Separator />
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-base font-semibold text-foreground">
                    Total Due
                  </dt>
                  <dd className="text-2xl font-bold text-gold tabular-nums">
                    {formatBdtAmount(booking.totalAmount)}
                  </dd>
                </div>
              </dl>

              {/* স্পষ্ট কনফার্মেশন চেকবক্স — চেক না করা পর্যন্ত পেমেন্ট বাটন বন্ধ থাকবে */}
              <label
                htmlFor="confirm-payment-checkbox"
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-xs leading-relaxed transition-colors",
                  isConfirmed
                    ? "border-primary/40 bg-accent/60 text-foreground"
                    : "border-border bg-background/70 text-muted-foreground hover:border-primary/30"
                )}
              >
                <input
                  id="confirm-payment-checkbox"
                  type="checkbox"
                  checked={isConfirmed}
                  disabled={isInitiating}
                  onChange={(event) => {
                    setIsConfirmed(event.target.checked)
                    if (!event.target.checked) {
                      setInitiateError(null)
                    }
                  }}
                  className="mt-0.5 size-4 shrink-0 cursor-pointer rounded accent-primary disabled:cursor-not-allowed"
                />
                <span>
                  I confirm that the catering service has been{" "}
                  <strong className="text-foreground">completed</strong> and I
                  am ready to pay the full amount of{" "}
                  <strong className="text-gold tabular-nums">
                    {formatBdtAmount(booking.totalAmount)}
                  </strong>{" "}
                  via Stripe.
                </span>
              </label>

              {/* পেমেন্ট শুরু করতে সমস্যা হলে স্পষ্ট এরর বার্তা দেখানো হয় */}
              {initiateError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900"
                >
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="font-semibold">Unable to start checkout</p>
                    <p>{initiateError}</p>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <Button
                  type="button"
                  disabled={!isConfirmed || isInitiating}
                  onClick={handleProceedToStripe}
                  className="h-10 w-full rounded-lg text-sm font-medium hover:bg-primary-hover disabled:opacity-55"
                >
                  {isInitiating ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Redirecting to Stripe...
                    </>
                  ) : (
                    <>
                      <CreditCard className="size-4" aria-hidden="true" />
                      Confirm &amp; Pay {formatBdtAmount(booking.totalAmount)}
                    </>
                  )}
                </Button>
                <Link
                  href={bookingDetailHref}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-9 w-full rounded-lg text-sm font-medium"
                  )}
                >
                  Cancel &amp; Return to Booking
                </Link>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
                <ShieldCheck
                  className="size-3.5 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <span>
                  Verified server-side via Stripe before marking Paid.
                </span>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
