"use client"

import { authFetch } from "@/lib/api-auth"
import { toast } from "sonner"
import { useEffect, useMemo, useState, type SubmitEvent } from "react"
import Image from "next/image"
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  PackageOpen,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ApiResponse, PaginationMeta } from "@/types/api.types"
import type { CategoryOption } from "@/types/category.types"
import type { CateringPackage, DeletePackageData } from "@/types/package.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
const PAGE_LIMIT = 10

type StatusFilter = "all" | "available" | "hidden" | "archived"
type FeaturedFilter = "all" | "featured" | "regular"
type SortFilter = "default" | "price_asc" | "price_desc"

interface AppliedFilters {
  search: string
  category: string
  status: StatusFilter
  featured: FeaturedFilter
  sort: SortFilter
  page: number
}

const DEFAULT_FILTERS: AppliedFilters = {
  search: "",
  category: "all",
  status: "all",
  featured: "all",
  sort: "default",
  page: 1,
}

const STATUS_ITEMS: Record<StatusFilter, string> = {
  all: "All Statuses",
  available: "Available",
  hidden: "Hidden",
  archived: "Archived",
}

const FEATURED_ITEMS: Record<FeaturedFilter, string> = {
  all: "All Types",
  featured: "Featured",
  regular: "Regular",
}

const SORT_ITEMS: Record<SortFilter, string> = {
  default: "Newest First",
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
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
 * অ্যাডমিন মডারেশনের জন্য সব ম্যানেজারের ক্যাটারিং প্যাকেজ তালিকা ব্যাকএন্ড থেকে আনে।
 * এখানে কোনো managerId ফিল্টার পাঠানো হয় না, ফলে প্ল্যাটফর্মের সব প্যাকেজ পাওয়া যায়।
 */
async function requestAdminPackages(
  filters: AppliedFilters,
  signal?: AbortSignal
): Promise<{ packages: CateringPackage[]; meta: PaginationMeta }> {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(PAGE_LIMIT),
  })

  if (filters.search.trim()) {
    params.set("search", filters.search.trim())
  }
  if (filters.category !== "all") {
    params.set("category", filters.category)
  }
  if (filters.status === "available") {
    params.set("isArchived", "false")
    params.set("isAvailable", "true")
  } else if (filters.status === "hidden") {
    params.set("isArchived", "false")
    params.set("isAvailable", "false")
  } else if (filters.status === "archived") {
    params.set("isArchived", "true")
  }
  if (filters.featured === "featured") {
    params.set("featured", "true")
  } else if (filters.featured === "regular") {
    params.set("featured", "false")
  }
  if (filters.sort !== "default") {
    params.set("sort", filters.sort)
  }

  const response = await authFetch(
    `${API_BASE_URL}/api/v1/packages/manage/all?${params.toString()}`,
    {
      cache: "no-store",
      credentials: "include",
      signal,
    }
  )

  const payload = await safeParseJson<CateringPackage[]>(response)
  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(payload?.message ?? "Failed to load packages.")
  }

  return {
    packages: payload.data,
    meta: payload.meta ?? {
      page: filters.page,
      limit: PAGE_LIMIT,
      total: payload.data.length,
      totalPages: payload.data.length > 0 ? 1 : 0,
    },
  }
}

/**
 * ফিল্টার ড্রপডাউনের জন্য অ্যাক্টিভ ক্যাটাগরি তালিকা সংগ্রহ করে।
 */
