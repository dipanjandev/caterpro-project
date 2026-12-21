"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarDays,
  ImageIcon,
  Info,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { UserRole } from "@/types/auth.types"
import type { UserProfile } from "@/types/user.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

interface UserProfileViewProps {
  title: string
  description: string
  showBusinessSection?: boolean
}

const ROLE_META: Record<UserRole, { label: string; className: string }> = {
  customer: {
    label: "Customer",
    className: "border-stone-200 bg-stone-100 text-stone-700",
  },
  manager: {
    label: "Manager",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  admin: {
    label: "Admin",
    className: "border-rose-200 bg-rose-50 text-rose-800",
  },
}

/**
 * JSON রেসপন্স নিরাপদভাবে পার্স করে, যাতে নন-JSON সার্ভার এররেও UI ক্র্যাশ না করে।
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
 * GET /api/v1/users/me থেকে লগইন করা ইউজারের প্রোফাইল তথ্য নিয়ে আসে।
 */
async function requestMyProfile(
  userId: string,
  signal?: AbortSignal
): Promise<UserProfile> {
  const params = new URLSearchParams({ userId })
  const response = await fetch(
    `${API_BASE_URL}/api/v1/users/me?${params.toString()}`,
    {
      method: "GET",
      credentials: "include",
      signal,
    }
  )

  const payload = await safeParseJson<UserProfile>(response)

  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(payload?.message ?? "Failed to load user profile.")
  }

  return payload.data
}

/**
 * নামের প্রথম অক্ষরগুলো নিয়ে অ্যাভাটার ফলব্যাক ইনিশিয়াল তৈরি করে।
 */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return "U"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

/**
 * HTTPS ইমেজ URL কি না যাচাই করে, যাতে ভুল লিংকে Next Image ক্র্যাশ না করে।
 */
function isValidHttpsImageUrl(url?: string): url is string {
  if (!url) {
    return false
  }
  return url.trim().startsWith("https://")
}

/**
 * ISO তারিখ স্ট্রিংকে পাঠযোগ্য ফরম্যাটে (যেমন: December 21, 2026) দেখায়।
 */
function formatJoinedDate(dateValue?: string): string | null {
  if (!dateValue) {
    return null
  }
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date)
}

/**
 * একটি লেবেল ও মানের জন্য সাধারণ তথ্য-ঘর দেখায় (ফিল্ড খালি থাকলে স্পষ্ট ফলব্যাক দেখায়)।
 */
function ProfileField({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UserIcon
  label: string
  value?: string
}) {
  const hasValue = Boolean(value && value.trim().length > 0)

  return (
    <div className="flex items-start gap-3 rounded-lg border border-border/80 bg-background/60 p-4">
      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </div>
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
        <p
          className={cn(
            "text-sm break-words",
            hasValue ? "font-medium text-foreground" : "text-muted-foreground italic"
          )}
        >
          {hasValue ? value : "Not provided yet"}
        </p>
      </div>
    </div>
  )
}

/**
 * Customer ও Manager উভয়ের ড্যাশবোর্ডে পুনঃব্যবহারযোগ্য Read-Only Profile ভিউ কম্পোনেন্ট।
 * GET /api/v1/users/me থেকে নাম, ইমেইল, ছবি, ফোন, ঠিকানা এবং বিজনেস ইনফো দেখায়।
 */
