"use client"

import { useEffect, useState, type ChangeEvent, type SubmitEvent } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  ImageIcon,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Upload,
  User as UserIcon,
  X,
} from "lucide-react"

import { useManagerStatus } from "@/components/dashboard/ManagerStatusProvider"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ApiResponse, UploadedImageData } from "@/types/api.types"
import type { UserRole } from "@/types/auth.types"
import type { UserProfile } from "@/types/user.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024

interface UserProfileViewProps {
  title: string
  description: string
  showBusinessSection?: boolean
}

interface ProfileFormDraft {
  name: string
  image: string
  phone: string
  address: string
  businessName: string
  businessDescription: string
  businessImage: string
}

type ProfileFormErrors = Partial<Record<keyof ProfileFormDraft, string>>
type UploadTarget = "image" | "businessImage"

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
 * বর্তমান প্রোফাইল ডেটা থেকে এডিট ফর্মের প্রাথমিক ড্রাফট তৈরি করে।
 */
function createDraftFromProfile(profile: UserProfile): ProfileFormDraft {
  return {
    name: profile.name ?? "",
    image: profile.image ?? "",
    phone: profile.phone ?? "",
    address: profile.address ?? "",
    businessName: profile.businessName ?? "",
    businessDescription: profile.businessDescription ?? "",
    businessImage: profile.businessImage ?? "",
  }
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
 * ফর্ম সাবমিটের আগে ক্লায়েন্ট-সাইডে সাধারণ ইনপুট ভ্যালিডেশন চালায়।
 */
function validateProfileDraft(
  draft: ProfileFormDraft,
  isManager: boolean
): ProfileFormErrors {
  const errors: ProfileFormErrors = {}
  const trimmedName = draft.name.trim()
  const trimmedImage = draft.image.trim()
  const trimmedPhone = draft.phone.trim()
  const trimmedAddress = draft.address.trim()

  if (trimmedName.length < 2) {
    errors.name = "Name must be at least 2 characters."
  } else if (trimmedName.length > 100) {
    errors.name = "Name cannot exceed 100 characters."
  }

  if (trimmedImage && !trimmedImage.startsWith("https://")) {
    errors.image = "Please provide a valid HTTPS image URL."
  }

  if (trimmedPhone.length > 30) {
    errors.phone = "Phone number cannot exceed 30 characters."
  }

  if (trimmedAddress.length > 300) {
    errors.address = "Address cannot exceed 300 characters."
  }

  if (isManager) {
    const trimmedBusinessName = draft.businessName.trim()
    const trimmedBusinessDescription = draft.businessDescription.trim()
    const trimmedBusinessImage = draft.businessImage.trim()

    if (trimmedBusinessName.length > 150) {
      errors.businessName = "Business name cannot exceed 150 characters."
    }

    if (trimmedBusinessDescription.length > 1000) {
      errors.businessDescription =
        "Business description cannot exceed 1000 characters."
    }

    if (trimmedBusinessImage && !trimmedBusinessImage.startsWith("https://")) {
      errors.businessImage = "Please provide a valid HTTPS image URL."
    }
  }

  return errors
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
            "wrap-break-words text-sm",
            hasValue
              ? "font-medium text-foreground"
              : "text-muted-foreground italic"
          )}
        >
          {hasValue ? value : "Not provided yet"}
        </p>
      </div>
    </div>
  )
}

/**
 * Customer ও Manager উভয়ের ড্যাশবোর্ডে পুনঃব্যবহারযোগ্য Profile ভিউ ও এডিট কম্পোনেন্ট।
 * GET ও PATCH /api/v1/users/me ব্যবহার করে প্রোফাইল দেখা ও আপডেট করার কাজ করে।
 */
