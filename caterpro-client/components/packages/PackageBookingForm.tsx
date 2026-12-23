"use client"

import { authFetch } from "@/lib/api-auth"
import { toast } from "sonner"
import { useEffect, useState, type SubmitEvent } from "react"
import Link from "next/link"
import {
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Loader2,
  LogIn,
  ShieldAlert,
  UserPlus,
} from "lucide-react"

import { formatBdtAmount } from "@/components/bookings/BookingStatusBadge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { Booking } from "@/types/booking.types"
import type { UserProfile } from "@/types/user.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

interface PackageBookingFormProps {
  packageId: string
  packageManagerId: string
  pricePerPerson: number
  minGuestCount: number
}

interface BookingFormDraft {
  eventType: string
  eventDate: string
  location: string
  guestCount: string
  specialInstructions: string
}

type BookingFormErrors = Partial<Record<keyof BookingFormDraft, string>>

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
 * datetime-local ইনপুটের জন্য সর্বনিম্ন ভবিষ্যৎ তারিখ (বর্তমানের +১ ঘণ্টা) তৈরি করে।
 */
function getMinEventDateInputValue(): string {
  const minDate = new Date(Date.now() + 60 * 60 * 1000)
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${minDate.getFullYear()}-${pad(minDate.getMonth() + 1)}-${pad(minDate.getDate())}T${pad(minDate.getHours())}:${pad(minDate.getMinutes())}`
}

/**
 * প্যাকেজ ডিটেইলস পেজের ডান পাশের স্টিকি কার্ডে দেখানো ইন্টারঅ্যাক্টিভ Booking Form।
 * কাস্টমার (এবং অন্যের প্যাকেজ বুক করতে চাওয়া ম্যানেজার) এখান থেকে বুকিং অনুরোধ পাঠাতে পারে।
 * এখানে দেখানো আনুমানিক মোট মূল্য কেবল বোঝার সুবিধার্থে — চূড়ান্ত মূল্য সার্ভারে হিসাব হয়।
 */
export function PackageBookingForm({
  packageId,
  packageManagerId,
  pricePerPerson,
  minGuestCount,
}: PackageBookingFormProps) {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const userId = session?.user?.id ?? null

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(false)
  const [isExpanded, setIsExpanded] = useState<boolean>(false)

  const [draft, setDraft] = useState<BookingFormDraft>({
    eventType: "",
    eventDate: "",
    location: "",
    guestCount: String(minGuestCount),
    specialInstructions: "",
  })
  const [formErrors, setFormErrors] = useState<BookingFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null)

  // লগইন থাকা ইউজারের সর্বশেষ রোল ও isActive স্ট্যাটাস ব্যাকএন্ড থেকে আনা হয়
  useEffect(() => {
    if (isSessionPending) {
      return
    }

    if (!userId) {
      const frameId = requestAnimationFrame(() => {
        setProfile(null)
        setIsLoadingProfile(false)
      })
      return () => cancelAnimationFrame(frameId)
    }

    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsLoadingProfile(true)
      }
    })

    authFetch(`${API_BASE_URL}/api/v1/users/me`, {
      cache: "no-store",
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await safeParseJson<UserProfile>(response)
        if (!controller.signal.aborted && response.ok && payload?.success && payload.data) {
          setProfile(payload.data)
        }
      })
      .catch(() => {
        // প্রোফাইল লোড ব্যর্থ হলে ফর্ম সাবমিশনের সময় সার্ভার থেকে স্পষ্ট এরর পাওয়া যাবে
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingProfile(false)
        }
      })

    return () => {
      cancelAnimationFrame(frameId)
      controller.abort()
    }
  }, [isSessionPending, userId])

  const parsedGuestCount = Number.parseInt(draft.guestCount, 10)
  const isValidPreviewGuests =
    Number.isInteger(parsedGuestCount) && parsedGuestCount >= 1
  const estimatedTotal = isValidPreviewGuests
    ? pricePerPerson * parsedGuestCount
    : 0

  /**
   * নির্দিষ্ট ফিল্ডের মান আপডেট করে ও ওই ফিল্ডের পুরোনো ভ্যালিডেশন এরর পরিষ্কার করে।
   */
  function updateField<K extends keyof BookingFormDraft>(
    field: K,
    value: BookingFormDraft[K]
  ): void {
    setDraft((prev) => ({ ...prev, [field]: value }))
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
    if (submitError) {
      setSubmitError(null)
    }
  }

  /**
   * সার্ভার-সাইড Zod রুলের সাথে মিলিয়ে ক্লায়েন্ট-সাইড ইনপুট যাচাই করে।
   */
  function validateForm(): boolean {
    const errors: BookingFormErrors = {}

    if (draft.eventType.trim().length < 2) {
      errors.eventType = "Event type must be at least 2 characters."
    } else if (draft.eventType.trim().length > 100) {
      errors.eventType = "Event type cannot exceed 100 characters."
    }

    if (!draft.eventDate) {
      errors.eventDate = "Please select an event date and time."
    } else {
      const selectedDate = new Date(draft.eventDate)
      if (Number.isNaN(selectedDate.getTime()) || selectedDate.getTime() <= Date.now()) {
        errors.eventDate = "Event date must be in the future."
      }
    }

    if (draft.location.trim().length < 5) {
      errors.location = "Event location must be at least 5 characters."
    } else if (draft.location.trim().length > 300) {
      errors.location = "Event location cannot exceed 300 characters."
    }

    const guests = Number(draft.guestCount)
    if (!Number.isInteger(guests) || guests < minGuestCount) {
      errors.guestCount = `Guest count must be a whole number of at least ${minGuestCount}.`
    } else if (guests > 100000) {
      errors.guestCount = "Guest count cannot exceed 100,000."
    }

    if (draft.specialInstructions.trim().length > 1000) {
      errors.specialInstructions = "Special instructions cannot exceed 1000 characters."
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  /**
   * POST /api/v1/bookings এন্ডপয়েন্টে বুকিং অনুরোধ পাঠায়।
   * নিরাপত্তার স্বার্থে কোনো totalAmount বা pricePerPerson পাঠানো হয় না।
   */
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()

    if (!userId || !validateForm()) {
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const eventDateIso = new Date(draft.eventDate).toISOString()
      const requestBody: {
        packageId: string
        eventType: string
        eventDate: string
        location: string
        guestCount: number
        specialInstructions?: string
      } = {
        packageId,
        eventType: draft.eventType.trim(),
        eventDate: eventDateIso,
        location: draft.location.trim(),
        guestCount: Number(draft.guestCount),
      }

      const trimmedInstructions = draft.specialInstructions.trim()
      if (trimmedInstructions) {
        requestBody.specialInstructions = trimmedInstructions
      }

      const response = await authFetch(`${API_BASE_URL}/api/v1/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(requestBody),
      })

      const payload = await safeParseJson<Booking>(response)

      if (!response.ok || !payload?.success || !payload.data) {
        const message =
          payload?.message || "Unable to submit your booking request right now."
        setSubmitError(message)
        toast.error(message)
        return
      }

      setCreatedBooking(payload.data)
      toast.success("Booking request submitted successfully!")
    } catch {
      const message =
        "Could not reach the server. Please check your connection and try again."
      setSubmitError(message)
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // সেশন বা প্রোফাইল লোড হওয়ার সময় পরিচ্ছন্ন স্কেলেটন
  if (isSessionPending || isLoadingProfile) {
    return (
      <div className="space-y-3 pt-1">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-4 w-3/4 rounded-md" />
      </div>
    )
  }

  // লগইন না করা থাকলে সাইন-ইন ও রেজিস্ট্রেশন বাটন দেখানো হয়
  if (!userId) {
    return (
      <div className="space-y-3 pt-1">
        <p className="rounded-lg bg-muted/70 px-3 py-2.5 text-center text-xs leading-relaxed text-muted-foreground">
          Sign in to your account to request a catering booking for this package.
        </p>
        <Link
          href="/login"
          className={cn(
            buttonVariants({ variant: "default" }),
            "h-10 w-full rounded-lg text-sm font-medium hover:bg-primary-hover"
          )}
        >
          <LogIn className="size-4" aria-hidden="true" />
          Sign In to Book
        </Link>
        <Link
          href="/register"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-9 w-full rounded-lg text-sm font-medium"
          )}
        >
          <UserPlus className="size-4" aria-hidden="true" />
          Create Account
        </Link>
      </div>
    )
  }

  // নিজের প্যাকেজে নিজে বুকিং করা নিষিদ্ধ
  if (userId === packageManagerId) {
    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p className="leading-relaxed">
          This is your own catering package. You cannot place a booking on your
          own listing.
        </p>
      </div>
    )
  }

  // অ্যাডমিন অ্যাকাউন্ট থেকে কাস্টমার বুকিং দেওয়া যায় না
  if (profile?.role === "admin") {
    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/60 p-3.5 text-xs text-muted-foreground">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="leading-relaxed">
          Admin accounts cannot place catering bookings. Use a customer or
          manager account to book packages.
        </p>
      </div>
    )
  }

  // ইনঅ্যাক্টিভ অ্যাকাউন্ট থেকে নতুন বুকিং ব্লক করা হয়
  if (profile && !profile.isActive) {
    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-700" aria-hidden="true" />
        <p className="leading-relaxed">
          Your account is currently inactive and cannot place new bookings.
          Please contact an administrator.
        </p>
      </div>
    )
  }

  // বুকিং সফল হলে সার্ভার-হিসাবকৃত মোট মূল্য ও বিস্তারিত লিংকসহ কনফার্মেশন
  if (createdBooking) {
    return (
      <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
        <div className="flex items-start gap-2.5">
          <CheckCircle2
            className="mt-0.5 size-5 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-emerald-950">
              Booking Request Submitted!
            </h3>
            <p className="text-xs leading-relaxed text-emerald-900/90">
              Your booking is now <span className="font-semibold">Pending</span>{" "}
              manager approval. No payment is required until your event is
              completed.
            </p>
          </div>
        </div>

        <dl className="space-y-1.5 rounded-lg bg-white/80 p-3 text-xs ring-1 ring-emerald-200">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Guests</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {createdBooking.guestCount}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Server Total</dt>
            <dd className="font-bold text-gold tabular-nums">
              {formatBdtAmount(createdBooking.totalAmount)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Payment Status</dt>
            <dd className="font-medium text-foreground">
              {createdBooking.paymentStatus}
            </dd>
          </div>
        </dl>

        <div className="space-y-2">
          <Link
            href={`/dashboard/customer/bookings/${createdBooking._id}`}
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-9 w-full rounded-lg text-sm font-medium hover:bg-primary-hover"
            )}
          >
            <CalendarCheck className="size-4" aria-hidden="true" />
            View Booking Details
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setCreatedBooking(null)
              setIsExpanded(false)
              setDraft({
                eventType: "",
                eventDate: "",
                location: "",
                guestCount: String(minGuestCount),
                specialInstructions: "",
              })
            }}
            className="h-9 w-full rounded-lg text-xs"
          >
            Book Another Event
          </Button>
        </div>
      </div>
    )
  }

  // প্রথমে পরিচ্ছন্ন "Book This Package" বাটন; ক্লিক করলেই ফর্মটি খুলে যায়
  if (!isExpanded) {
    return (
      <div className="space-y-2 pt-1">
        <Button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="h-10 w-full rounded-lg text-sm font-medium hover:bg-primary-hover"
        >
          <CalendarClock className="size-4" aria-hidden="true" />
          Book This Package
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Request now, pay in full only after service completion.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-1" noValidate>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-base font-semibold text-foreground">
          Request a Booking
        </h3>
        <button
          type="button"
          onClick={() => setIsExpanded(false)}
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          Close
        </button>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="booking-event-type" className="text-xs font-medium">
          Event Type <span className="text-rose-600">*</span>
        </Label>
        <Input
          id="booking-event-type"
          type="text"
          value={draft.eventType}
          onChange={(event) => updateField("eventType", event.target.value)}
          placeholder="e.g., Wedding, Corporate Dinner"
          aria-invalid={Boolean(formErrors.eventType)}
          className="h-9 bg-background text-sm"
        />
        {formErrors.eventType && (
          <p className="text-xs text-rose-700">{formErrors.eventType}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="booking-event-date" className="text-xs font-medium">
          Event Date &amp; Time <span className="text-rose-600">*</span>
        </Label>
        <Input
          id="booking-event-date"
          type="datetime-local"
          min={getMinEventDateInputValue()}
          value={draft.eventDate}
          onChange={(event) => updateField("eventDate", event.target.value)}
          aria-invalid={Boolean(formErrors.eventDate)}
          className="h-9 bg-background text-sm"
        />
        {formErrors.eventDate && (
          <p className="text-xs text-rose-700">{formErrors.eventDate}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="booking-location" className="text-xs font-medium">
          Venue Location <span className="text-rose-600">*</span>
        </Label>
        <Input
          id="booking-location"
          type="text"
          value={draft.location}
          onChange={(event) => updateField("location", event.target.value)}
          placeholder="Full venue address"
          aria-invalid={Boolean(formErrors.location)}
          className="h-9 bg-background text-sm"
        />
        {formErrors.location && (
          <p className="text-xs text-rose-700">{formErrors.location}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="booking-guest-count" className="text-xs font-medium">
          Guest Count (min {minGuestCount}){" "}
          <span className="text-rose-600">*</span>
        </Label>
        <Input
          id="booking-guest-count"
          type="number"
          min={minGuestCount}
          max={100000}
          step={1}
          inputMode="numeric"
          value={draft.guestCount}
          onChange={(event) => updateField("guestCount", event.target.value)}
          aria-invalid={Boolean(formErrors.guestCount)}
          className="h-9 bg-background text-sm tabular-nums"
        />
        {formErrors.guestCount && (
          <p className="text-xs text-rose-700">{formErrors.guestCount}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="booking-instructions" className="text-xs font-medium">
            Special Instructions
          </Label>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {draft.specialInstructions.length}/1000
          </span>
        </div>
        <textarea
          id="booking-instructions"
          rows={3}
          maxLength={1000}
          value={draft.specialInstructions}
          onChange={(event) =>
            updateField("specialInstructions", event.target.value)
          }
          placeholder="Dietary preferences, serving time, or setup notes..."
          className={cn(
            "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
            formErrors.specialInstructions && "border-rose-500"
          )}
        />
        {formErrors.specialInstructions && (
          <p className="text-xs text-rose-700">
            {formErrors.specialInstructions}
          </p>
        )}
      </div>

      <Separator />

      {/* আনুমানিক মোট মূল্যের প্রিভিউ (আসল হিসাব সার্ভারে সম্পন্ন হবে) */}
      <div className="space-y-1 rounded-lg bg-muted/60 p-3">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Estimated Total</span>
          <span className="font-bold text-gold tabular-nums">
            {estimatedTotal > 0 ? formatBdtAmount(estimatedTotal) : "—"}
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {formatBdtAmount(pricePerPerson)} ×{" "}
          {isValidPreviewGuests ? parsedGuestCount : 0} guests. Final total is
          always calculated on the server.
        </p>
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-10 w-full rounded-lg text-sm font-medium hover:bg-primary-hover"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Submitting Request...
          </>
        ) : (
          <>
            <CalendarCheck className="size-4" aria-hidden="true" />
            Confirm Booking Request
          </>
        )}
      </Button>
    </form>
  )
}
