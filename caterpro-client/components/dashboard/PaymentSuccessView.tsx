"use client"

import { authFetch } from "@/lib/api-auth"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  ReceiptText,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react"

import {
  formatBdtAmount,
  formatEventDate,
  PaymentStatusBadge,
} from "@/components/bookings/BookingStatusBadge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { PaymentRecord } from "@/types/payment.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

type VerifyViewState =
  | { status: "missing_params" }
  | { status: "verifying" }
  | { status: "verified"; payment: PaymentRecord }
  | { status: "already_verified"; message: string }
  | { status: "error"; message: string }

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
 * পেমেন্ট সম্পন্নের তারিখ ও সময় সুন্দরভাবে ফরম্যাট করে।
 */
function formatPaidAt(dateValue?: string): string {
  if (!dateValue) {
    return "Just now"
  }
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) {
    return "Just now"
  }
  return new Intl.DateTimeFormat("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

interface PaymentSuccessViewProps {
  bookingId: string
  sessionId?: string
  transactionId?: string
}

/**
 * Stripe Checkout থেকে ফিরে আসার পর পেমেন্ট যাচাই ও রিসিট দেখানোর কম্পোনেন্ট
 * (`/dashboard/customer/bookings/[id]/pay/success`)।
 */
export function PaymentSuccessView({
  bookingId,
  sessionId,
  transactionId,
}: PaymentSuccessViewProps) {
  const [viewState, setViewState] = useState<VerifyViewState>(() =>
    sessionId ? { status: "verifying" } : { status: "missing_params" }
  )
  const [retryTick, setRetryTick] = useState<number>(0)

  // React Strict Mode-এ একই session_id দুবার ভেরিফাই হওয়া আটকাতে ref গার্ড ব্যবহার করা হচ্ছে
  const lastVerifiedKeyRef = useRef<string | null>(null)
  const isMountedRef = useRef<boolean>(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!sessionId) {
      return
    }

    const verifyKey = `${sessionId}:${transactionId ?? ""}:${retryTick}`
    if (lastVerifiedKeyRef.current === verifyKey) {
      return
    }
    lastVerifiedKeyRef.current = verifyKey

    const requestBody: { sessionId: string; transactionId?: string } = {
      sessionId,
    }
    if (transactionId) {
      requestBody.transactionId = transactionId
    }

    authFetch(`${API_BASE_URL}/api/v1/payments/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(requestBody),
    })
      .then(async (response) => {
        const payload = await safeParseJson<PaymentRecord>(response)
        if (!isMountedRef.current) {
          return
        }

        // পেজ রিফ্রেশ করলে ব্যাকএন্ড 409 পাঠায় — তখন লাল এররের বদলে ইতিমধ্যে যাচাইকৃত বার্তা দেখানো হয়
        if (response.status === 409) {
          setViewState({
            status: "already_verified",
            message:
              payload?.message ||
              "Your payment has already been verified and marked as Paid.",
          })
          return
        }

        if (!response.ok || !payload?.success || !payload.data) {
          setViewState({
            status: "error",
            message:
              payload?.message ||
              "Could not verify your payment with Stripe. Please try again.",
          })
          return
        }

        setViewState({ status: "verified", payment: payload.data })
      })
      .catch(() => {
        if (!isMountedRef.current) {
          return
        }
        setViewState({
          status: "error",
          message:
            "Could not reach the server to verify your payment. Please try again.",
        })
      })
  }, [sessionId, transactionId, retryTick])

  const bookingDetailHref = `/dashboard/customer/bookings/${bookingId}`
  const paymentPageHref = `/dashboard/customer/bookings/${bookingId}/pay`

  /**
   * নেটওয়ার্ক বা অস্থায়ী ত্রুটির পর আবার ভেরিফাই চেষ্টা করে।
   */
  function handleRetry(): void {
    setViewState({ status: "verifying" })
    setRetryTick((prev) => prev + 1)
  }

  // URL-এ প্রয়োজনীয় session_id না থাকলে সতর্কতা কার্ড
  if (viewState.status === "missing_params") {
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
              <AlertCircle className="size-7" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-heading text-2xl font-bold text-foreground">
                Missing Payment Reference
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                We could not find a Stripe session ID in the URL. Please return
                to your booking to check the current payment status.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Link
                href={bookingDetailHref}
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-9 rounded-lg px-5 text-sm hover:bg-primary-hover"
                )}
              >
                View Booking Details
              </Link>
              <Link
                href={paymentPageHref}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-9 rounded-lg px-5 text-sm"
                )}
              >
                Payment Page
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // সার্ভার থেকে Stripe সেশন যাচাই চলাকালীন লোডিং স্টেট
  if (viewState.status === "verifying") {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <Card className="rounded-xl bg-card py-14 text-center shadow-sm ring-1 ring-border">
          <CardContent className="flex flex-col items-center gap-4 px-6">
            <div className="flex size-14 items-center justify-center rounded-full bg-accent text-primary ring-1 ring-primary/20">
              <Loader2 className="size-7 animate-spin" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-heading text-2xl font-bold text-foreground">
                Verifying Your Payment
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                Please wait while we confirm your transaction directly with
                Stripe and update your booking status.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ইতিমধ্যে ভেরিফাই হয়ে থাকলে (যেমন পেজ রিফ্রেশ করলে) বন্ধুত্বপূর্ণ সফলতার কার্ড
  if (viewState.status === "already_verified") {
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
            <div className="flex size-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="size-8" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-widest text-emerald-700 uppercase">
                Verified Transaction
              </p>
              <h1 className="font-heading text-2xl font-bold text-foreground">
                Payment Already Verified
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                {viewState.message}
              </p>
              {transactionId && (
                <p className="pt-1 text-xs text-muted-foreground">
                  Transaction ID:{" "}
                  <span className="font-mono font-medium text-foreground">
                    {transactionId}
                  </span>
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Link
                href={bookingDetailHref}
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-9 rounded-lg px-5 text-sm hover:bg-primary-hover"
                )}
              >
                View Booking Details
              </Link>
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

  // ভেরিফিকেশনে ত্রুটি হলে স্পষ্ট এরর কার্ড ও পুনরায় চেষ্টার বাটন
  if (viewState.status === "error") {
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
            <div className="flex size-14 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-rose-200">
              <AlertCircle className="size-7" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-heading text-2xl font-bold text-foreground">
                Payment Verification Failed
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                {viewState.message}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Button
                type="button"
                onClick={handleRetry}
                className="h-9 rounded-lg px-5 text-sm hover:bg-primary-hover"
              >
                Try Again
              </Button>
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

  // সফল ভেরিফিকেশন — সম্পূর্ণ পেমেন্ট রিসিট দেখানো হচ্ছে
  const { payment } = viewState

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={bookingDetailHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Booking Details
        </Link>
        <PaymentStatusBadge status={payment.bookingId.paymentStatus} />
      </div>

      {/* সফলতার মূল হিরো কার্ড */}
      <Card className="overflow-hidden rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
        <div className="border-b border-emerald-200/70 bg-emerald-50/70 px-6 py-8 text-center">
          <div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-full bg-white text-emerald-700 shadow-xs ring-1 ring-emerald-200">
            <CheckCircle2 className="size-8" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold tracking-widest text-emerald-700 uppercase">
            Payment Verified
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-foreground">
            Thank You for Your Payment!
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
            Your full payment has been verified securely with Stripe and your
            booking is now marked as{" "}
            <strong className="text-foreground">Paid</strong>.
          </p>
          <p className="mt-4 text-3xl font-bold text-gold tabular-nums">
            {formatBdtAmount(payment.amount)}
          </p>
        </div>

        <CardHeader className="border-b border-border px-6 py-4">
          <CardTitle className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
            <ReceiptText className="size-5 text-primary" aria-hidden="true" />
            Payment Receipt
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-5 p-6">
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Transaction ID</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold break-all text-foreground sm:text-sm">
                {payment.transactionId}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Paid At</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {formatPaidAt(payment.paidAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Payment Method</dt>
              <dd className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-foreground">
                <CreditCard
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Stripe Checkout (Card)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Booking ID</dt>
              <dd className="mt-0.5 font-mono text-xs text-foreground sm:text-sm">
                {payment.bookingId._id}
              </dd>
            </div>
          </dl>

          <Separator />

          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-widest text-gold uppercase">
              Order Details
            </p>
            <h2 className="font-heading text-xl font-bold text-foreground">
              {payment.bookingId.packageSnapshot.name}
            </h2>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <Store
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-muted-foreground">Caterer</dt>
                  <dd className="font-medium text-foreground">
                    {payment.managerId.businessName || payment.managerId.name}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-muted-foreground">Event Date</dt>
                  <dd className="font-medium text-foreground">
                    {formatEventDate(payment.bookingId.eventDate)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Users
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-muted-foreground">Guests</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {payment.bookingId.guestCount} guests
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <Separator />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck
                className="size-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              Payment verified via Stripe Checkout API.
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={bookingDetailHref}
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-9 rounded-lg px-5 text-sm hover:bg-primary-hover"
                )}
              >
                View Booking Details
              </Link>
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
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
