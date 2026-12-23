"use client"

import { authFetch } from "@/lib/api-auth"
import { toast } from "sonner"
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from "react"
import Image from "next/image"
import {
  AlertCircle,
  CheckCircle2,
  FolderKanban,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react"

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
import type { ApiResponse, UploadedImageData } from "@/types/api.types"
import type { Category, DeleteCategoryResult } from "@/types/category.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

// ইমেজ আপলোডের অনুমোদিত ফরম্যাট ও সর্বোচ্চ সাইজ (২ MB — ব্যাকএন্ডের Multer রুলের সাথে মিলিয়ে)
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024

type StatusFilter = "all" | "active" | "inactive"

interface AppliedFilters {
  search: string
  status: StatusFilter
}

interface CategoryFormDraft {
  name: string
  description: string
  icon: string
  image: string
  isActive: boolean
}

type CategoryFormErrors = Partial<Record<keyof CategoryFormDraft, string>>

const DEFAULT_FILTERS: AppliedFilters = {
  search: "",
  status: "all",
}

const EMPTY_FORM_DRAFT: CategoryFormDraft = {
  name: "",
  description: "",
  icon: "",
  image: "",
  isActive: true,
}

const STATUS_ITEMS: Record<StatusFilter, string> = {
  all: "All Statuses",
  active: "Active",
  inactive: "Inactive",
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
 * HTTPS ইমেজ URL কি না যাচাই করে, যাতে অবৈধ লিংকে Next Image ক্র্যাশ না করে।
 */
function isValidHttpsImageUrl(url?: string): url is string {
  if (!url) {
    return false
  }
  try {
    const parsed = new URL(url.trim())
    return parsed.protocol === "https:"
  } catch {
    return false
  }
}

/**
 * ISO তারিখ স্ট্রিংকে সংক্ষিপ্ত পাঠযোগ্য ফরম্যাটে (যেমন: Dec 21, 2026) রূপান্তর করে।
 */
function formatDate(dateValue?: string): string {
  if (!dateValue) {
    return "—"
  }
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date)
}

/**
 * GET /api/v1/categories?includeInactive=true থেকে অ্যাডমিনের জন্য সব ক্যাটাগরি আনে।
 */
async function requestAdminCategories(
  filters: AppliedFilters,
  signal?: AbortSignal
): Promise<Category[]> {
  const params = new URLSearchParams({
    includeInactive: "true",
  })

  if (filters.search.trim()) {
    params.set("search", filters.search.trim())
  }
  if (filters.status === "active") {
    params.set("isActive", "true")
  } else if (filters.status === "inactive") {
    params.set("isActive", "false")
  }

  const response = await authFetch(
    `${API_BASE_URL}/api/v1/categories?${params.toString()}`,
    {
      cache: "no-store",
      credentials: "include",
      signal,
    }
  )

  const payload = await safeParseJson<Category[]>(response)
  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(payload?.message ?? "Failed to load categories.")
  }

  return payload.data
}

/**
 * ক্যাটাগরির ছবি থাকলে Next Image এবং না থাকলে আইকনসহ ফলব্যাক থাম্বনেইল দেখায়।
 */
function CategoryThumbnail({ category }: { category: Category }) {
  if (isValidHttpsImageUrl(category.image)) {
    return (
      <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-muted">
        <Image
          src={category.image}
          alt={category.name}
          fill
          sizes="40px"
          className="object-cover"
        />
      </div>
    )
  }

  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/15 bg-accent text-primary">
      <FolderKanban className="size-4" strokeWidth={1.75} />
    </div>
  )
}

/**
 * ক্যাটাগরি ফর্মের ক্লায়েন্ট-সাইড ভ্যালিডেশন (ব্যাকএন্ডের Zod রুলের সাথে মিলিয়ে)।
 */