export function UserProfileView({
  title,
  description,
  showBusinessSection = false,
}: UserProfileViewProps) {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const userId = session?.user?.id ?? null

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  // সেশন তৈরি হলে বা রিফ্রেশ ক্লিক করলে ব্যাকএন্ড থেকে প্রোফাইল ডেটা লোড করা হয়
  useEffect(() => {
    if (isSessionPending) {
      return
    }

    if (!userId) {
      const frameId = requestAnimationFrame(() => {
        setProfile(null)
        setErrorMessage(null)
        setIsLoading(false)
      })
      return () => cancelAnimationFrame(frameId)
    }

    const controller = new AbortController()

    requestMyProfile(userId, controller.signal)
      .then((loadedProfile) => {
        if (!controller.signal.aborted) {
          setProfile(loadedProfile)
          setErrorMessage(null)
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return
        }
        if (!controller.signal.aborted) {
          const message =
            error instanceof Error
              ? error.message
              : "Could not load your profile details."
          setErrorMessage(message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [isSessionPending, userId, reloadTick])

  // রিফ্রেশ বাটনে ক্লিক করলে পুনরায় ব্যাকএন্ড থেকে সর্বশেষ তথ্য আনে
  function handleRefresh() {
    if (!userId) {
      return
    }
    setIsLoading(true)
    setErrorMessage(null)
    setReloadTick((prev) => prev + 1)
  }

  const shouldShowLoading = isSessionPending || isLoading
  const roleInfo = profile ? ROLE_META[profile.role] : null
  const joinedDate = formatJoinedDate(profile?.createdAt)
  const shouldRenderBusiness =
    Boolean(profile) && (showBusinessSection || profile?.role === "manager")

  return (
    <div className="space-y-6">
      {/* পেজ হেডার ও রিফ্রেশ বাটন */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {showBusinessSection ? (
              <Building2 className="size-5" aria-hidden="true" />
            ) : (
              <UserIcon className="size-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <h1 className="font-heading text-2xl font-semibold text-foreground">
              {title}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {description}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={shouldShowLoading || !userId}
          className="w-fit"
        >
          <RefreshCw
            className={cn("size-4", shouldShowLoading && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {/* লোডিং স্কিলিটন */}
      {shouldShowLoading && (
        <div className="space-y-6">
          <Card>
            <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
              <Skeleton className="size-20 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2.5">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-64 max-w-full" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-20 rounded-lg" />
              <Skeleton className="h-20 rounded-lg" />
              <Skeleton className="h-20 rounded-lg" />
              <Skeleton className="h-20 rounded-lg" />
            </CardContent>
          </Card>
        </div>
      )}

      {/* লগইন না থাকলে ইউজারকে সাইন-ইন করার নির্দেশনা */}
      {!shouldShowLoading && !userId && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserIcon className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">
                Please sign in to view your profile
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                We could not find an active session. Sign in to view your
                account and contact details.
              </p>
            </div>
            <Link
              href="/login"
              className="mt-2 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Go to Login
            </Link>
          </CardContent>
        </Card>
      )}

      {/* API এরর দেখালে রিট্রাই অপশন */}
      {!shouldShowLoading && userId && errorMessage && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 size-5 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-destructive">
                  Could not load profile
                </p>
                <p className="text-sm text-muted-foreground">{errorMessage}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefresh}
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {/* লোড হওয়া আসল প্রোফাইল তথ্য */}
      {!shouldShowLoading && profile && !errorMessage && (
        <div className="space-y-6">
          {/* প্রোফাইল ওভারভিউ কার্ড (ছবি, নাম, ইমেইল, রোল ও স্ট্যাটাস) */}
          <Card>
            <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary/15 bg-primary/10 text-xl font-semibold text-primary">
                  {isValidHttpsImageUrl(profile.image) ? (
                    <Image
                      src={profile.image}
                      alt={profile.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <span>{getInitials(profile.name)}</span>
                  )}
                </div>

                <div className="space-y-2">
                  <div>
                    <h2 className="font-heading text-xl font-semibold text-foreground">
                      {profile.name}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {profile.email}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {roleInfo && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                          roleInfo.className
                        )}
                      >
                        <ShieldCheck className="size-3.5" aria-hidden="true" />
                        {roleInfo.label}
                      </span>
                    )}

                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                        profile.isActive
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                      )}
                    >
                      {profile.isActive ? "Active" : "Inactive"}
                    </span>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                        profile.emailVerified
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-stone-200 bg-stone-50 text-stone-600"
                      )}
                    >
                      <BadgeCheck className="size-3.5" aria-hidden="true" />
                      {profile.emailVerified
                        ? "Email Verified"
                        : "Email Unverified"}
                    </span>
                  </div>
                </div>
              </div>

              {joinedDate && (
                <div className="flex items-center gap-2 self-start rounded-lg border border-border/80 bg-muted/40 px-3 py-2 text-xs text-muted-foreground sm:self-center">
                  <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                  <span>Joined {joinedDate}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ব্যক্তিগত ও যোগাযোগের তথ্য */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-lg">
                Personal Information
              </CardTitle>
              <CardDescription>
                Your basic account identity and contact details.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <ProfileField icon={UserIcon} label="Full Name" value={profile.name} />
              <ProfileField icon={Mail} label="Email Address" value={profile.email} />
              <ProfileField icon={Phone} label="Phone Number" value={profile.phone} />
              <ProfileField icon={MapPin} label="Address" value={profile.address} />
            </CardContent>
          </Card>

          {/* ম্যানেজারের ক্যাটারিং বিজনেস ইনফো কার্ড */}
          {shouldRenderBusiness && (
            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-lg">
                  Business Information
                </CardTitle>
                <CardDescription>
                  Catering brand details associated with your manager account.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="overflow-hidden rounded-lg border border-border/80 bg-muted/30">
                  {isValidHttpsImageUrl(profile.businessImage) ? (
                    <div className="relative aspect-[16/6] w-full max-w-xl">
                      <Image
                        src={profile.businessImage}
                        alt={profile.businessName ?? "Business banner"}
                        fill
                        sizes="(max-width: 640px) 100vw, 576px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 p-4 text-sm text-muted-foreground">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-background text-muted-foreground shadow-xs">
                        <ImageIcon className="size-5" aria-hidden="true" />
                      </div>
                      <span>No business logo or banner added yet.</span>
                    </div>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <ProfileField
                    icon={Briefcase}
                    label="Business Name"
                    value={profile.businessName}
                  />
                  <ProfileField
                    icon={Building2}
                    label="Business Description"
                    value={profile.businessDescription}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* রিড-অনলি নোট (PATCH /api/v1/users/me যুক্ত হলে এডিট চালু হবে) */}
          <div className="flex items-start gap-2.5 rounded-lg border border-border/80 bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              This profile view is currently read-only. Editing options will be
              added after the profile update API is ready.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