export function UserProfileView({
  title,
  description,
  showBusinessSection = false,
}: UserProfileViewProps) {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const userId = session?.user?.id ?? null
  const managerStatus = useManagerStatus()
  const managerStatusVersion = managerStatus?.statusVersion ?? 0

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [isEditing, setIsEditing] = useState<boolean>(false)
  const [draft, setDraft] = useState<ProfileFormDraft>({
    name: "",
    image: "",
    phone: "",
    address: "",
    businessName: "",
    businessDescription: "",
    businessImage: "",
  })
  const [formErrors, setFormErrors] = useState<ProfileFormErrors>({})
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [uploadingField, setUploadingField] = useState<UploadTarget | null>(
    null
  )
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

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
  }, [isSessionPending, userId, reloadTick, managerStatusVersion])

  // রিফ্রেশ বাটনে ক্লিক করলে প্রোফাইল ও ম্যানেজার স্ট্যাটাস পুনরায় ব্যাকএন্ড থেকে আনে
  function handleRefresh() {
    if (!userId) {
      return
    }
    setIsLoading(true)
    setErrorMessage(null)
    setFeedback(null)
    setReloadTick((prev) => prev + 1)
    managerStatus?.refreshStatus()
  }

  // এডিট মোড চালু করে বর্তমান প্রোফাইল ডেটা ফর্মে বসিয়ে দেয়
  function handleStartEdit() {
    if (!profile) {
      return
    }
    setDraft(createDraftFromProfile(profile))
    setFormErrors({})
    setFeedback(null)
    setIsEditing(true)
  }

  // এডিট বাতিল করে নিরাপদভাবে Read-Only ভিউতে ফিরে যায়
  function handleCancelEdit() {
    setIsEditing(false)
    setFormErrors({})
    setFeedback(null)
  }

  // ফর্মের যেকোনো ফিল্ড পরিবর্তন হলে ড্রাফট আপডেট করে ও সংশ্লিষ্ট ফিল্ড এরর মুছে দেয়
  function updateField<K extends keyof ProfileFormDraft>(
    field: K,
    value: ProfileFormDraft[K]
  ) {
    setDraft((prev) => ({ ...prev, [field]: value }))
    setFormErrors((prev) => {
      if (!prev[field]) {
        return prev
      }
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  // প্রোফাইল ছবি বা বিজনেস ব্যানার ImgBB-তে আপলোড করে URL ফর্মে সেট করে
  async function handleImageUpload(
    event: ChangeEvent<HTMLInputElement>,
    target: UploadTarget
  ) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) {
      return
    }

    // ইনঅ্যাক্টিভ ম্যানেজার বিজনেস ব্যানার আপলোড করতে পারবে না
    if (
      target === "businessImage" &&
      (!profile || profile.role !== "manager" || !profile.isActive)
    ) {
      return
    }

    if (!file.type.startsWith("image/")) {
      setFormErrors((prev) => ({
        ...prev,
        [target]: "Please select a valid image file.",
      }))
      return
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setFormErrors((prev) => ({
        ...prev,
        [target]: "Image file size must be 5 MB or less.",
      }))
      return
    }

    setUploadingField(target)
    setFeedback(null)
    setFormErrors((prev) => {
      const next = { ...prev }
      delete next[target]
      return next
    })

    try {
      const formData = new FormData()
      formData.append("image", file)

      const response = await fetch(`${API_BASE_URL}/api/v1/upload`, {
        method: "POST",
        credentials: "include",
        body: formData,
      })

      const payload = await safeParseJson<UploadedImageData>(response)

      if (!response.ok || !payload?.success || !payload.data?.url) {
        throw new Error(payload?.message ?? "Failed to upload image.")
      }

      updateField(target, payload.data.url)
      setFeedback({
        type: "success",
        text: "Image uploaded. Click Save Changes to update your profile.",
      })
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Could not upload image."
      setFormErrors((prev) => ({ ...prev, [target]: message }))
    } finally {
      setUploadingField(null)
    }
  }

  // ফর্ম সাবমিট করলে PATCH /api/v1/users/me কল করে প্রোফাইল আপডেট করে
  async function handleSaveProfile(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!profile || !userId || isSaving || uploadingField) {
      return
    }

    const isActiveManager = profile.role === "manager" && profile.isActive
    const validationErrors = validateProfileDraft(draft, isActiveManager)

    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors)
      return
    }

    setIsSaving(true)
    setFeedback(null)

    const bodyPayload: Record<string, string> = {
      name: draft.name.trim(),
      image: draft.image.trim(),
      phone: draft.phone.trim(),
      address: draft.address.trim(),
    }

    // শুধু অ্যাক্টিভ ম্যানেজার অ্যাকাউন্টের জন্যই বিজনেস ফিল্ডগুলো পাঠানো হয় (backend গার্ডের সাথে মিলিয়ে)
    if (isActiveManager) {
      bodyPayload.businessName = draft.businessName.trim()
      bodyPayload.businessDescription = draft.businessDescription.trim()
      bodyPayload.businessImage = draft.businessImage.trim()
    }

    try {
      const params = new URLSearchParams({ userId })
      const response = await fetch(
        `${API_BASE_URL}/api/v1/users/me?${params.toString()}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(bodyPayload),
        }
      )

      const payload = await safeParseJson<UserProfile>(response)

      if (!response.ok || !payload?.success || !payload.data) {
        if (payload?.errorDetails && payload.errorDetails.length > 0) {
          const nextFieldErrors: ProfileFormErrors = {}
          for (const detail of payload.errorDetails) {
            if (detail.path && detail.path in draft) {
              nextFieldErrors[detail.path as keyof ProfileFormDraft] =
                detail.message
            }
          }
          setFormErrors(nextFieldErrors)
        }
        throw new Error(payload?.message ?? "Failed to update profile.")
      }

      setProfile(payload.data)
      setIsEditing(false)
      setFormErrors({})
      setFeedback({
        type: "success",
        text: "Your profile has been updated successfully.",
      })
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not save your profile changes."
      setFeedback({ type: "error", text: message })
    } finally {
      setIsSaving(false)
    }
  }

  const shouldShowLoading = isSessionPending || isLoading
  const roleInfo = profile ? ROLE_META[profile.role] : null
  const joinedDate = formatJoinedDate(profile?.createdAt)
  const shouldRenderBusiness =
    Boolean(profile) && (showBusinessSection || profile?.role === "manager")
  const showBusinessEditSection = profile?.role === "manager"
  const isInactiveManager = profile?.role === "manager" && !profile.isActive
  const canEditBusiness = profile?.role === "manager" && profile.isActive

  return (
    <div className="space-y-6">
      {/* পেজ হেডার ও অ্যাকশন বাটন */}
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

        <div className="flex flex-wrap items-center gap-2">
          {!isEditing && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={shouldShowLoading || !userId}
            >
              <RefreshCw
                className={cn("size-4", shouldShowLoading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </Button>
          )}

          {!shouldShowLoading && profile && !errorMessage && !isEditing && (
            <Button type="button" size="sm" onClick={handleStartEdit}>
              <Pencil className="size-4" aria-hidden="true" />
              Edit Profile
            </Button>
          )}

          {isEditing && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancelEdit}
              disabled={isSaving || Boolean(uploadingField)}
            >
              <X className="size-4" aria-hidden="true" />
              Cancel
            </Button>
          )}
        </div>
      </div>

      {/* সফল বা ব্যর্থ ফিডব্যাক ব্যানার */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-destructive/30 bg-destructive/5 text-destructive"
          )}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
            )}
            <p>{feedback.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded-sm p-0.5 opacity-70 transition-opacity hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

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
                We could not find an active session. Sign in to view and manage
                your account details.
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

      {/* প্রোফাইল দেখার মোড (Read-Only) */}
      {!shouldShowLoading && profile && !errorMessage && !isEditing && (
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
                  <CalendarDays
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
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
              <ProfileField
                icon={UserIcon}
                label="Full Name"
                value={profile.name}
              />
              <ProfileField
                icon={Mail}
                label="Email Address"
                value={profile.email}
              />
              <ProfileField
                icon={Phone}
                label="Phone Number"
                value={profile.phone}
              />
              <ProfileField
                icon={MapPin}
                label="Address"
                value={profile.address}
              />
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
                    <div className="relative aspect-16/6 w-full max-w-xl">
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
        </div>
      )}

      {/* প্রোফাইল এডিট ফর্ম মোড */}
      {!shouldShowLoading && profile && !errorMessage && isEditing && (
        <form onSubmit={handleSaveProfile} className="space-y-6" noValidate>
          {/* প্রোফাইল ছবি আপডেট সেকশন */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-lg">
                Profile Picture
              </CardTitle>
              <CardDescription>
                Upload a photo or paste a secure HTTPS image URL.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary/15 bg-primary/10 text-xl font-semibold text-primary">
                {isValidHttpsImageUrl(draft.image) ? (
                  <Image
                    src={draft.image}
                    alt={draft.name || profile.name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <span>{getInitials(draft.name || profile.name)}</span>
                )}
              </div>

              <div className="flex-1 space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-image-url">Image URL</Label>
                  <Input
                    id="profile-image-url"
                    type="url"
                    placeholder="https://i.ibb.co/..."
                    value={draft.image}
                    onChange={(e) => updateField("image", e.target.value)}
                    disabled={isSaving || uploadingField === "image"}
                    aria-invalid={Boolean(formErrors.image)}
                  />
                  {formErrors.image && (
                    <p className="text-xs text-destructive">
                      {formErrors.image}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="profile-image-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleImageUpload(e, "image")}
                    disabled={isSaving || Boolean(uploadingField)}
                  />
                  <label
                    htmlFor="profile-image-upload"
                    className={cn(
                      "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground",
                      (isSaving || Boolean(uploadingField)) &&
                        "pointer-events-none opacity-50"
                    )}
                  >
                    {uploadingField === "image" ? (
                      <Loader2
                        className="size-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Upload className="size-3.5" aria-hidden="true" />
                    )}
                    {uploadingField === "image"
                      ? "Uploading..."
                      : "Upload Photo"}
                  </label>

                  {draft.image && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateField("image", "")}
                      disabled={isSaving || uploadingField === "image"}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ব্যক্তিগত তথ্য এডিট সেকশন */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-lg">
                Personal Information
              </CardTitle>
              <CardDescription>
                Update your display name and contact details. Your email and
                role cannot be changed here.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">
                  Full Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="profile-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  disabled={isSaving}
                  placeholder="Enter your full name"
                  aria-invalid={Boolean(formErrors.name)}
                />
                {formErrors.name && (
                  <p className="text-xs text-destructive">{formErrors.name}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-email-readonly">Email Address</Label>
                <Input
                  id="profile-email-readonly"
                  type="email"
                  value={profile.email}
                  disabled
                  readOnly
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Phone Number</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  disabled={isSaving}
                  placeholder="+880 1XXX-XXXXXX"
                  aria-invalid={Boolean(formErrors.phone)}
                />
                {formErrors.phone && (
                  <p className="text-xs text-destructive">{formErrors.phone}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-address">Address</Label>
                <Input
                  id="profile-address"
                  type="text"
                  value={draft.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  disabled={isSaving}
                  placeholder="House, Road, Area, City"
                  aria-invalid={Boolean(formErrors.address)}
                />
                {formErrors.address && (
                  <p className="text-xs text-destructive">
                    {formErrors.address}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* শুধু ম্যানেজারের জন্য বিজনেস তথ্য এডিট সেকশন (ইনঅ্যাক্টিভ হলে রিড-অনলি লকড) */}
          {showBusinessEditSection && (
            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-lg">
                  Business Information
                </CardTitle>
                <CardDescription>
                  {isInactiveManager
                    ? "Your business details are locked while your manager account is inactive."
                    : "Update your catering business name, description, and banner image."}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {isInactiveManager && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-3 text-sm text-amber-900"
                  >
                    <Lock
                      className="mt-0.5 size-4 shrink-0 text-amber-800"
                      aria-hidden="true"
                    />
                    <p>
                      Business information cannot be updated until an
                      administrator reactivates your account. You can still save
                      changes to your personal profile above.
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  <Label htmlFor="business-image-url">
                    Business Logo / Banner
                  </Label>
                  <div className="overflow-hidden rounded-lg border border-border/80 bg-muted/30">
                    {isValidHttpsImageUrl(draft.businessImage) ? (
                      <div className="relative aspect-16/6 w-full max-w-xl">
                        <Image
                          src={draft.businessImage}
                          alt={draft.businessName || "Business banner preview"}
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

                  <Input
                    id="business-image-url"
                    type="url"
                    placeholder="https://i.ibb.co/..."
                    value={draft.businessImage}
                    onChange={(e) =>
                      updateField("businessImage", e.target.value)
                    }
                    disabled={
                      !canEditBusiness ||
                      isSaving ||
                      uploadingField === "businessImage"
                    }
                    aria-invalid={Boolean(formErrors.businessImage)}
                  />
                  {formErrors.businessImage && (
                    <p className="text-xs text-destructive">
                      {formErrors.businessImage}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="business-image-upload"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => handleImageUpload(e, "businessImage")}
                      disabled={
                        !canEditBusiness || isSaving || Boolean(uploadingField)
                      }
                    />
                    <label
                      htmlFor="business-image-upload"
                      className={cn(
                        "inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground",
                        (!canEditBusiness ||
                          isSaving ||
                          Boolean(uploadingField)) &&
                          "pointer-events-none opacity-50"
                      )}
                    >
                      {uploadingField === "businessImage" ? (
                        <Loader2
                          className="size-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Upload className="size-3.5" aria-hidden="true" />
                      )}
                      {uploadingField === "businessImage"
                        ? "Uploading..."
                        : "Upload Banner"}
                    </label>

                    {draft.businessImage && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => updateField("businessImage", "")}
                        disabled={
                          !canEditBusiness ||
                          isSaving ||
                          uploadingField === "businessImage"
                        }
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="business-name">Business Name</Label>
                  <Input
                    id="business-name"
                    type="text"
                    value={draft.businessName}
                    onChange={(e) =>
                      updateField("businessName", e.target.value)
                    }
                    disabled={!canEditBusiness || isSaving}
                    placeholder="e.g. Royal Dhaka Catering"
                    aria-invalid={Boolean(formErrors.businessName)}
                  />
                  {formErrors.businessName && (
                    <p className="text-xs text-destructive">
                      {formErrors.businessName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="business-description">
                    Business Description
                  </Label>
                  <textarea
                    id="business-description"
                    rows={4}
                    value={draft.businessDescription}
                    onChange={(e) =>
                      updateField("businessDescription", e.target.value)
                    }
                    disabled={!canEditBusiness || isSaving}
                    placeholder="Tell customers about your catering specialties and experience..."
                    aria-invalid={Boolean(formErrors.businessDescription)}
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm text-foreground shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
                  />
                  {formErrors.businessDescription && (
                    <p className="text-xs text-destructive">
                      {formErrors.businessDescription}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* সাবমিট ও বাতিল বাটন */}
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancelEdit}
              disabled={isSaving || Boolean(uploadingField)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving || Boolean(uploadingField)}
            >
              {isSaving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
