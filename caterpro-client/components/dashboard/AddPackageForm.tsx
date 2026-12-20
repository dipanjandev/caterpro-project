"use client"

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react"

import { authClient } from "@/lib/auth-client"
import type { ApiResponse, UploadedImageData } from "@/types/api.types"
import type { CategoryOption } from "@/types/category.types"
import type {
  CateringPackage,
  CreatedPackageData,
} from "@/types/package.types"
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
import { Separator } from "@/components/ui/separator"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

// মেনু আইটেমের ফুড ক্যাটাগরির জন্য সহজ সাজেশন তালিকা
const FOOD_CATEGORY_SUGGESTIONS = [
  "Starter",
  "Main Course",
  "Live Counter",
  "Rice & Bread",
  "Dessert",
  "Beverage",
] as const

// ইমেজ আপলোডের অনুমোদিত ফরম্যাট ও সর্বোচ্চ সাইজ (২ MB — ব্যাকএন্ডের Multer রুলের সাথে মিলিয়ে)
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024

interface MenuItemDraft {
  localId: string
  name: string
  foodCategory: string
  description: string
  image: string
}

interface PackageFormState {
  name: string
  categoryId: string
  description: string
  pricePerPerson: string
  minGuestCount: string
  isAvailable: boolean
  additionalInfo: string
}

type SubmitStage = "idle" | "uploading" | "saving"

interface AddPackageFormProps {
  /** এডিট মোডে ব্যবহার করার জন্য বিদ্যমান প্যাকেজ ডেটা */
  initialPackage?: CateringPackage
  /** নতুন প্যাকেজ সফলভাবে তৈরি হলে প্যারেন্টকে জানাতে ব্যবহৃত কলব্যাক */
  onCreated?: (packageName: string) => void
  /** বিদ্যমান প্যাকেজ সফলভাবে আপডেট হলে প্যারেন্টকে জানাতে ব্যবহৃত কলব্যাক */
  onSaved?: (updatedPackage: CateringPackage) => void
  /** বাতিল বা ফিরে যাওয়ার বাটনের কলব্যাক (এডিট বা ম্যানেজ ভিউতে ব্যবহৃত) */
  onCancel?: () => void
}

// খালি ফর্মের প্রাথমিক মান — রিসেট করার সময়ও এটিই পুনরায় ব্যবহৃত হবে
const INITIAL_FORM_STATE: PackageFormState = {
  name: "",
  categoryId: "",
  description: "",
  pricePerPerson: "",
  minGuestCount: "1",
  isAvailable: true,
  additionalInfo: "",
}

// স্টাইলড native textarea ও select-এর শেয়ার্ড ক্লাস (shadcn Input-এর সাথে সামঞ্জস্যপূর্ণ)
const TEXTAREA_CLASS =
  "flex min-h-24 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"

const SELECT_CLASS =
  "flex h-9 w-full rounded-lg border border-input bg-card px-2.5 py-1 text-base text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"

/**
 * প্রতিটি নতুন মেনু আইটেমের জন্য ইউনিক লোকাল কীসহ খালি অবজেক্ট তৈরি করে,
 * যাতে React লিস্ট রেন্ডার ও রিমুভ করার সময় ইনডেক্সজনিত বাগ না হয়।
 */
function createEmptyMenuItem(localId: string): MenuItemDraft {
  return {
    localId,
    name: "",
    foodCategory: "Main Course",
    description: "",
    image: "",
  }
}

/**
 * ব্যাকএন্ডের ApiErrorResponse থেকে ব্যবহারকারীর বোঝার মতো পরিষ্কার এরর টেক্সট তৈরি করে।
 */
function formatApiError(
  payload: Partial<ApiResponse<unknown>> | null,
  fallbackMessage: string
): string {
  if (!payload) {
    return fallbackMessage
  }

  if (payload.errorDetails && payload.errorDetails.length > 0) {
    const details = payload.errorDetails
      .map((detail) =>
        detail.path ? `${detail.path}: ${detail.message}` : detail.message
      )
      .join(" | ")
    return `${payload.message ?? fallbackMessage} (${details})`
  }

  return payload.message ?? fallbackMessage
}