function validateCategoryDraft(draft: CategoryFormDraft): CategoryFormErrors {
  const errors: CategoryFormErrors = {}
  const trimmedName = draft.name.trim()
  const trimmedDescription = draft.description.trim()
  const trimmedIcon = draft.icon.trim()
  const trimmedImage = draft.image.trim()

  if (trimmedName.length < 2) {
    errors.name = "Category name must be at least 2 characters."
  } else if (trimmedName.length > 100) {
    errors.name = "Category name cannot exceed 100 characters."
  }

  if (trimmedDescription.length > 500) {
    errors.description = "Description cannot exceed 500 characters."
  }

  if (trimmedIcon.length > 60) {
    errors.icon = "Icon name cannot exceed 60 characters."
  }

  if (trimmedImage !== "" && !isValidHttpsImageUrl(trimmedImage)) {
    errors.image = "Please provide a valid HTTPS image URL."
  }

  return errors
}

/**
 * অ্যাডমিন ড্যাশবোর্ডে ক্যাটারিং ক্যাটাগরি CRUD (তালিকা, সার্চ, ফিল্টার, তৈরি, এডিট,
 * Active/Inactive টগল এবং নিরাপদ ডিলিট/ডিঅ্যাক্টিভেট) পরিচালনার কম্পোনেন্ট।
 */
