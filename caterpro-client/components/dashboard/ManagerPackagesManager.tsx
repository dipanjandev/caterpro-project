"use client"

import { useEffect, useMemo, useState, type SubmitEvent } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  PackageOpen,
  PackagePlus,
  Pencil,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react"

import { AddPackageForm } from "@/components/dashboard/AddPackageForm"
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
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ApiResponse, PaginationMeta } from "@/types/api.types"
import type { CategoryOption } from "@/types/category.types"
import type {
  CateringPackage,
  DeletePackageData,
} from "@/types/package.types"
import type { UserProfile } from "@/types/user.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
const PAGE_LIMIT = 10

type ViewMode = "list" | "create" | "edit"
type StatusFilter = "all" | "available" | "hidden" | "archived"
type SortFilter = "default" | "price_asc" | "price_desc"

interface AppliedFilters {
  search: string
  category: string
  status: StatusFilter
  sort: SortFilter
  page: number
}

const DEFAULT_FILTERS: AppliedFilters = {
  search: "",
  category: "all",
  status: "all",
  sort: "default",
  page: 1,
}

const STATUS_ITEMS: Record<StatusFilter, string> = {
  all: "All Statuses",
  available: "Available",
  hidden: "Hidden",
  archived: "Archived",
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
 * ম্যানেজারের নিজস্ব প্যাকেজ তালিকা ব্যাকএন্ড থেকে আনে (pure async ফাংশন)।
 * ফিল্টার ও পেজিনেশন মানগুলো সরাসরি কুয়েরি প্যারামিটার হিসেবে পাঠানো হয়।
 */
async function requestManagerPackages(
  managerId: string,
  filters: AppliedFilters,
  signal?: AbortSignal
): Promise<{ packages: CateringPackage[]; meta: PaginationMeta }> {
  const params = new URLSearchParams({
    managerId,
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
  if (filters.sort !== "default") {
    params.set("sort", filters.sort)
  }

  const response = await fetch(
    `${API_BASE_URL}/api/v1/packages/manage/my?${params.toString()}`,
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
 * ম্যানেজারের সর্বশেষ প্রোফাইল ও অ্যাক্টিভ স্ট্যাটাস ব্যাকএন্ড থেকে আনে,
 * যাতে অ্যাডমিন স্ট্যাটাস পরিবর্তন করলে সাথে সাথেই সঠিক UI ও সতর্কবার্তা দেখানো যায়।
 */
async function requestManagerProfile(
  managerId: string,
  signal?: AbortSignal
): Promise<UserProfile | null> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/users/me?userId=${encodeURIComponent(managerId)}`,
    {
      cache: "no-store",
      credentials: "include",
      signal,
    }
  )
  const payload = await safeParseJson<UserProfile>(response)

  if (!response.ok || !payload?.success || !payload.data) {
    return null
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
 * ম্যানেজারের ক্যাটারিং প্যাকেজ ম্যানেজমেন্ট ওয়ার্কস্পেস।
 * একই পেজে লিস্ট (ডেস্কটপ টেবিল + মোবাইল কার্ড), সার্চ/ফিল্টার/পেজিনেশন,
 * নতুন প্যাকেজ তৈরি, এডিট, অ্যাভেইলেবিলিটি টগল এবং আর্কাইভ কনফার্মেশন পরিচালনা করে।
 */
export function ManagerPackagesManager() {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const managerId = session?.user?.id ?? null

  const [viewMode, setViewMode] = useState<ViewMode>("list")
  const [editingPackage, setEditingPackage] = useState<CateringPackage | null>(
    null
  )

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
  const [managerProfile, setManagerProfile] = useState<UserProfile | null>(null)
  const isManagerInactive =
    managerProfile !== null && !managerProfile.isActive

  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [listError, setListError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  const [togglingId, setTogglingId] = useState<string | null>(null)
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

  // managerId, ফিল্টার বা রিফ্রেশ পরিবর্তনের সাথে সাথে প্যাকেজ তালিকা লোড করা হয়
  useEffect(() => {
    if (isSessionPending) {
      return
    }

    if (!managerId) {
      const frameId = requestAnimationFrame(() => {
        setPackages([])
        setIsLoading(false)
      })
      return () => cancelAnimationFrame(frameId)
    }

    const controller = new AbortController()

    requestManagerPackages(managerId, filters, controller.signal)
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
            error instanceof Error
              ? error.message
              : "Could not load your packages."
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
  }, [isSessionPending, managerId, filters, reloadTick])

  // ম্যানেজার প্রোফাইলের লাইভ isActive স্ট্যাটাস যাচাই করে (রিফ্রেশ ক্লিক করলেও পুনরায় চেক হয়)
  useEffect(() => {
    if (isSessionPending) {
      return
    }

    if (!managerId) {
      const frameId = requestAnimationFrame(() => {
        setManagerProfile(null)
      })
      return () => cancelAnimationFrame(frameId)
    }

    const controller = new AbortController()
    requestManagerProfile(managerId, controller.signal)
      .then((profile) => {
        if (!controller.signal.aborted) {
          setManagerProfile(profile)
        }
      })
      .catch(() => {
        // প্রোফাইল স্ট্যাটাস লোড ব্যর্থ হলে প্যাকেজ তালিকা ব্যবহারে বাধা দেওয়া হয় না
      })

    return () => {
      controller.abort()
    }
  }, [isSessionPending, managerId, reloadTick])

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "all" ||
    filters.status !== "all" ||
    filters.sort !== "default"

  // ফিল্টার পরিবর্তন করার সাথে সাথে লোডিং চালু ও পেজ ১-এ রিসেট করে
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

  // এক ক্লিকে প্যাকেজ পাবলিক পেজে Available/Hidden টগল করে (PATCH /:id)
  async function handleToggleAvailability(pkg: CateringPackage) {
    if (isManagerInactive || pkg.isArchived || togglingId) {
      return
    }

    setTogglingId(pkg._id)
    setFeedback(null)

    try {
      const nextAvailability = !pkg.isAvailable
      const response = await fetch(
        `${API_BASE_URL}/api/v1/packages/${pkg._id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ isAvailable: nextAvailability }),
        }
      )

      const payload = await safeParseJson<CateringPackage>(response)
      if (!response.ok || !payload?.success || !payload.data) {
        throw new Error(
          payload?.message ?? "Failed to update package visibility."
        )
      }

      const updated = payload.data
      setPackages((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      )
      setFeedback({
        type: "success",
        text: updated.isAvailable
          ? `"${updated.name}" is now visible to customers.`
          : `"${updated.name}" has been hidden from customers.`,
      })
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not update package status."
      setFeedback({ type: "error", text: message })
    } finally {
      setTogglingId(null)
    }
  }

  // কনফার্মেশন ডায়ালগ নিশ্চিত করলে প্যাকেজ নিরাপদভাবে আর্কাইভ করে (DELETE /:id)
  async function handleConfirmArchive() {
    if (isManagerInactive || !archiveTarget || isArchiving) {
      return
    }

    setIsArchiving(true)
    setFeedback(null)

    try {
      const response = await fetch(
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
      setArchiveTarget(null)
      setFeedback({
        type: "success",
        text:
          payload.message ||
          `Package "${archivedName}" has been archived successfully.`,
      })
      handleRefresh()
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not archive this package."
      setFeedback({ type: "error", text: message })
    } finally {
      setIsArchiving(false)
    }
  }

  // লিস্ট ভিউতে ফিরে যাওয়ার হ্যান্ডলার
  function handleBackToList() {
    setViewMode("list")
    setEditingPackage(null)
  }

  // নতুন প্যাকেজ তৈরি হলে লিস্টে ফিরে এসে রিফ্রেশ করে
  function handlePackageCreated(packageName: string) {
    setFeedback({
      type: "success",
      text: `Package "${packageName}" has been created successfully.`,
    })
    setViewMode("list")
    setIsLoading(true)
    setFilters((prev) => ({ ...prev, page: 1 }))
    setReloadTick((prev) => prev + 1)
  }

  // প্যাকেজ আপডেট হলে লিস্টে ফিরে এসে নতুন ডেটা দেখায়
  function handlePackageUpdated(updatedPackage: CateringPackage) {
    setPackages((prev) =>
      prev.map((item) =>
        item._id === updatedPackage._id ? updatedPackage : item
      )
    )
    setFeedback({
      type: "success",
      text: `Package "${updatedPackage.name}" has been updated successfully.`,
    })
    setViewMode("list")
    setEditingPackage(null)
    handleRefresh()
  }

  // ম্যানেজার ইনঅ্যাক্টিভ হলে ক্রিয়েট/এডিট ফর্ম বন্ধ করে সরাসরি লিস্ট ও সতর্কবার্তা দেখানো হয়
  const effectiveViewMode: ViewMode = isManagerInactive ? "list" : viewMode

  // ক্রিয়েট বা এডিট মোডে থাকলে শেয়ার্ড AddPackageForm দেখানো হয়
  if (effectiveViewMode === "create") {
    return (
      <section className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
              <PackagePlus className="size-5" strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                Add New Package
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Create a fixed-price catering package with embedded menu items.
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleBackToList}>
            <ArrowLeft className="size-4" />
            Back to Packages
          </Button>
        </header>

        <AddPackageForm
          onCreated={handlePackageCreated}
          onCancel={handleBackToList}
        />
      </section>
    )
  }

  if (effectiveViewMode === "edit" && editingPackage) {
    return (
      <section className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
              <Pencil className="size-5" strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                Edit Package
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Update pricing, availability, cover image, or embedded menu
                items for <span className="font-medium text-foreground">{editingPackage.name}</span>.
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleBackToList}>
            <ArrowLeft className="size-4" />
            Back to Packages
          </Button>
        </header>

        <AddPackageForm
          key={editingPackage._id}
          initialPackage={editingPackage}
          onSaved={handlePackageUpdated}
          onCancel={handleBackToList}
        />
      </section>
    )
  }

  const startIndex = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1
  const endIndex = Math.min(meta.page * meta.limit, meta.total)

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      {/* হেডার ও নতুন প্যাকেজ তৈরির মূল বাটন */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <UtensilsCrossed className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              My Packages
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your fixed-price catering packages, embedded menus, and
              booking availability.
            </p>
          </div>
        </div>

        <Button
          onClick={() => {
            setFeedback(null)
            setViewMode("create")
          }}
          disabled={!managerId || isManagerInactive}
          title={
            isManagerInactive
              ? "Your manager account is inactive. Contact admin to reactivate."
              : undefined
          }
          className="h-9 shadow-sm"
        >
          <PackagePlus className="size-4" />
          Add Package
        </Button>
      </header>

      {/* ম্যানেজার অ্যাকাউন্ট ইনঅ্যাক্টিভ থাকলে পরিষ্কার সতর্কবার্তা */}
      {isManagerInactive ? (
        <Card
          role="alert"
          className="rounded-xl border-amber-300 bg-amber-50/90 shadow-sm"
        >
          <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                <ShieldAlert className="size-5" />
              </span>
              <div className="space-y-1 text-sm">
                <h2 className="font-semibold text-amber-950">
                  Manager Account Inactive
                </h2>
                <p className="leading-relaxed text-amber-900/90">
                  Your manager account is currently inactive. Your packages are
                  hidden from customers, and you cannot create, edit, hide/show,
                  or archive packages right now. Please contact an administrator
                  to reactivate your account. You can still browse and book
                  other catering packages as a customer.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isLoading}
              className="shrink-0 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
            >
              <RefreshCw
                className={cn("size-3.5", isLoading && "animate-spin")}
              />
              Refresh Status
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* সেশন না থাকলে লগইন করার স্পষ্ট বার্তা */}
      {!isSessionPending && !managerId ? (
        <Card className="rounded-xl border-destructive/30 bg-destructive/5 shadow-sm">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div className="flex items-start gap-2.5 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>
                Please sign in to view and manage your catering packages.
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
          </CardContent>
        </Card>
      ) : null}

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

      {/* সার্চ, ক্যাটাগরি, স্ট্যাটাস ও সর্টিং ফিল্টার বার */}
      <Card className="rounded-xl border-border/80 bg-card shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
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
                <SelectTrigger className="w-[165px] bg-background data-[size=default]:h-9">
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
                <SelectTrigger className="w-[140px] bg-background data-[size=default]:h-9">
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
                <SelectTrigger className="w-[155px] bg-background data-[size=default]:h-9">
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
                disabled={isLoading || !managerId}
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
                <Skeleton className="h-8 w-24" />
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
                  : "No packages yet"}
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {hasActiveFilters
                  ? "Try adjusting your search query or clearing the active filters."
                  : "Create your first fixed-price catering package to start receiving bookings."}
              </p>
            </div>
            {hasActiveFilters ? (
              <Button variant="outline" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button
                onClick={() => setViewMode("create")}
                disabled={!managerId || isManagerInactive}
              >
                <PackagePlus className="size-4" />
                Add First Package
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
                    const isRowToggling = togglingId === pkg._id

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
                              disabled={isManagerInactive || pkg.isArchived}
                              onClick={() => {
                                setFeedback(null)
                                setEditingPackage(pkg)
                                setViewMode("edit")
                              }}
                              className="size-8"
                              title={
                                isManagerInactive
                                  ? "Manager account is inactive"
                                  : pkg.isArchived
                                    ? "Archived packages cannot be edited"
                                    : "Edit package"
                              }
                              aria-label={`Edit ${pkg.name}`}
                            >
                              <Pencil className="size-3.5" />
                            </Button>

                            <Button
                              variant="outline"
                              size="icon"
                              disabled={
                                isManagerInactive ||
                                pkg.isArchived ||
                                isRowToggling
                              }
                              onClick={() => handleToggleAvailability(pkg)}
                              className="size-8"
                              title={
                                isManagerInactive
                                  ? "Manager account is inactive"
                                  : pkg.isArchived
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
                              {isRowToggling ? (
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
                              disabled={isManagerInactive || pkg.isArchived}
                              onClick={() => setArchiveTarget(pkg)}
                              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              title={
                                isManagerInactive
                                  ? "Manager account is inactive"
                                  : pkg.isArchived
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
                const isRowToggling = togglingId === pkg._id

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
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isManagerInactive || pkg.isArchived}
                        onClick={() => {
                          setFeedback(null)
                          setEditingPackage(pkg)
                          setViewMode("edit")
                        }}
                        className="flex-1"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={
                          isManagerInactive || pkg.isArchived || isRowToggling
                        }
                        onClick={() => handleToggleAvailability(pkg)}
                        className="flex-1"
                      >
                        {isRowToggling ? (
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
                        disabled={isManagerInactive || pkg.isArchived}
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
                <span className="font-medium text-foreground">{meta.total}</span>{" "}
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
                  disabled={meta.totalPages === 0 || meta.page >= meta.totalPages}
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
          aria-labelledby="archive-dialog-title"
          aria-describedby="archive-dialog-description"
        >
          <Card className="w-full max-w-md rounded-xl border-border bg-card shadow-xl">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <Archive className="size-5" />
                </span>
                <div className="space-y-1.5">
                  <h2
                    id="archive-dialog-title"
                    className="font-heading text-lg font-semibold text-foreground"
                  >
                    Archive Package?
                  </h2>
                  <p
                    id="archive-dialog-description"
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