/**
 * JSON রেসপন্স নিরাপদভাবে পার্স করে (নন-JSON সার্ভার এরর এলেও যেন ক্র্যাশ না করে)।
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
 * ব্যাকএন্ড থেকে অ্যাক্টিভ ক্যাটাগরি তালিকা সংগ্রহ করে (pure async ফাংশন)।
 * স্টেট আপডেট আলাদা রাখার ফলে React 19 ESLint ও এরর হ্যান্ডলিং দুটোই পরিষ্কার থাকে।
 */
async function requestCategories(
  signal?: AbortSignal
): Promise<CategoryOption[]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/categories`, {
    signal,
  })
  const payload = await safeParseJson<CategoryOption[]>(response)

  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(formatApiError(payload, "Failed to load categories."))
  }

  return payload.data
}

/**
 * ক্যাটারিং ম্যানেজারের জন্য নতুন প্যাকেজ তৈরি ও বিদ্যমান প্যাকেজ এডিটের শেয়ার্ড ফর্ম।
 * ১) GET /api/v1/categories থেকে আসল ক্যাটাগরি লোড করে।
 * ২) নতুন কভার ছবি বাছাই করা হলে POST /api/v1/upload দিয়ে ImgBB-তে আপলোড করে।
 * ৩) create মোডে POST /api/v1/packages এবং edit মোডে PATCH /api/v1/packages/:id কল করে।
 */
export function AddPackageForm({
  initialPackage,
  onCreated,
  onSaved,
  onCancel,
}: AddPackageFormProps) {
  const isEditMode = Boolean(initialPackage)
  const { data: session, isPending: isSessionPending } = authClient.useSession()

  const [formState, setFormState] = useState<PackageFormState>(() =>
    initialPackage
      ? {
          name: initialPackage.name,
          categoryId: initialPackage.categoryId._id,
          description: initialPackage.description,
          pricePerPerson: String(initialPackage.pricePerPerson),
          minGuestCount: String(initialPackage.minGuestCount),
          isAvailable: initialPackage.isAvailable,
          additionalInfo: initialPackage.additionalInfo ?? "",
        }
      : INITIAL_FORM_STATE
  )
  const [menuItems, setMenuItems] = useState<MenuItemDraft[]>(() => {
    if (initialPackage && initialPackage.menuItems.length > 0) {
      return initialPackage.menuItems.map((item, index) => ({
        localId: item._id ?? `existing-${index + 1}`,
        name: item.name,
        foodCategory: item.foodCategory,
        description: item.description ?? "",
        image: item.image ?? "",
      }))
    }
    return initialPackage ? [] : [createEmptyMenuItem("item-1")]
  })

  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState<boolean>(true)
  const [categoriesError, setCategoriesError] = useState<string | null>(null)

  const [coverImageFile, setCoverImageFile] = useState<File | null>(null)
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(
    () => initialPackage?.image ?? null
  )
  // একই ছবি একবার আপলোড হয়ে গেলে পুনরায় আপলোড এড়াতে URL ক্যাশ করা হয়
  const [uploadedCoverUrl, setUploadedCoverUrl] = useState<string | null>(
    () => initialPackage?.image ?? null
  )
  const [imageError, setImageError] = useState<string | null>(null)

  const [submitStage, setSubmitStage] = useState<SubmitStage>("idle")
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null)

  // প্রতিটি নতুন মেনু আইটেমের ইউনিক আইডি তৈরি করতে কাউন্টার রেফ
  const nextItemIdRef = useRef<number>(
    initialPackage ? initialPackage.menuItems.length + 1 : 2
  )
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const isSubmitting = submitStage !== "idle"

  // পেজ লোড হওয়ার পর একবার ক্যাটাগরি তালিকা ফেচ করা হয় (AbortController সহ)
  useEffect(() => {
    const controller = new AbortController()

    requestCategories(controller.signal)
      .then((loadedCategories) => {
        setCategories(loadedCategories)
        setCategoriesError(null)
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return
        }
        const message =
          error instanceof Error
            ? error.message
            : "Could not load categories from the server."
        setCategoriesError(message)
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCategoriesLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [])

  // ক্যাটাগরি লোড ব্যর্থ হলে ম্যানুয়ালি পুনরায় চেষ্টা করার হ্যান্ডলার
  async function handleRetryCategories() {
    setCategoriesLoading(true)
    setCategoriesError(null)

    try {
      const loadedCategories = await requestCategories()
      setCategories(loadedCategories)
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not load categories from the server."
      setCategoriesError(message)
    } finally {
      setCategoriesLoading(false)
    }
  }

  // লোকাল blob অবজেক্ট URL মেমোরি লিক এড়াতে আনমাউন্ট বা পরিবর্তনের সময় revoke করা হয়
  useEffect(() => {
    return () => {
      if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreviewUrl)
      }
    }
  }, [coverPreviewUrl])

  // মৌলিক টেক্সট/নাম্বার ফিল্ড পরিবর্তনের সাধারণ হ্যান্ডলার
  function handleFieldChange(
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target
    setSubmitError(null)
    setSubmitSuccess(null)
    setFormState((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  // প্যাকেজ অ্যাভেইলেবিলিটি চেকবক্স টগল করার হ্যান্ডলার
  function handleAvailabilityChange(event: ChangeEvent<HTMLInputElement>) {
    setSubmitError(null)
    setSubmitSuccess(null)
    setFormState((prev) => ({
      ...prev,
      isAvailable: event.target.checked,
    }))
  }

  // কভার ছবি নির্বাচন ও ক্লায়েন্ট-সাইড টাইপ/সাইজ যাচাই
  function handleCoverImageChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null
    setImageError(null)
    setSubmitError(null)
    setSubmitSuccess(null)

    if (!selectedFile) {
      return
    }

    if (!ALLOWED_IMAGE_TYPES.includes(selectedFile.type)) {
      setImageError("Only JPG, PNG, or WebP images are allowed.")
      event.target.value = ""
      return
    }

    if (selectedFile.size > MAX_IMAGE_SIZE_BYTES) {
      setImageError("Image size must be 2 MB or less.")
      event.target.value = ""
      return
    }

    // নতুন ছবি বাছাই করলে আগের লোকাল প্রিভিউ ও ক্যাশ করা আপলোড URL পরিষ্কার করা হয়
    if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreviewUrl)
    }

    const nextPreviewUrl = URL.createObjectURL(selectedFile)
    setCoverImageFile(selectedFile)
    setCoverPreviewUrl(nextPreviewUrl)
    setUploadedCoverUrl(null)
  }

  // নির্বাচিত কভার ছবি মুছে ফেলার হ্যান্ডলার
  function handleRemoveCoverImage() {
    if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreviewUrl)
    }
    setCoverImageFile(null)
    setCoverPreviewUrl(null)
    setUploadedCoverUrl(null)
    setImageError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  // নতুন একটি এম্বেডেড মেনু আইটেম যোগ করে
  function handleAddMenuItem() {
    const newId = `item-${nextItemIdRef.current}`
    nextItemIdRef.current += 1
    setSubmitError(null)
    setSubmitSuccess(null)
    setMenuItems((prev) => [...prev, createEmptyMenuItem(newId)])
  }

  // নির্দিষ্ট মেনু আইটেমের যেকোনো ফিল্ড আপডেট করে
  function handleMenuItemChange(
    localId: string,
    field: keyof Omit<MenuItemDraft, "localId">,
    value: string
  ) {
    setSubmitError(null)
    setSubmitSuccess(null)
    setMenuItems((prev) =>
      prev.map((item) =>
        item.localId === localId ? { ...item, [field]: value } : item
      )
    )
  }

  // নির্দিষ্ট মেনু আইটেম তালিকা থেকে বাদ দেয়
  function handleRemoveMenuItem(localId: string) {
    setSubmitError(null)
    setSubmitSuccess(null)
    setMenuItems((prev) => prev.filter((item) => item.localId !== localId))
  }

  // পুরো ফর্ম প্রাথমিক অবস্থায় ফিরিয়ে আনে (অপশনালভাবে সাকসেস মেসেজ রেখে)
  function resetForm(keepSuccessMessage = false) {
    setFormState(INITIAL_FORM_STATE)
    setMenuItems([createEmptyMenuItem(`item-${nextItemIdRef.current}`)])
    nextItemIdRef.current += 1
    handleRemoveCoverImage()
    setSubmitError(null)
    if (!keepSuccessMessage) {
      setSubmitSuccess(null)
    }
  }

  // কভার ছবি ImgBB আপলোড এন্ডপয়েন্টে পাঠিয়ে URL সংগ্রহ করে
  async function uploadCoverImage(file: File): Promise<string> {
    const formData = new FormData()
    // ব্যাকএন্ডের Multer মিডলওয়্যারে ফিল্ড নাম "image" নির্ধারিত আছে
    formData.append("image", file)

    const response = await fetch(`${API_BASE_URL}/api/v1/upload`, {
      method: "POST",
      credentials: "include",
      body: formData,
    })

    const payload = await safeParseJson<UploadedImageData>(response)

    if (!response.ok || !payload?.success || !payload.data?.url) {
      throw new Error(formatApiError(payload, "Failed to upload cover image."))
    }

    return payload.data.url
  }

  // ফর্ম সাবমিট হ্যান্ডলার: আগে ছবি আপলোড, এরপর প্যাকেজ ডাটাবেসে সংরক্ষণ
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    setSubmitSuccess(null)
    setImageError(null)

    const managerId = session?.user?.id
    if (!isEditMode && !managerId) {
      setSubmitError("Please sign in to create a package.")
      return
    }

    if (!coverImageFile && !uploadedCoverUrl) {
      const msg = "Please select a cover image for this package."
      setImageError(msg)
      setSubmitError(msg)
      return
    }

    const trimmedName = formState.name.trim()
    const trimmedDescription = formState.description.trim()
    const pricePerPerson = Number(formState.pricePerPerson)
    const minGuestCount = Number(formState.minGuestCount)

    if (trimmedDescription.length < 10) {
      setSubmitError("Package description must be at least 10 characters.")
      return
    }

    if (!Number.isFinite(pricePerPerson) || pricePerPerson < 1) {
      setSubmitError("Price per person must be at least 1 BDT.")
      return
    }

    if (!Number.isInteger(minGuestCount) || minGuestCount < 1) {
      setSubmitError("Minimum guest count must be a whole number of at least 1.")
      return
    }

    try {
      // ধাপ ১: কভার ছবি এখনো আপলোড না হয়ে থাকলে ImgBB-তে আপলোড করা হয়
      let coverImageUrl = uploadedCoverUrl
      if (!coverImageUrl && coverImageFile) {
        setSubmitStage("uploading")
        coverImageUrl = await uploadCoverImage(coverImageFile)
        setUploadedCoverUrl(coverImageUrl)
      }

      if (!coverImageUrl) {
        throw new Error("Cover image URL could not be determined.")
      }

      // ধাপ ২: ফাঁকা ঐচ্ছিক ফিল্ড বাদ দিয়ে ব্যাকএন্ডের Zod স্কিমা অনুযায়ী পেলোড তৈরি
      const sharedPackageFields = {
        categoryId: formState.categoryId,
        name: trimmedName,
        description: trimmedDescription,
        image: coverImageUrl,
        pricePerPerson,
        minGuestCount,
        isAvailable: formState.isAvailable,
        additionalInfo: formState.additionalInfo.trim() || undefined,
        menuItems: menuItems.map((item) => ({
          name: item.name.trim(),
          foodCategory: item.foodCategory.trim(),
          description: item.description.trim() || undefined,
          image: item.image.trim() || undefined,
        })),
      }

      setSubmitStage("saving")

      if (isEditMode && initialPackage) {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/packages/${initialPackage._id}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(sharedPackageFields),
          }
        )

        const payload = await safeParseJson<CateringPackage>(response)

        if (!response.ok || !payload?.success || !payload.data) {
          throw new Error(formatApiError(payload, "Failed to update package."))
        }

        setSubmitSuccess(
          `Package "${payload.data.name}" has been updated successfully.`
        )
        onSaved?.(payload.data)
      } else {
        const response = await fetch(`${API_BASE_URL}/api/v1/packages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            managerId,
            ...sharedPackageFields,
          }),
        })

        const payload = await safeParseJson<CreatedPackageData>(response)

        if (!response.ok || !payload?.success) {
          throw new Error(formatApiError(payload, "Failed to create package."))
        }

        const createdName = payload.data?.name ?? trimmedName
        resetForm(true)
        setSubmitSuccess(
          `Package "${createdName}" has been created successfully.`
        )
        onCreated?.(createdName)
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong while saving the package."
      setSubmitError(message)
    } finally {
      setSubmitStage("idle")
    }
  }

  // শুধু UI প্রিভিউর জন্য সর্বনিম্ন সম্ভাব্য মোট মূল্য দেখানো হচ্ছে।
  // আসল মোট মূল্য সবসময় ব্যাকএন্ডে pricePerPerson * guestCount দিয়ে হিসাব হবে।
  const parsedPrice = Number(formState.pricePerPerson)
  const parsedGuests = Number(formState.minGuestCount)
  const estimatedMinimumTotal =
    Number.isFinite(parsedPrice) &&
    parsedPrice > 0 &&
    Number.isFinite(parsedGuests) &&
    parsedGuests > 0
      ? parsedPrice * parsedGuests
      : null

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* সেশন না থাকলে লগইন করার স্পষ্ট বার্তা */}
      {!isSessionPending && !session?.user ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p className="leading-relaxed">
              You are not signed in. Please log in to attach this package to
              your manager account.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/login" />}
            className="border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            Go to Login
          </Button>
        </div>
      ) : null}

      {submitError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p className="leading-relaxed">{submitError}</p>
        </div>
      ) : null}

      {submitSuccess ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-accent px-4 py-3 text-sm text-foreground"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="leading-relaxed">{submitSuccess}</p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* বাম কলাম: মৌলিক তথ্য, এম্বেডেড মেনু আইটেম এবং অতিরিক্ত তথ্য */}
        <div className="space-y-6 lg:col-span-2">
          {/* ১. মৌলিক তথ্য কার্ড */}
          <Card className="rounded-xl border-border/80 bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="font-heading text-lg text-foreground">
                Basic Details
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Give your catering package a clear name, category, and overview.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="package-name">
                    Package Name <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="package-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    disabled={isSubmitting}
                    value={formState.name}
                    onChange={handleFieldChange}
                    placeholder="e.g. Royal Shahi Wedding Feast"
                    className="h-9 bg-card"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="package-category">
                    Category <span className="text-primary">*</span>
                  </Label>
                  <select
                    id="package-category"
                    name="categoryId"
                    required
                    disabled={categoriesLoading || isSubmitting}
                    value={formState.categoryId}
                    onChange={handleFieldChange}
                    className={SELECT_CLASS}
                  >
                    <option value="">
                      {categoriesLoading
                        ? "Loading categories..."
                        : categories.length === 0
                          ? "No categories available"
                          : "Select a category"}
                    </option>
                    {categories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                  </select>

                  {categoriesError ? (
                    <div className="flex items-center justify-between gap-2 text-xs text-destructive">
                      <span className="truncate">{categoriesError}</span>
                      <button
                        type="button"
                        onClick={handleRetryCategories}
                        className="inline-flex shrink-0 items-center gap-1 font-medium underline underline-offset-2 hover:text-destructive/80"
                      >
                        <RefreshCw className="size-3" />
                        Retry
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="package-description">
                  Description <span className="text-primary">*</span>
                </Label>
                <textarea
                  id="package-description"
                  name="description"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={4}
                  disabled={isSubmitting}
                  value={formState.description}
                  onChange={handleFieldChange}
                  placeholder="Describe the dining experience, serving style, and what makes this package special..."
                  className={TEXTAREA_CLASS}
                />
                <p className="text-xs text-muted-foreground">
                  Minimum 10 characters required (max 2,000 characters).
                </p>
              </div>
            </CardContent>
          </Card>

          {/* ২. এম্বেডেড মেনু আইটেমস কার্ড (আলাদা /menus রাউট ছাড়াই প্যাকেজের ভেতরেই) */}
          <Card className="rounded-xl border-border/80 bg-card shadow-sm">
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 font-heading text-lg text-foreground">
                  <UtensilsCrossed className="size-4 text-primary" />
                  Menu Items
                </CardTitle>
                <CardDescription className="mt-1 text-muted-foreground">
                  Add dishes included inside this package. They are stored
                  directly with the package.
                </CardDescription>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={handleAddMenuItem}
                className="shrink-0 border-primary/30 text-primary hover:bg-accent hover:text-primary"
              >
                <Plus className="size-4" />
                Add Menu Item
              </Button>
            </CardHeader>

            <CardContent className="space-y-4">
              {menuItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-6 py-8 text-center">
                  <UtensilsCrossed className="mb-2 size-6 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">
                    No menu items added yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Click &ldquo;Add Menu Item&rdquo; above to list the dishes
                    in this package.
                  </p>
                </div>
              ) : (
                menuItems.map((item, index) => (
                  <div
                    key={item.localId}
                    className="space-y-4 rounded-xl border border-border/80 bg-background/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">
                        Menu Item #{index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isSubmitting}
                        onClick={() => handleRemoveMenuItem(item.localId)}
                        className="h-7 px-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Remove menu item ${index + 1}`}
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </Button>
                    </div>

                    <Separator className="bg-border/70" />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`${item.localId}-name`}>
                          Item Name <span className="text-primary">*</span>
                        </Label>
                        <Input
                          id={`${item.localId}-name`}
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          disabled={isSubmitting}
                          value={item.name}
                          onChange={(event) =>
                            handleMenuItemChange(
                              item.localId,
                              "name",
                              event.target.value
                            )
                          }
                          placeholder="e.g. Kacchi Biryani"
                          className="h-9 bg-card"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`${item.localId}-category`}>
                          Food Category <span className="text-primary">*</span>
                        </Label>
                        <Input
                          id={`${item.localId}-category`}
                          type="text"
                          required
                          minLength={2}
                          maxLength={60}
                          disabled={isSubmitting}
                          list="food-category-options"
                          value={item.foodCategory}
                          onChange={(event) =>
                            handleMenuItemChange(
                              item.localId,
                              "foodCategory",
                              event.target.value
                            )
                          }
                          placeholder="e.g. Main Course"
                          className="h-9 bg-card"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`${item.localId}-description`}>
                          Description{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            (optional)
                          </span>
                        </Label>
                        <Input
                          id={`${item.localId}-description`}
                          type="text"
                          maxLength={500}
                          disabled={isSubmitting}
                          value={item.description}
                          onChange={(event) =>
                            handleMenuItemChange(
                              item.localId,
                              "description",
                              event.target.value
                            )
                          }
                          placeholder="e.g. Slow-cooked basmati rice with mutton"
                          className="h-9 bg-card"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`${item.localId}-image`}>
                          Image URL{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            (optional)
                          </span>
                        </Label>
                        <Input
                          id={`${item.localId}-image`}
                          type="url"
                          disabled={isSubmitting}
                          value={item.image}
                          onChange={(event) =>
                            handleMenuItemChange(
                              item.localId,
                              "image",
                              event.target.value
                            )
                          }
                          placeholder="https://i.ibb.co/..."
                          className="h-9 bg-card"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}

              {/* ফুড ক্যাটাগরি ইনপুটের জন্য ব্রাউজার অটোকমপ্লিট সাজেশন */}
              <datalist id="food-category-options">
                {FOOD_CATEGORY_SUGGESTIONS.map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
              </datalist>
            </CardContent>
          </Card>

          {/* ৩. অতিরিক্ত তথ্য কার্ড */}
          <Card className="rounded-xl border-border/80 bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="font-heading text-lg text-foreground">
                Additional Information
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Optional notes about serving duration, setup requirements, or
                dietary guidance.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Label htmlFor="package-additional-info">
                Serving Notes &amp; Conditions{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (optional)
                </span>
              </Label>
              <textarea
                id="package-additional-info"
                name="additionalInfo"
                rows={3}
                maxLength={1000}
                disabled={isSubmitting}
                value={formState.additionalInfo}
                onChange={handleFieldChange}
                placeholder="e.g. Chafing dishes and uniformed serving staff included for up to 4 hours."
                className={TEXTAREA_CLASS}
              />
            </CardContent>
          </Card>
        </div>

        {/* ডান কলাম: মূল্য ও অতিথি, কভার ছবি এবং অ্যাকশন বাটন */}
        <div className="space-y-6">
          {/* মূল্য ও অতিথি কার্ড */}
          <Card className="rounded-xl border-border/80 bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-heading text-lg text-foreground">
                <Banknote className="size-4 text-primary" />
                Pricing &amp; Availability
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Fixed per-person rate. No negotiation or partial payments.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="package-price">
                  Price Per Person (BDT){" "}
                  <span className="text-primary">*</span>
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                    ৳
                  </span>
                  <Input
                    id="package-price"
                    name="pricePerPerson"
                    type="number"
                    min={1}
                    step="1"
                    required
                    disabled={isSubmitting}
                    value={formState.pricePerPerson}
                    onChange={handleFieldChange}
                    placeholder="850"
                    className="h-9 bg-card pl-7"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="package-min-guests">
                  Minimum Guest Count <span className="text-primary">*</span>
                </Label>
                <div className="relative">
                  <Users className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="package-min-guests"
                    name="minGuestCount"
                    type="number"
                    min={1}
                    step="1"
                    required
                    disabled={isSubmitting}
                    value={formState.minGuestCount}
                    onChange={handleFieldChange}
                    placeholder="1"
                    className="h-9 bg-card pl-9"
                  />
                </div>
              </div>

              {/* লাইভ মিনিমাম টোটাল প্রিভিউ (শুধু দেখার জন্য) */}
              <div className="rounded-lg border border-border/80 bg-background/80 px-3.5 py-2.5 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Minimum order preview</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {estimatedMinimumTotal !== null
                      ? `৳${estimatedMinimumTotal.toLocaleString("en-US")}`
                      : "—"}
                  </span>
                </div>
              </div>

              <Separator className="bg-border/70" />

              <label
                htmlFor="package-available"
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-border/70 bg-background/60 p-3 transition-colors hover:bg-accent/50"
              >
                <input
                  id="package-available"
                  name="isAvailable"
                  type="checkbox"
                  disabled={isSubmitting}
                  checked={formState.isAvailable}
                  onChange={handleAvailabilityChange}
                  className="mt-0.5 size-4 accent-primary"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-foreground">
                    Available for Booking
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Uncheck to temporarily hide this package from new bookings.
                  </span>
                </span>
              </label>
            </CardContent>
          </Card>

          {/* কভার ছবি কার্ড */}
          <Card className="rounded-xl border-border/80 bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-heading text-lg text-foreground">
                <ImagePlus className="size-4 text-primary" />
                Cover Image <span className="text-primary">*</span>
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                JPG, PNG, or WebP up to 2 MB. Uploaded to ImgBB on save.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {coverPreviewUrl ? (
                <div className="space-y-2.5">
                  <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border/80 bg-muted">
                    <Image
                      src={coverPreviewUrl}
                      alt="Selected package cover preview"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleRemoveCoverImage}
                      aria-label="Remove cover image"
                      className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-foreground/75 text-background transition-colors hover:bg-foreground disabled:opacity-50"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    Selected: {coverImageFile?.name ?? "Current cover image"}
                    {uploadedCoverUrl ? " (uploaded)" : ""}
                  </p>
                </div>
              ) : (
                <label
                  htmlFor="package-cover-image"
                  className="flex aspect-video w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-primary/35 bg-background/70 px-4 text-center transition-colors hover:border-primary/60 hover:bg-accent/40"
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-accent text-primary">
                    <ImagePlus className="size-5" />
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    Click to select cover photo
                  </span>
                  <span className="text-xs text-muted-foreground">
                    JPG, PNG, or WebP (max 2 MB)
                  </span>
                </label>
              )}

              <input
                ref={fileInputRef}
                id="package-cover-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={isSubmitting}
                onChange={handleCoverImageChange}
                className="sr-only"
              />

              {imageError ? (
                <p className="flex items-center gap-1.5 text-xs text-destructive">
                  <AlertCircle className="size-3.5 shrink-0" />
                  {imageError}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* অ্যাকশন বাটন কার্ড */}
          <Card className="rounded-xl border-border/80 bg-card shadow-sm">
            <CardContent className="space-y-3 pt-5">
              <Button
                type="submit"
                size="lg"
                disabled={
                  isSubmitting ||
                  (!isEditMode && (isSessionPending || !session?.user)) ||
                  categoriesLoading
                }
                className="w-full font-medium shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    {submitStage === "uploading"
                      ? "Uploading Image..."
                      : isEditMode
                        ? "Updating Package..."
                        : "Saving Package..."}
                  </>
                ) : (
                  <>
                    <Save className="size-4" />
                    {isEditMode ? "Update Package" : "Save Package"}
                  </>
                )}
              </Button>
              {isEditMode || onCancel ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isSubmitting}
                  onClick={() => (onCancel ? onCancel() : resetForm(false))}
                  className="w-full"
                >
                  <X className="size-4" />
                  Cancel
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isSubmitting}
                  onClick={() => resetForm(false)}
                  className="w-full"
                >
                  <RotateCcw className="size-4" />
                  Reset Form
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  )
}