export function AdminCategoriesManager() {
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [searchInput, setSearchInput] = useState<string>("")
  const [filters, setFilters] = useState<AppliedFilters>(DEFAULT_FILTERS)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [listError, setListError] = useState<string | null>(null)

  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  // Add / Edit শিট স্টেট
  const [isSheetOpen, setIsSheetOpen] = useState<boolean>(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [formDraft, setFormDraft] =
    useState<CategoryFormDraft>(EMPTY_FORM_DRAFT)
  const [formErrors, setFormErrors] = useState<CategoryFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false)
  const [isSaving, setIsSaving] = useState<boolean>(false)

  // দ্রুত Active/Inactive টগল এবং নিরাপদ ডিলিট মডাল স্টেট
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [isDeleting, setIsDeleting] = useState<boolean>(false)

  // ফিল্টার বা রিফ্রেশ পরিবর্তনের সাথে সাথে ব্যাকএন্ড থেকে ক্যাটাগরি তালিকা লোড করা হয়
  useEffect(() => {
    const controller = new AbortController()

    requestAdminCategories(filters, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setCategories(data)
          setListError(null)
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
              : "Could not load categories."
          setListError(message)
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
  }, [filters, reloadTick])

  const hasActiveFilters = filters.search !== "" || filters.status !== "all"

  // ফিল্টার আপডেট করে লোডিং চালু করে
  function updateFilters(next: Partial<AppliedFilters>) {
    setIsLoading(true)
    setListError(null)
    setFilters((prev) => ({
      ...prev,
      ...next,
    }))
  }

  // সার্চ ফর্ম সাবমিট হলে ব্যাকএন্ডে সার্চ কুয়েরি প্রয়োগ করে
  function handleSearchSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    updateFilters({ search: searchInput.trim() })
  }

  // সব সার্চ ও স্ট্যাটাস ফিল্টার পরিষ্কার করে
  function handleClearFilters() {
    setSearchInput("")
    updateFilters(DEFAULT_FILTERS)
  }

  // তালিকা ম্যানুয়ালি রিফ্রেশ করে
  function handleRefresh() {
    setIsLoading(true)
    setListError(null)
    setReloadTick((prev) => prev + 1)
  }

  // নতুন ক্যাটাগরি তৈরির জন্য খালি শিট খোলে
  function handleOpenCreateSheet() {
    setEditingCategory(null)
    setFormDraft(EMPTY_FORM_DRAFT)
    setFormErrors({})
    setFormError(null)
    setIsSheetOpen(true)
  }

  // বিদ্যমান ক্যাটাগরি এডিটের জন্য প্রি-ফিল্ড শিট খোলে
  function handleOpenEditSheet(category: Category) {
    setEditingCategory(category)
    setFormDraft({
      name: category.name,
      description: category.description ?? "",
      icon: category.icon ?? "",
      image: category.image ?? "",
      isActive: category.isActive,
    })
    setFormErrors({})
    setFormError(null)
    setIsSheetOpen(true)
  }

  // সেভ বা আপলোড চলাকালে শিট বন্ধ হওয়া আটকায়
  function handleSheetOpenChange(nextOpen: boolean) {
    if (!nextOpen && (isSaving || isUploadingImage)) {
      return
    }
    setIsSheetOpen(nextOpen)
    if (!nextOpen) {
      setEditingCategory(null)
      setFormErrors({})
      setFormError(null)
    }
  }

  // POST /api/v1/upload ব্যবহার করে ক্যাটাগরি ইমেজ ImgBB-তে আপলোড করে
  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) {
      return
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFormErrors((prev) => ({
        ...prev,
        image: "Only JPG, PNG, and WebP images are allowed.",
      }))
      return
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFormErrors((prev) => ({
        ...prev,
        image: "Image size must be 2 MB or smaller.",
      }))
      return
    }

    setIsUploadingImage(true)
    setFormError(null)
    setFormErrors((prev) => ({ ...prev, image: undefined }))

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

      setFormDraft((prev) => ({
        ...prev,
        image: payload.data!.url,
      }))
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Could not upload image."
      setFormErrors((prev) => ({
        ...prev,
        image: message,
      }))
    } finally {
      setIsUploadingImage(false)
    }
  }

  // ক্যাটাগরি তৈরি (POST) অথবা আপডেট (PATCH) সাবমিট হ্যান্ডলার
  async function handleSaveCategory(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSaving || isUploadingImage) {
      return
    }

    const validationErrors = validateCategoryDraft(formDraft)
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors)
      return
    }

    setIsSaving(true)
    setFormErrors({})
    setFormError(null)
    setFeedback(null)

    const isEditing = editingCategory !== null
    const trimmedName = formDraft.name.trim()
    const trimmedDescription = formDraft.description.trim()
    const trimmedIcon = formDraft.icon.trim()
    const trimmedImage = formDraft.image.trim()

    // এডিট মোডে খালি স্ট্রিং পাঠানো হয় যাতে ব্যাকএন্ড $unset দিয়ে অপশনাল ফিল্ড মুছে দিতে পারে
    const requestBody = isEditing
      ? {
          name: trimmedName,
          description: trimmedDescription,
          icon: trimmedIcon,
          image: trimmedImage,
          isActive: formDraft.isActive,
        }
      : {
          name: trimmedName,
          ...(trimmedDescription ? { description: trimmedDescription } : {}),
          ...(trimmedIcon ? { icon: trimmedIcon } : {}),
          ...(trimmedImage ? { image: trimmedImage } : {}),
          isActive: formDraft.isActive,
        }

    const endpoint = isEditing
      ? `${API_BASE_URL}/api/v1/categories/${editingCategory._id}`
      : `${API_BASE_URL}/api/v1/categories`

    try {
      const response = await authFetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(requestBody),
      })

      const payload = await safeParseJson<Category>(response)
      if (!response.ok || !payload?.success || !payload.data) {
        setFormError(
          payload?.message ??
            (isEditing
              ? "Failed to update category."
              : "Failed to create category.")
        )
        return
      }

      const message = isEditing
        ? `"${payload.data.name}" has been updated.`
        : `"${payload.data.name}" has been created.`
      setIsSheetOpen(false)
      setEditingCategory(null)
      setFeedback({
        type: "success",
        text: message,
      })
      toast.success(message)

      handleRefresh()
    } catch {
      setFormError(
        "Unable to connect to the server. Please verify the backend is running."
      )
    } finally {
      setIsSaving(false)
    }
  }

  // টেবিল/কার্ড থেকে সরাসরি Active/Inactive স্ট্যাটাস টগল করে (PATCH /:id)
  async function handleToggleStatus(category: Category) {
    if (togglingId !== null || isDeleting) {
      return
    }

    const nextIsActive = !category.isActive
    setTogglingId(category._id)
    setFeedback(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/categories/${category._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ isActive: nextIsActive }),
        }
      )

      const payload = await safeParseJson<Category>(response)
      if (!response.ok || !payload?.success || !payload.data) {
        throw new Error(
          payload?.message ?? "Failed to update category status."
        )
      }

      const message = `"${payload.data.name}" is now ${
        payload.data.isActive ? "Active" : "Inactive"
      }.`
      setFeedback({
        type: "success",
        text: message,
      })
      toast.success(message)
      handleRefresh()
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not update category status."
      setFeedback({ type: "error", text: message })
      toast.error(message)
    } finally {
      setTogglingId(null)
    }
  }

  // কনফার্মেশন মডাল থেকে নিরাপদ ডিলিট/ডিঅ্যাক্টিভেট কার্যকর করে (DELETE /:id)
  async function handleConfirmDelete() {
    if (!deleteTarget || isDeleting) {
      return
    }

    setIsDeleting(true)
    setFeedback(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/categories/${deleteTarget._id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      )

      const payload = await safeParseJson<DeleteCategoryResult>(response)
      if (!response.ok || !payload?.success || !payload.data) {
        throw new Error(payload?.message ?? "Failed to delete category.")
      }

      const { category, deleted } = payload.data
      const message = deleted
        ? `"${category.name}" has been permanently deleted.`
        : `"${category.name}" is linked to existing packages, so it was deactivated instead.`
      setDeleteTarget(null)
      setFeedback({
        type: "success",
        text: message,
      })
      toast.success(message)
      handleRefresh()
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Could not delete category."
      setDeleteTarget(null)
      setFeedback({ type: "error", text: message })
      toast.error(message)
    } finally {
      setIsDeleting(false)
    }
  }

  const activeCount = categories.filter((item) => item.isActive).length
  const inactiveCount = categories.length - activeCount

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      {/* হেডার, সারসংক্ষেপ ও নতুন ক্যাটাগরি বাটন */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <FolderKanban className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              Categories
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Create, edit, activate, or safely remove catering package
              categories.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-9 items-center rounded-lg border border-border/80 bg-card px-3.5 text-sm font-medium text-muted-foreground tabular-nums shadow-sm">
            Total:{" "}
            <span className="ml-1.5 font-semibold text-foreground">
              {categories.length}
            </span>
          </span>

          <Button
            type="button"
            onClick={handleOpenCreateSheet}
            className="h-9 gap-1.5 shadow-sm"
          >
            <Plus className="size-4" />
            Add Category
          </Button>
        </div>
      </header>

      {/* অ্যাকশন ফিডব্যাক ব্যানার (সাকসেস / এরর) */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          )}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "error" ? (
              <AlertCircle className="size-4 shrink-0" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
            )}
            <span>{feedback.text}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setFeedback(null)}
            className={cn(
              feedback.type === "error"
                ? "text-destructive hover:bg-destructive/15"
                : "text-emerald-800 hover:bg-emerald-100 hover:text-emerald-950"
            )}
            aria-label="Dismiss notification"
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : null}

      {/* সার্চ ও স্ট্যাটাস ফিল্টার বার */}
      <Card className="rounded-xl border-border/80 bg-card shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-1 items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search category name or description..."
                  className="h-9 bg-background pl-9"
                  aria-label="Search categories"
                />
              </div>
              <Button type="submit" variant="outline" className="h-9 shrink-0">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                items={STATUS_ITEMS}
                value={filters.status}
                onValueChange={(value) => {
                  if (value) {
                    updateFilters({ status: value as StatusFilter })
                  }
                }}
              >
                <SelectTrigger className="w-36 bg-background data-[size=default]:h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleRefresh}
                disabled={isLoading}
                className="size-9 shrink-0"
                title="Refresh categories"
                aria-label="Refresh categories"
              >
                <RefreshCw
                  className={cn("size-4", isLoading && "animate-spin")}
                />
              </Button>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  className="h-9 text-muted-foreground hover:text-foreground"
                >
                  Clear
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* মূল তালিকা কার্ড (ডেস্কটপে টেবিল ও মোবাইলে রেসপনসিভ কার্ড) */}
      <Card className="overflow-hidden rounded-xl border-border/80 bg-card py-0 shadow-sm">
        {isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4">
                <Skeleton className="size-10 shrink-0 rounded-lg" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="hidden h-4 w-24 sm:block" />
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="hidden h-8 w-40 md:block" />
              </div>
            ))}
          </div>
        ) : listError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <AlertCircle className="size-8 text-destructive" />
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">
                Unable to load categories
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {listError}
              </p>
            </div>
            <Button variant="outline" onClick={handleRefresh}>
              <RefreshCw className="size-4" />
              Try Again
            </Button>
          </div>
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <FolderKanban className="size-6" />
            </span>
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">
                {hasActiveFilters
                  ? "No categories match your filters"
                  : "No categories yet"}
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {hasActiveFilters
                  ? "Try adjusting your search query or clearing the active filters."
                  : "Add your first catering category so managers can organize their packages."}
              </p>
            </div>
            {hasActiveFilters ? (
              <Button variant="outline" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button onClick={handleOpenCreateSheet}>
                <Plus className="size-4" />
                Add First Category
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* ডেস্কটপ ডেটা টেবিল */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Icon</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Created</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {categories.map((category) => {
                    const isToggling = togglingId === category._id
                    return (
                      <tr
                        key={category._id}
                        className="transition-colors hover:bg-muted/30"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <CategoryThumbnail category={category} />
                            <div className="min-w-0 max-w-md">
                              <p className="truncate font-medium text-foreground">
                                {category.name}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {category.description || "No description"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-xs text-muted-foreground">
                          {category.icon ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-foreground">
                              <Sparkles className="size-3 text-amber-700" />
                              {category.icon}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium",
                              category.isActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-destructive/25 bg-destructive/10 text-destructive"
                            )}
                          >
                            {category.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                          {formatDate(category.createdAt)}
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenEditSheet(category)}
                              className="h-8 gap-1"
                              aria-label={`Edit ${category.name}`}
                            >
                              <Pencil className="size-3.5" />
                              Edit
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={togglingId !== null || isDeleting}
                              onClick={() => handleToggleStatus(category)}
                              className={cn(
                                "h-8 gap-1",
                                category.isActive
                                  ? "text-amber-800 hover:bg-amber-50 hover:text-amber-900"
                                  : "border-emerald-200 text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900"
                              )}
                              aria-label={
                                category.isActive
                                  ? `Deactivate ${category.name}`
                                  : `Activate ${category.name}`
                              }
                            >
                              {isToggling ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Power className="size-3.5" />
                              )}
                              {category.isActive ? "Deactivate" : "Activate"}
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              disabled={togglingId !== null || isDeleting}
                              onClick={() => {
                                setFeedback(null)
                                setDeleteTarget(category)
                              }}
                              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              title={`Delete ${category.name}`}
                              aria-label={`Delete ${category.name}`}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* মোবাইল রেসপনসিভ কার্ড লিস্ট */}
            <div className="divide-y divide-border/70 md:hidden">
              {categories.map((category) => {
                const isToggling = togglingId === category._id
                return (
                  <div key={category._id} className="space-y-3 p-4">
                    <div className="flex items-start gap-3">
                      <CategoryThumbnail category={category} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate font-medium text-foreground">
                          {category.name}
                        </p>
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {category.description || "No description"}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                              category.isActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-destructive/25 bg-destructive/10 text-destructive"
                            )}
                          >
                            {category.isActive ? "Active" : "Inactive"}
                          </span>
                          {category.icon ? (
                            <span className="inline-flex items-center gap-1 rounded border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                              {category.icon}
                            </span>
                          ) : null}
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            {formatDate(category.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditSheet(category)}
                        className="h-8 flex-1 gap-1"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={togglingId !== null || isDeleting}
                        onClick={() => handleToggleStatus(category)}
                        className={cn(
                          "h-8 flex-1 gap-1",
                          category.isActive
                            ? "text-amber-800 hover:bg-amber-50 hover:text-amber-900"
                            : "border-emerald-200 text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900"
                        )}
                      >
                        {isToggling ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Power className="size-3.5" />
                        )}
                        {category.isActive ? "Deactivate" : "Activate"}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={togglingId !== null || isDeleting}
                        onClick={() => {
                          setFeedback(null)
                          setDeleteTarget(category)
                        }}
                        className="size-8 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete ${category.name}`}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* নিচের সারসংক্ষেপ বার */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-5 py-3 text-xs text-muted-foreground tabular-nums">
              <p>
                Showing{" "}
                <span className="font-medium text-foreground">
                  {categories.length}
                </span>{" "}
                {categories.length === 1 ? "category" : "categories"}
              </p>
              <div className="flex items-center gap-3">
                <span>
                  Active:{" "}
                  <span className="font-medium text-emerald-800">
                    {activeCount}
                  </span>
                </span>
                <span>
                  Inactive:{" "}
                  <span className="font-medium text-destructive">
                    {inactiveCount}
                  </span>
                </span>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* নতুন ক্যাটাগরি তৈরি ও এডিট করার রাইট-সাইড শিট */}
      <Sheet open={isSheetOpen} onOpenChange={handleSheetOpenChange}>
        <SheetContent
          side="right"
          showCloseButton={!isSaving && !isUploadingImage}
          className="w-full gap-0 bg-card p-0 sm:max-w-lg"
        >
          <SheetHeader className="border-b border-border px-5 py-4 pr-12">
            <SheetTitle className="font-heading text-xl font-semibold text-foreground">
              {editingCategory ? "Edit Category" : "Add New Category"}
            </SheetTitle>
            <SheetDescription className="text-xs leading-relaxed text-muted-foreground">
              {editingCategory
                ? "Update category details or toggle whether it is visible to customers."
                : "Create a catering category so managers can organize their packages clearly."}
            </SheetDescription>
          </SheetHeader>

          <form
            id="admin-category-form"
            onSubmit={handleSaveCategory}
            className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
          >
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}

            {/* ক্যাটাগরির নাম */}
            <div className="space-y-1.5">
              <Label htmlFor="category-name">
                Category Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="category-name"
                value={formDraft.name}
                onChange={(event) => {
                  setFormDraft((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))
                  setFormErrors((prev) => ({ ...prev, name: undefined }))
                }}
                placeholder="e.g., Corporate Lunch"
                maxLength={100}
                className="bg-background"
                disabled={isSaving}
                aria-invalid={Boolean(formErrors.name)}
              />
              {formErrors.name ? (
                <p className="text-xs text-destructive">{formErrors.name}</p>
              ) : null}
            </div>

            {/* বিবরণ */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="category-description">Description</Label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {formDraft.description.length}/500
                </span>
              </div>
              <textarea
                id="category-description"
                rows={3}
                value={formDraft.description}
                onChange={(event) => {
                  setFormDraft((prev) => ({
                    ...prev,
                    description: event.target.value,
                  }))
                  setFormErrors((prev) => ({
                    ...prev,
                    description: undefined,
                  }))
                }}
                placeholder="Short summary of events or meals in this category..."
                maxLength={500}
                disabled={isSaving}
                className="flex min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
              />
              {formErrors.description ? (
                <p className="text-xs text-destructive">
                  {formErrors.description}
                </p>
              ) : null}
            </div>

            {/* আইকন নাম (ঐচ্ছিক) */}
            <div className="space-y-1.5">
              <Label htmlFor="category-icon">Icon Name (Optional)</Label>
              <Input
                id="category-icon"
                value={formDraft.icon}
                onChange={(event) => {
                  setFormDraft((prev) => ({
                    ...prev,
                    icon: event.target.value,
                  }))
                  setFormErrors((prev) => ({ ...prev, icon: undefined }))
                }}
                placeholder="e.g., utensils, sparkles, briefcase"
                maxLength={60}
                className="bg-background"
                disabled={isSaving}
              />
              {formErrors.icon ? (
                <p className="text-xs text-destructive">{formErrors.icon}</p>
              ) : null}
            </div>

            {/* ক্যাটাগরি ছবি (HTTPS লিংক অথবা ImgBB আপলোড) */}
            <div className="space-y-2">
              <Label htmlFor="category-image">Category Image (Optional)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="category-image"
                  type="url"
                  value={formDraft.image}
                  onChange={(event) => {
                    setFormDraft((prev) => ({
                      ...prev,
                      image: event.target.value,
                    }))
                    setFormErrors((prev) => ({ ...prev, image: undefined }))
                  }}
                  placeholder="https://..."
                  className="bg-background"
                  disabled={isSaving || isUploadingImage}
                  aria-invalid={Boolean(formErrors.image)}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleImageUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving || isUploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 gap-1.5"
                >
                  {isUploadingImage ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <ImagePlus className="size-4" />
                      Upload
                    </>
                  )}
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Paste an HTTPS image link or upload a JPG, PNG, or WebP file
                (max 2 MB).
              </p>
              {formErrors.image ? (
                <p className="text-xs text-destructive">{formErrors.image}</p>
              ) : null}

              {isValidHttpsImageUrl(formDraft.image) ? (
                <div className="flex items-center gap-3 rounded-lg border border-border/80 bg-muted/30 p-2.5">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-md border border-border bg-background">
                    <Image
                      src={formDraft.image}
                      alt="Category preview"
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-foreground">
                      Image preview ready
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {formDraft.image}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isSaving || isUploadingImage}
                    onClick={() =>
                      setFormDraft((prev) => ({ ...prev, image: "" }))
                    }
                    className="h-8 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    Remove
                  </Button>
                </div>
              ) : null}
            </div>

            {/* Active / Inactive টগল */}
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border/80 bg-muted/30 p-3.5">
              <input
                type="checkbox"
                checked={formDraft.isActive}
                onChange={(event) =>
                  setFormDraft((prev) => ({
                    ...prev,
                    isActive: event.target.checked,
                  }))
                }
                disabled={isSaving}
                className="mt-0.5 size-4 rounded border-border accent-primary"
              />
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  Active category
                </p>
                <p className="text-xs text-muted-foreground">
                  When enabled, this category appears in public filters and
                  manager package forms.
                </p>
              </div>
            </label>
          </form>

          <SheetFooter className="flex-row items-center justify-end gap-2 border-t border-border bg-muted/30 px-5 py-3.5">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving || isUploadingImage}
              onClick={() => handleSheetOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="admin-category-form"
              disabled={isSaving || isUploadingImage}
              className="gap-1.5"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : editingCategory ? (
                "Save Changes"
              ) : (
                <>
                  <Plus className="size-4" />
                  Create Category
                </>
              )}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* নিরাপদ ডিলিট / ডিঅ্যাক্টিভেট কনফার্মেশন মডাল */}
      {deleteTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-[1px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="category-delete-dialog-title"
          aria-describedby="category-delete-dialog-description"
        >
          <Card className="w-full max-w-md rounded-xl border-border bg-card shadow-xl">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <ShieldAlert className="size-5" />
                </span>
                <div className="space-y-1.5">
                  <h2
                    id="category-delete-dialog-title"
                    className="font-heading text-lg font-semibold text-foreground"
                  >
                    Delete &ldquo;{deleteTarget.name}&rdquo;?
                  </h2>
                  <p
                    id="category-delete-dialog-description"
                    className="text-sm leading-relaxed text-muted-foreground"
                  >
                    If no catering packages use this category, it will be{" "}
                    <span className="font-medium text-foreground">
                      permanently deleted
                    </span>
                    . If existing packages reference it, it will be{" "}
                    <span className="font-medium text-foreground">
                      safely deactivated
                    </span>{" "}
                    instead so historical records remain intact.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="gap-1.5"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Trash2 className="size-4" />
                      Confirm Delete
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </section>
  )
}