async function requestCategories(
  signal?: AbortSignal
): Promise<CategoryOption[]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/categories`, {
    signal,
  })
  const payload = await safeParseJson<CategoryOption[]>(response)

  if (!response.ok || !payload?.success || !payload.data) {
    return []
  }

  return payload.data
}

/**
 * প্যাকেজের বর্তমান অবস্থার ভিত্তিতে স্ট্যাটাস ব্যাজের টেক্সট ও স্টাইল নির্ধারণ করে।
 */
function getStatusBadge(pkg: CateringPackage): {
  label: string
  className: string
} {
  if (pkg.isArchived) {
    return {
      label: "Archived",
      className: "border-border bg-muted text-muted-foreground",
    }
  }
  if (pkg.isAvailable) {
    return {
      label: "Available",
      className: "border-emerald-200 bg-emerald-50 text-emerald-800",
    }
  }
  return {
    label: "Hidden",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  }
}

/**
 * অ্যাডমিনের All Packages মডারেশন ওয়ার্কস্পেস।
 * সব ম্যানেজারের প্যাকেজ দেখা, সার্চ/ফিল্টার/সর্ট/পেজিনেশন, Featured ও Availability টগল
 * এবং নিরাপদ Soft-Archive কনফার্মেশন পরিচালনা করে।
 */
export function AdminPackagesManager() {
  const [searchInput, setSearchInput] = useState<string>("")
  const [filters, setFilters] = useState<AppliedFilters>(DEFAULT_FILTERS)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [packages, setPackages] = useState<CateringPackage[]>([])
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  })
  const [categories, setCategories] = useState<CategoryOption[]>([])

  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [listError, setListError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  // কোন সারিতে কোন টগল চলছে তা আলাদাভাবে ট্র্যাক করার জন্য কী (`id:featured` বা `id:available`)
  const [togglingKey, setTogglingKey] = useState<string | null>(null)
  const [archiveTarget, setArchiveTarget] = useState<CateringPackage | null>(
    null
  )
  const [isArchiving, setIsArchiving] = useState<boolean>(false)

  // Base UI Select-এ আইডির বদলে পাঠযোগ্য ক্যাটাগরি নাম দেখানোর ম্যাপ
  const categoryItems = useMemo(() => {
    const items: Record<string, string> = { all: "All Categories" }
    for (const category of categories) {
      items[category._id] = category.name
    }
    return items
  }, [categories])

  // ক্যাটাগরি ফিল্টার ড্রপডাউনের জন্য একবার ক্যাটাগরি তালিকা লোড করা হয়
  useEffect(() => {
    const controller = new AbortController()
    requestCategories(controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) {
          setCategories(loaded)
        }
      })
      .catch(() => {
        // ক্যাটাগরি লোড ব্যর্থ হলেও মূল প্যাকেজ তালিকা ব্যবহার করা যাবে
      })
    return () => {
      controller.abort()
    }
  }, [])

  // ফিল্টার বা রিফ্রেশ পরিবর্তনের সাথে সাথে সব প্যাকেজের তালিকা লোড করা হয়
  useEffect(() => {
    const controller = new AbortController()

    requestAdminPackages(filters, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setPackages(result.packages)
          setMeta(result.meta)
          setListError(null)
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return
        }
        if (!controller.signal.aborted) {
          const message =
            error instanceof Error ? error.message : "Could not load packages."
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

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "all" ||
    filters.status !== "all" ||
    filters.featured !== "all" ||
    filters.sort !== "default"

  // ফিল্টার পরিবর্তনের সাথে সাথে লোডিং চালু ও তালিকা আপডেট করে
  function updateFilters(next: Partial<AppliedFilters>) {
    setIsLoading(true)
    setListError(null)
    setFilters((prev) => ({
      ...prev,
      ...next,
    }))
  }

  // সার্চ ফর্ম সাবমিট হলে নতুন সার্চ কুয়েরি প্রয়োগ করে
  function handleSearchSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    updateFilters({ search: searchInput.trim(), page: 1 })
  }

  // সব সার্চ ও ফিল্টার প্রাথমিক অবস্থায় ফিরিয়ে আনে
  function handleClearFilters() {
    setSearchInput("")
    updateFilters(DEFAULT_FILTERS)
  }

  // প্যাকেজ তালিকা ম্যানুয়ালি রিফ্রেশ করে
  function handleRefresh() {
    setIsLoading(true)
    setListError(null)
    setReloadTick((prev) => prev + 1)
  }

  // এক ক্লিকে প্যাকেজের isAvailable বা isFeatured ফ্ল্যাগ আপডেট করে (PATCH /:id)
  async function handleToggleFlag(
    pkg: CateringPackage,
    field: "isAvailable" | "isFeatured"
  ) {
    if (pkg.isArchived || togglingKey) {
      return
    }

    const actionKey = `${pkg._id}:${field}`
    setTogglingKey(actionKey)
    setFeedback(null)

    try {
      const nextValue = !pkg[field]
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/packages/${pkg._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ [field]: nextValue }),
        }
      )

      const payload = await safeParseJson<CateringPackage>(response)
      if (!response.ok || !payload?.success || !payload.data) {
        throw new Error(payload?.message ?? "Failed to update package status.")
      }

      const updated = payload.data
      setPackages((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      )

      if (field === "isFeatured") {
        const message = updated.isFeatured
          ? `"${updated.name}" is now marked as featured.`
          : `"${updated.name}" has been removed from featured packages.`
        setFeedback({ type: "success", text: message })
        toast.success(message)
      } else {
        const message = updated.isAvailable
          ? `"${updated.name}" is now visible to customers.`
          : `"${updated.name}" has been hidden from customers.`
        setFeedback({ type: "success", text: message })
        toast.success(message)
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not update package status."
      setFeedback({ type: "error", text: message })
      toast.error(message)
    } finally {
      setTogglingKey(null)
    }
  }

  // কনফার্মেশন ডায়ালগ নিশ্চিত করলে প্যাকেজ নিরাপদভাবে আর্কাইভ করে (DELETE /:id)
  async function handleConfirmArchive() {
    if (!archiveTarget || isArchiving) {
      return
    }

    setIsArchiving(true)
    setFeedback(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/packages/${archiveTarget._id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      )

      const payload = await safeParseJson<DeletePackageData>(response)
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message ?? "Failed to archive package.")
      }

      const archivedName = archiveTarget.name
      const message =
        payload.message ||
        `Package "${archivedName}" has been archived successfully.`
      setArchiveTarget(null)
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
          : "Could not archive this package."
      setFeedback({ type: "error", text: message })
      toast.error(message)
    } finally {
      setIsArchiving(false)
    }
  }

  const startIndex = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1
  const endIndex = Math.min(meta.page * meta.limit, meta.total)

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      {/* হেডার ও মোট প্যাকেজ সংখ্যার সংক্ষিপ্ত সারসংক্ষেপ */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <UtensilsCrossed className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              All Packages
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review, feature, hide, or archive catering packages across all
              managers.
            </p>
          </div>
        </div>

        <span className="inline-flex h-9 items-center rounded-lg border border-border/80 bg-card px-3.5 text-sm font-medium text-muted-foreground tabular-nums shadow-sm">
          Total:{" "}
          <span className="ml-1.5 font-semibold text-foreground">
            {meta.total}
          </span>
        </span>
      </header>

      {/* অ্যাকশন ফিডব্যাক ব্যানার (সাকসেস / এরর) */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-primary/25 bg-accent text-foreground"
          )}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "error" ? (
              <AlertCircle className="size-4 shrink-0" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0 text-primary" />
            )}
            <p>{feedback.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="rounded-md p-1 opacity-70 transition-opacity hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}

      {/* সার্চ, ক্যাটাগরি, স্ট্যাটাস, ফিচার্ড ও সর্টিং ফিল্টার বার */}
      <Card className="rounded-xl border-border/80 bg-card shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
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
                  placeholder="Search package name or description..."
                  className="h-9 bg-background pl-9"
                  aria-label="Search packages"
                />
              </div>
              <Button type="submit" variant="outline" className="h-9 shrink-0">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                items={categoryItems}
                value={filters.category}
                onValueChange={(value) => {
                  if (value) {
                    updateFilters({ category: value, page: 1 })
                  }
                }}
              >
                <SelectTrigger className="w-41.25 bg-background data-[size=default]:h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category._id} value={category._id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                items={STATUS_ITEMS}
                value={filters.status}
                onValueChange={(value) => {
                  if (value) {
                    updateFilters({
                      status: value as StatusFilter,
                      page: 1,
                    })
                  }
                }}
              >
                <SelectTrigger className="w-33.75 bg-background data-[size=default]:h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="hidden">Hidden</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>

              <Select
                items={FEATURED_ITEMS}
                value={filters.featured}
                onValueChange={(value) => {
                  if (value) {
                    updateFilters({
                      featured: value as FeaturedFilter,
                      page: 1,
                    })
                  }
                }}
              >
                <SelectTrigger className="w-31.25 bg-background data-[size=default]:h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="featured">Featured</SelectItem>
                  <SelectItem value="regular">Regular</SelectItem>
                </SelectContent>
              </Select>

              <Select
                items={SORT_ITEMS}
                value={filters.sort}
                onValueChange={(value) => {
                  if (value) {
                    updateFilters({
                      sort: value as SortFilter,
                      page: 1,
                    })
                  }
                }}
              >
                <SelectTrigger className="w-38.75 bg-background data-[size=default]:h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Newest First</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleRefresh}
                disabled={isLoading}
                className="size-9 shrink-0"
                title="Refresh packages"
                aria-label="Refresh packages"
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
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4">
                <Skeleton className="h-11 w-14 shrink-0 rounded-md" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="hidden h-4 w-24 sm:block" />
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-8 w-28" />
              </div>
            ))}
          </div>
        ) : listError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <AlertCircle className="size-8 text-destructive" />
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">
                Unable to load packages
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
        ) : packages.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <PackageOpen className="size-6" />
            </span>
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">
                {hasActiveFilters
                  ? "No packages match your filters"
                  : "No packages found"}
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {hasActiveFilters
                  ? "Try adjusting your search query or clearing the active filters."
                  : "Packages created by managers will appear here for review."}
              </p>
            </div>
            {hasActiveFilters ? (
              <Button variant="outline" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            {/* ডেস্কটপ ডেটা টেবিল */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Package</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Price / Guest</th>
                    <th className="px-4 py-3.5">Menu</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {packages.map((pkg) => {
                    const statusBadge = getStatusBadge(pkg)
                    const menuCount = pkg.menuItems.length
                    const isFeaturing = togglingKey === `${pkg._id}:isFeatured`
                    const isTogglingAvailability =
                      togglingKey === `${pkg._id}:isAvailable`

                    return (
                      <tr
                        key={pkg._id}
                        className="transition-colors hover:bg-muted/30"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-md border border-border/70 bg-muted">
                              <Image
                                src={pkg.image}
                                alt={pkg.name}
                                fill
                                sizes="56px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {pkg.name}
                              </p>
                              {pkg.isFeatured ? (
                                <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-medium text-gold">
                                  <Sparkles className="size-3" />
                                  Featured
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="inline-flex rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-primary">
                            {pkg.categoryId.name}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-gold tabular-nums">
                            ৳{pkg.pricePerPerson.toLocaleString("en-US")}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            <Users className="size-3" />
                            Min {pkg.minGuestCount}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-muted-foreground tabular-nums">
                          {menuCount} {menuCount === 1 ? "dish" : "dishes"}
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium",
                              statusBadge.className
                            )}
                          >
                            {statusBadge.label}
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="icon"
                              disabled={pkg.isArchived || isFeaturing}
                              onClick={() =>
                                handleToggleFlag(pkg, "isFeatured")
                              }
                              className={cn(
                                "size-8",
                                pkg.isFeatured &&
                                  !pkg.isArchived &&
                                  "border-gold/40 bg-gold/10 text-gold hover:bg-gold/20 hover:text-gold"
                              )}
                              title={
                                pkg.isArchived
                                  ? "Archived package"
                                  : pkg.isFeatured
                                    ? "Remove from featured"
                                    : "Mark as featured"
                              }
                              aria-label={
                                pkg.isFeatured
                                  ? `Unfeature ${pkg.name}`
                                  : `Feature ${pkg.name}`
                              }
                            >
                              {isFeaturing ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="size-3.5" />
                              )}
                            </Button>

                            <Button
                              variant="outline"
                              size="icon"
                              disabled={
                                pkg.isArchived || isTogglingAvailability
                              }
                              onClick={() =>
                                handleToggleFlag(pkg, "isAvailable")
                              }
                              className="size-8"
                              title={
                                pkg.isArchived
                                  ? "Archived package"
                                  : pkg.isAvailable
                                    ? "Hide from customers"
                                    : "Show to customers"
                              }
                              aria-label={
                                pkg.isAvailable
                                  ? `Hide ${pkg.name}`
                                  : `Show ${pkg.name}`
                              }
                            >
                              {isTogglingAvailability ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : pkg.isAvailable ? (
                                <EyeOff className="size-3.5" />
                              ) : (
                                <Eye className="size-3.5" />
                              )}
                            </Button>

                            <Button
                              variant="outline"
                              size="icon"
                              disabled={pkg.isArchived}
                              onClick={() => setArchiveTarget(pkg)}
                              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              title={
                                pkg.isArchived
                                  ? "Already archived"
                                  : "Archive package"
                              }
                              aria-label={`Archive ${pkg.name}`}
                            >
                              <Archive className="size-3.5" />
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
              {packages.map((pkg) => {
                const statusBadge = getStatusBadge(pkg)
                const menuCount = pkg.menuItems.length
                const isFeaturing = togglingKey === `${pkg._id}:isFeatured`
                const isTogglingAvailability =
                  togglingKey === `${pkg._id}:isAvailable`

                return (
                  <div key={pkg._id} className="space-y-3 p-4">
                    <div className="flex items-start gap-3">
                      <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-muted">
                        <Image
                          src={pkg.image}
                          alt={pkg.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate font-medium text-foreground">
                          {pkg.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {pkg.categoryId.name} • {menuCount}{" "}
                          {menuCount === 1 ? "dish" : "dishes"}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="text-sm font-semibold text-gold tabular-nums">
                            ৳{pkg.pricePerPerson.toLocaleString("en-US")}
                          </span>
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                              statusBadge.className
                            )}
                          >
                            {statusBadge.label}
                          </span>
                          {pkg.isFeatured ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-medium text-gold">
                              <Sparkles className="size-3" />
                              Featured
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pkg.isArchived || isFeaturing}
                        onClick={() => handleToggleFlag(pkg, "isFeatured")}
                        className={cn(
                          "flex-1",
                          pkg.isFeatured &&
                            !pkg.isArchived &&
                            "border-gold/40 bg-gold/10 text-gold hover:bg-gold/20 hover:text-gold"
                        )}
                      >
                        {isFeaturing ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="size-3.5" />
                        )}
                        {pkg.isFeatured ? "Unfeature" : "Feature"}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pkg.isArchived || isTogglingAvailability}
                        onClick={() => handleToggleFlag(pkg, "isAvailable")}
                        className="flex-1"
                      >
                        {isTogglingAvailability ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : pkg.isAvailable ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                        {pkg.isAvailable ? "Hide" : "Show"}
                      </Button>

                      <Button
                        variant="outline"
                        size="icon"
                        disabled={pkg.isArchived}
                        onClick={() => setArchiveTarget(pkg)}
                        className="size-8 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Archive ${pkg.name}`}
                      >
                        <Archive className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* নিচের পেজিনেশন বার */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-3.5 text-sm">
              <p className="text-muted-foreground tabular-nums">
                Showing{" "}
                <span className="font-medium text-foreground">
                  {startIndex}–{endIndex}
                </span>{" "}
                of{" "}
                <span className="font-medium text-foreground">
                  {meta.total}
                </span>{" "}
                {meta.total === 1 ? "package" : "packages"}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={meta.page <= 1}
                  onClick={() => updateFilters({ page: meta.page - 1 })}
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Button>
                <span className="px-2 text-xs text-muted-foreground tabular-nums">
                  Page {meta.page} of {Math.max(meta.totalPages, 1)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={
                    meta.totalPages === 0 || meta.page >= meta.totalPages
                  }
                  onClick={() => updateFilters({ page: meta.page + 1 })}
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* আর্কাইভ কনফার্মেশন মডাল (নতুন কোনো প্যাকেজ ইনস্টল ছাড়াই অ্যাক্সেসিবল ডায়ালগ) */}
      {archiveTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-[1px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="admin-archive-dialog-title"
          aria-describedby="admin-archive-dialog-description"
        >
          <Card className="w-full max-w-md rounded-xl border-border bg-card shadow-xl">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <Archive className="size-5" />
                </span>
                <div className="space-y-1.5">
                  <h2
                    id="admin-archive-dialog-title"
                    className="font-heading text-lg font-semibold text-foreground"
                  >
                    Archive Package?
                  </h2>
                  <p
                    id="admin-archive-dialog-description"
                    className="text-sm leading-relaxed text-muted-foreground"
                  >
                    <span className="font-medium text-foreground">
                      &ldquo;{archiveTarget.name}&rdquo;
                    </span>{" "}
                    will be marked as archived and hidden from customers while
                    preserving historical booking records.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  disabled={isArchiving}
                  onClick={() => setArchiveTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  disabled={isArchiving}
                  onClick={handleConfirmArchive}
                >
                  {isArchiving ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Archiving...
                    </>
                  ) : (
                    <>
                      <Archive className="size-4" />
                      Archive Package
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
