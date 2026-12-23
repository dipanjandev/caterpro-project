"use client"

import { authFetch } from "@/lib/api-auth"
import { toast } from "sonner"
import { type SubmitEvent, useState } from "react"
import { AlertCircle, CheckCircle2, Loader2, Star } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { PackageReview } from "@/types/review.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

const RATING_LABELS: Readonly<Record<number, string>> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
}

const STAR_VALUES = [1, 2, 3, 4, 5] as const

interface BookingReviewCardProps {
  bookingId: string
  bookingCustomerId: string
  packageName: string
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
 * Completed বুকিংয়ের নিচে কাস্টমারের রিভিউ জমা দেওয়ার কার্ড।
 * স্টার রেটিং (১–৫) ও কমেন্ট যাচাই করে POST /api/v1/reviews এন্ডপয়েন্টে পাঠায়।
 */
export function BookingReviewCard({
  bookingId,
  packageName,
}: BookingReviewCardProps) {
  const [rating, setRating] = useState<number>(0)
  const [hoveredRating, setHoveredRating] = useState<number>(0)
  const [comment, setComment] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [submittedReview, setSubmittedReview] = useState<PackageReview | null>(
    null
  )
  const [alreadyReviewed, setAlreadyReviewed] = useState<boolean>(false)

  const displayRating = hoveredRating || rating

  /**
   * ফর্ম সাবমিট হলে ইনপুট যাচাই করে ব্যাকএন্ডে রিভিউ সংরক্ষণ করে।
   */
  async function handleSubmit(
    event: SubmitEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault()
    setErrorMessage(null)

    if (rating < 1 || rating > 5) {
      setErrorMessage("Please select a star rating between 1 and 5.")
      return
    }

    const trimmedComment = comment.trim()
    if (trimmedComment.length < 5) {
      setErrorMessage("Please write at least 5 characters for your review.")
      return
    }

    setIsSubmitting(true)

    try {
      const response = await authFetch(`${API_BASE_URL}/api/v1/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          bookingId,
          rating,
          comment: trimmedComment,
        }),
      })

      const payload = await safeParseJson<PackageReview>(response)

      // আগে রিভিউ দেওয়া থাকলে 409 রেসপন্সকে শান্তভাবে তথ্যবার্তা হিসেবে দেখানো হয়
      if (response.status === 409) {
        setAlreadyReviewed(true)
        return
      }

      if (!response.ok || !payload?.success || !payload.data) {
        const message =
          payload?.message || "Could not submit your review. Please try again."
        setErrorMessage(message)
        toast.error(message)
        return
      }

      setSubmittedReview(payload.data)
      toast.success("Thank you! Your review has been submitted.")
    } catch {
      const message =
        "Could not connect to the server. Please check your connection and try again."
      setErrorMessage(message)
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="rounded-xl bg-card py-0 shadow-sm ring-1 ring-border">
      <CardHeader className="border-b border-border px-6 py-4">
        <CardTitle className="font-heading text-lg font-semibold text-foreground">
          Rate Your Experience
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {submittedReview ? (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>Thank you! Your review has been submitted.</span>
            </div>
            <div
              className="flex items-center gap-1"
              aria-label={`Rated ${submittedReview.rating} out of 5 stars`}
            >
              {STAR_VALUES.map((star) => (
                <Star
                  key={star}
                  className={cn(
                    "size-4",
                    star <= submittedReview.rating
                      ? "fill-amber-600 text-amber-600"
                      : "text-emerald-200"
                  )}
                  aria-hidden="true"
                />
              ))}
            </div>
            <p className="text-sm leading-relaxed text-emerald-900">
              {submittedReview.comment}
            </p>
          </div>
        ) : alreadyReviewed ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p>
              You have already submitted a review for{" "}
              <span className="font-semibold">{packageName}</span>. Only one
              review is allowed per booking.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              How was your catering experience with{" "}
              <span className="font-medium text-foreground">{packageName}</span>
              ? Your verified feedback helps other customers choose with
              confidence.
            </p>

            {/* স্টার রেটিং নির্বাচন */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">
                Rating <span className="text-rose-600">*</span>
              </Label>
              <div className="flex flex-wrap items-center gap-3">
                <div
                  className="flex items-center gap-1"
                  onMouseLeave={() => setHoveredRating(0)}
                >
                  {STAR_VALUES.map((star) => {
                    const isActive = star <= displayRating
                    return (
                      <button
                        key={star}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoveredRating(star)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        aria-pressed={rating === star}
                        className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:pointer-events-none"
                      >
                        <Star
                          className={cn(
                            "size-6 transition-colors",
                            isActive
                              ? "fill-amber-600 text-amber-600"
                              : "text-border hover:text-amber-400"
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    )
                  })}
                </div>
                {displayRating > 0 && (
                  <span className="text-xs font-medium text-gold">
                    {displayRating}/5 — {RATING_LABELS[displayRating]}
                  </span>
                )}
              </div>
            </div>

            {/* কমেন্ট ইনপুট */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="booking-review-comment"
                  className="text-sm font-medium text-foreground"
                >
                  Your Review <span className="text-rose-600">*</span>
                </Label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {comment.length}/1000
                </span>
              </div>
              <textarea
                id="booking-review-comment"
                rows={4}
                maxLength={1000}
                disabled={isSubmitting}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what you liked about the food quality, presentation, and service..."
                className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
              >
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-9 rounded-lg px-5 text-sm font-medium hover:bg-primary-hover"
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Submitting...
                  </>
                ) : (
                  "Submit Review"
                )}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
