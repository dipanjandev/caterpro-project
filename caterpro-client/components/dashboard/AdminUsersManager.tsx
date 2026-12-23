"use client"

import { authFetch } from "@/lib/api-auth"
import { toast } from "sonner"
import { useEffect, useState, type SubmitEvent } from "react"
import Image from "next/image"
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  UserCog,
  Users,
  UserX,
  X,
} from "lucide-react"

import { AddManagerSheet } from "@/components/dashboard/AddManagerSheet"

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
import type { UserProfile } from "@/types/user.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
const PAGE_LIMIT = 10

type ManagedUserRole = "manager" | "customer"
type StatusFilter = "all" | "active" | "inactive"

interface AdminUsersManagerProps {
  role: ManagedUserRole
  title: string
  description: string
}

interface AppliedFilters {
  search: string
  status: StatusFilter
  page: number
}

const DEFAULT_FILTERS: AppliedFilters = {
  search: "",
  status: "all",
  page: 1,
}

const STATUS_ITEMS: Record<StatusFilter, string> = {
  all: "All Statuses",
  active: "Active",
  inactive: "Inactive",
}

const ROLE_ITEMS: Record<ManagedUserRole, string> = {
  customer: "Customer",
  manager: "Manager",
}

interface RoleChangeTarget {
  user: UserProfile
  nextRole: ManagedUserRole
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
 * GET /api/v1/users থেকে নির্দিষ্ট রোলের ইউজার তালিকা (সার্চ, স্ট্যাটাস ফিল্টার ও পেজিনেশনসহ) আনে।
 */
async function requestAdminUsers(
  role: ManagedUserRole,
  filters: AppliedFilters,
  signal?: AbortSignal
): Promise<{ users: UserProfile[]; meta: PaginationMeta }> {
  const params = new URLSearchParams({
    role,
    page: String(filters.page),
    limit: String(PAGE_LIMIT),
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
    `${API_BASE_URL}/api/v1/users?${params.toString()}`,
    {
      cache: "no-store",
      credentials: "include",
      signal,
    }
  )

  const payload = await safeParseJson<UserProfile[]>(response)
  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(payload?.message ?? "Failed to load users.")
  }

  return {
    users: payload.data,
    meta: payload.meta ?? {
      page: filters.page,
      limit: PAGE_LIMIT,
      total: payload.data.length,
      totalPages: payload.data.length > 0 ? 1 : 0,
    },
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
 * HTTPS ইমেজ URL কি না যাচাই করে, যাতে অবৈধ লিংকে Next Image ক্র্যাশ না করে।
 */
function isValidHttpsImageUrl(url?: string): url is string {
  if (!url) {
    return false
  }
  return url.trim().startsWith("https://")
}

/**
 * ISO তারিখ স্ট্রিংকে সংক্ষিপ্ত পাঠযোগ্য ফরম্যাটে (যেমন: Dec 21, 2026) রূপান্তর করে।
 */
function formatJoinedDate(dateValue?: string): string {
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
 * ইউজারের ছবি থাকলে Next Image এবং না থাকলে নামের ইনিশিয়ালসহ অ্যাভাটার রেন্ডার করে।
 */
function UserAvatar({ user }: { user: UserProfile }) {
  if (isValidHttpsImageUrl(user.image)) {
    return (
      <div className="relative size-10 shrink-0 overflow-hidden rounded-full border border-border/70 bg-muted">
        <Image
          src={user.image}
          alt={user.name}
          fill
          sizes="40px"
          className="object-cover"
        />
      </div>
    )
  }

  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-primary/15 bg-accent text-xs font-semibold text-primary">
      {getInitials(user.name)}
    </div>
  )
}

/**
 * অ্যাডমিন ড্যাশবোর্ডে Managers ও Customers তালিকা দেখানোর পুনঃব্যবহারযোগ্য কম্পোনেন্ট।
 * GET /api/v1/users ব্যবহার করে সার্চ, অ্যাক্টিভ/ইনঅ্যাক্টিভ ফিল্টার, রিফ্রেশ ও পেজিনেশন পরিচালনা করে।
 */
export function AdminUsersManager({
  role,
  title,
  description,
}: AdminUsersManagerProps) {
  const [searchInput, setSearchInput] = useState<string>("")
  const [filters, setFilters] = useState<AppliedFilters>(DEFAULT_FILTERS)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [users, setUsers] = useState<UserProfile[]>([])
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  })

  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [listError, setListError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)
  const [statusTarget, setStatusTarget] = useState<UserProfile | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false)
  const [roleTarget, setRoleTarget] = useState<RoleChangeTarget | null>(null)
  const [isUpdatingRole, setIsUpdatingRole] = useState<boolean>(false)

  const isManagerView = role === "manager"
  const entityLabel = isManagerView ? "manager" : "customer"
  const entityPluralLabel = isManagerView ? "managers" : "customers"

  // ফিল্টার, রোল বা রিফ্রেশ পরিবর্তনের সাথে সাথে ব্যাকএন্ড থেকে ইউজার তালিকা লোড করা হয়
  useEffect(() => {
    const controller = new AbortController()

    requestAdminUsers(role, filters, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setUsers(result.users)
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
              : `Could not load ${entityPluralLabel}.`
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
  }, [role, filters, reloadTick, entityPluralLabel])

  const hasActiveFilters = filters.search !== "" || filters.status !== "all"

  // ফিল্টার পরিবর্তনের সাথে সাথে লোডিং চালু করে নতুন ডেটা আনার প্রস্তুতি নেয়
  function updateFilters(next: Partial<AppliedFilters>) {
    setIsLoading(true)
    setListError(null)
    setFilters((prev) => ({
      ...prev,
      ...next,
    }))
  }

  // সার্চ ফর্ম সাবমিট হলে নতুন সার্চ কুয়েরি প্রথম পেজ থেকে প্রয়োগ করে
  function handleSearchSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    updateFilters({ search: searchInput.trim(), page: 1 })
  }

  // সব সার্চ ও স্ট্যাটাস ফিল্টার প্রাথমিক অবস্থায় ফিরিয়ে আনে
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

  // নতুন ম্যানেজার তৈরি হলে সাফল্যের বার্তা দেখায় এবং প্রথম পেজ থেকে তালিকা রিফ্রেশ করে
  function handleManagerCreated(manager: UserProfile, message: string) {
    const text = `${message} (${manager.name} — ${manager.email})`
    setFeedback({
      type: "success",
      text,
    })
    toast.success(text)
    setSearchInput("")
    setIsLoading(true)
    setListError(null)
    setFilters(DEFAULT_FILTERS)
    setReloadTick((prev) => prev + 1)
  }

  // কনফার্মেশন মডাল নিশ্চিত হলে ইউজারের অ্যাক্টিভ/ইনঅ্যাক্টিভ স্ট্যাটাস আপডেট করে (PATCH /:id/status)
  async function handleConfirmStatusChange() {
    if (!statusTarget || isUpdatingStatus) {
      return
    }

    const nextIsActive = !statusTarget.isActive
    setIsUpdatingStatus(true)
    setFeedback(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/users/${statusTarget._id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ isActive: nextIsActive }),
        }
      )

      const payload = await safeParseJson<UserProfile>(response)
      if (!response.ok || !payload?.success || !payload.data) {
        throw new Error(
          payload?.message ?? "Failed to update account status."
        )
      }

      const updatedUser = payload.data
      const actionText = updatedUser.isActive ? "activated" : "deactivated"
      const message = `${updatedUser.name} has been ${actionText}.${
        isManagerView && !updatedUser.isActive
          ? " Their packages are now hidden from customers."
          : ""
      }`
      setStatusTarget(null)
      setFeedback({
        type: "success",
        text: message,
      })
      toast.success(message)

      // স্ট্যাটাস ফিল্টার চালু থাকলে ও পেজের শেষ আইটেম সরে গেলে আগের পেজে ফিরে যায়
      const shouldStepBack =
        filters.status !== "all" && users.length === 1 && filters.page > 1

      setIsLoading(true)
      setListError(null)
      if (shouldStepBack) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
      } else {
        setReloadTick((prev) => prev + 1)
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not update account status."
      setStatusTarget(null)
      setFeedback({ type: "error", text: message })
      toast.error(message)
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  /**
   * কনফার্মেশন মডাল নিশ্চিত হলে ইউজারের রোল (Customer ↔ Manager) আপডেট করে (PATCH /:id/role)।
   */
  async function handleConfirmRoleChange() {
    if (!roleTarget || isUpdatingRole) {
      return
    }

    const { user, nextRole } = roleTarget
    setIsUpdatingRole(true)
    setFeedback(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/users/${user._id}/role`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ role: nextRole }),
        }
      )

      const payload = await safeParseJson<UserProfile>(response)
      if (!response.ok || !payload?.success || !payload.data) {
        throw new Error(payload?.message ?? "Failed to update user role.")
      }

      const updatedUser = payload.data
      const message =
        nextRole === "customer"
          ? `${updatedUser.name} has been moved to Customer. Their packages are now hidden from customers.`
          : `${updatedUser.name} has been promoted to Manager.`
      setRoleTarget(null)
      setFeedback({
        type: "success",
        text: message,
      })
      toast.success(message)

      // পেজের শেষ আইটেমটি অন্য রোলে সরে গেলে আগের পেজে ফিরে যায়
      const shouldStepBack = users.length === 1 && filters.page > 1

      setIsLoading(true)
      setListError(null)
      if (shouldStepBack) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
      } else {
        setReloadTick((prev) => prev + 1)
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Could not update user role."
      setRoleTarget(null)
      setFeedback({ type: "error", text: message })
      toast.error(message)
    } finally {
      setIsUpdatingRole(false)
    }
  }

  const startIndex = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1
  const endIndex = Math.min(meta.page * meta.limit, meta.total)

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      {/* হেডার ও মোট ইউজার সংখ্যার সংক্ষিপ্ত সারসংক্ষেপ */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            {isManagerView ? (
              <UserCheck className="size-5" strokeWidth={1.75} />
            ) : (
              <Users className="size-5" strokeWidth={1.75} />
            )}
          </span>
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-9 items-center rounded-lg border border-border/80 bg-card px-3.5 text-sm font-medium text-muted-foreground tabular-nums shadow-sm">
            Total:{" "}
            <span className="ml-1.5 font-semibold text-foreground">
              {meta.total}
            </span>
          </span>

          {isManagerView ? (
            <AddManagerSheet onCreated={handleManagerCreated} />
          ) : null}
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
                  placeholder={
                    isManagerView
                      ? "Search name, email, phone, or business..."
                      : "Search name, email, or phone..."
                  }
                  className="h-9 bg-background pl-9"
                  aria-label={`Search ${entityPluralLabel}`}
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
                    updateFilters({
                      status: value as StatusFilter,
                      page: 1,
                    })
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
                title={`Refresh ${entityPluralLabel}`}
                aria-label={`Refresh ${entityPluralLabel}`}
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
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="hidden h-4 w-32 sm:block" />
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="hidden h-4 w-24 md:block" />
              </div>
            ))}
          </div>
        ) : listError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <AlertCircle className="size-8 text-destructive" />
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">
                Unable to load {entityPluralLabel}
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
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              {isManagerView ? (
                <UserCheck className="size-6" />
              ) : (
                <Users className="size-6" />
              )}
            </span>
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">
                {hasActiveFilters
                  ? `No ${entityPluralLabel} match your filters`
                  : `No ${entityPluralLabel} found`}
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {hasActiveFilters
                  ? "Try adjusting your search query or clearing the active filters."
                  : isManagerView
                    ? "Catering manager accounts will appear here once added."
                    : "Registered customer accounts will appear here."}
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
                    <th className="px-5 py-3.5">
                      {isManagerView ? "Manager" : "Customer"}
                    </th>
                    {isManagerView ? (
                      <th className="px-4 py-3.5">Business</th>
                    ) : null}
                    <th className="px-4 py-3.5">Contact</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Joined</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {users.map((user) => (
                    <tr
                      key={user._id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <UserAvatar user={user} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {user.name}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                              <Mail className="size-3 shrink-0" />
                              <span className="truncate">{user.email}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {isManagerView ? (
                        <td className="px-4 py-3.5">
                          {user.businessName ? (
                            <div className="flex items-center gap-2 text-foreground">
                              <Building2 className="size-4 shrink-0 text-muted-foreground" />
                              <span className="truncate">
                                {user.businessName}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Not set
                            </span>
                          )}
                        </td>
                      ) : null}

                      <td className="px-4 py-3.5">
                        <div className="space-y-1 text-xs text-muted-foreground">
                          <p className="flex items-center gap-1.5 text-foreground">
                            <Phone className="size-3.5 shrink-0 text-muted-foreground" />
                            <span>{user.phone || "—"}</span>
                          </p>
                          {user.address ? (
                            <p className="flex max-w-xs items-center gap-1.5 truncate">
                              <MapPin className="size-3.5 shrink-0" />
                              <span className="truncate">{user.address}</span>
                            </p>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium",
                              user.isActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-destructive/25 bg-destructive/10 text-destructive"
                            )}
                          >
                            {user.isActive ? "Active" : "Inactive"}
                          </span>

                          {user.emailVerified ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                              <BadgeCheck className="size-3" />
                              Verified
                            </span>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                        {formatJoinedDate(user.createdAt)}
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <Select
                            items={ROLE_ITEMS}
                            value={role}
                            disabled={isUpdatingRole || isUpdatingStatus}
                            onValueChange={(value) => {
                              if (value && value !== role) {
                                setFeedback(null)
                                setRoleTarget({
                                  user,
                                  nextRole: value as ManagedUserRole,
                                })
                              }
                            }}
                          >
                            <SelectTrigger
                              className="w-28 bg-background text-xs data-[size=default]:h-8"
                              aria-label={`Change role for ${user.name}`}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="customer">Customer</SelectItem>
                              <SelectItem value="manager">Manager</SelectItem>
                            </SelectContent>
                          </Select>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isUpdatingStatus || isUpdatingRole}
                            onClick={() => {
                              setFeedback(null)
                              setStatusTarget(user)
                            }}
                            className={cn(
                              "h-8",
                              user.isActive
                                ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                                : "border-emerald-200 text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900"
                            )}
                            aria-label={
                              user.isActive
                                ? `Deactivate ${user.name}`
                                : `Activate ${user.name}`
                            }
                          >
                            {user.isActive ? (
                              <>
                                <UserX className="size-3.5" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck className="size-3.5" />
                                Activate
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* মোবাইল রেসপনসিভ কার্ড লিস্ট */}
            <div className="divide-y divide-border/70 md:hidden">
              {users.map((user) => (
                <div key={user._id} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <UserAvatar user={user} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate font-medium text-foreground">
                        {user.name}
                      </p>
                      <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                        <Mail className="size-3 shrink-0" />
                        <span className="truncate">{user.email}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            user.isActive
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-destructive/25 bg-destructive/10 text-destructive"
                          )}
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                        {user.emailVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            <BadgeCheck className="size-3" />
                            Verified
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-1.5 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                    {isManagerView ? (
                      <p className="flex items-center gap-1.5">
                        <Building2 className="size-3.5 shrink-0" />
                        <span className="text-foreground">
                          {user.businessName || "Business name not set"}
                        </span>
                      </p>
                    ) : null}
                    <p className="flex items-center gap-1.5">
                      <Phone className="size-3.5 shrink-0" />
                      <span className="text-foreground">
                        {user.phone || "No phone number"}
                      </span>
                    </p>
                    {user.address ? (
                      <p className="flex items-center gap-1.5">
                        <MapPin className="size-3.5 shrink-0" />
                        <span className="truncate">{user.address}</span>
                      </p>
                    ) : null}
                    <p className="pt-0.5 text-[11px] text-muted-foreground tabular-nums">
                      Joined {formatJoinedDate(user.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Select
                      items={ROLE_ITEMS}
                      value={role}
                      disabled={isUpdatingRole || isUpdatingStatus}
                      onValueChange={(value) => {
                        if (value && value !== role) {
                          setFeedback(null)
                          setRoleTarget({
                            user,
                            nextRole: value as ManagedUserRole,
                          })
                        }
                      }}
                    >
                      <SelectTrigger
                        className="w-full bg-background data-[size=default]:h-9 sm:w-32"
                        aria-label={`Change role for ${user.name}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="customer">Customer</SelectItem>
                        <SelectItem value="manager">Manager</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUpdatingStatus || isUpdatingRole}
                      onClick={() => {
                        setFeedback(null)
                        setStatusTarget(user)
                      }}
                      className={cn(
                        "h-9 w-full sm:flex-1",
                        user.isActive
                          ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                          : "border-emerald-200 text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900"
                      )}
                    >
                      {user.isActive ? (
                        <>
                          <UserX className="size-3.5" />
                          Deactivate {isManagerView ? "Manager" : "Customer"}
                        </>
                      ) : (
                        <>
                          <UserCheck className="size-3.5" />
                          Activate {isManagerView ? "Manager" : "Customer"}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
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
                {meta.total === 1 ? entityLabel : entityPluralLabel}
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

      {/* অ্যাকাউন্ট স্ট্যাটাস (Activate / Deactivate) কনফার্মেশন মডাল */}
      {statusTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-[1px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="user-status-dialog-title"
          aria-describedby="user-status-dialog-description"
        >
          <Card className="w-full max-w-md rounded-xl border-border bg-card shadow-xl">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full",
                    statusTarget.isActive
                      ? "bg-destructive/10 text-destructive"
                      : "bg-emerald-50 text-emerald-700"
                  )}
                >
                  {statusTarget.isActive ? (
                    <ShieldAlert className="size-5" />
                  ) : (
                    <UserCheck className="size-5" />
                  )}
                </span>
                <div className="space-y-1.5">
                  <h2
                    id="user-status-dialog-title"
                    className="font-heading text-lg font-semibold text-foreground"
                  >
                    {statusTarget.isActive
                      ? `Deactivate ${isManagerView ? "Manager" : "Customer"}?`
                      : `Activate ${isManagerView ? "Manager" : "Customer"}?`}
                  </h2>
                  <p
                    id="user-status-dialog-description"
                    className="text-sm leading-relaxed text-muted-foreground"
                  >
                    {statusTarget.isActive ? (
                      isManagerView ? (
                        <>
                          <span className="font-medium text-foreground">
                            {statusTarget.name}
                          </span>{" "}
                          will be marked as inactive. All of their catering
                          packages will be automatically hidden from customers,
                          and manager actions will be paused until reactivated.
                          They can still book other packages as a customer.
                        </>
                      ) : (
                        <>
                          <span className="font-medium text-foreground">
                            {statusTarget.name}
                          </span>{" "}
                          will be marked as inactive until reactivated by an
                          administrator.
                        </>
                      )
                    ) : isManagerView ? (
                      <>
                        <span className="font-medium text-foreground">
                          {statusTarget.name}
                        </span>{" "}
                        will be reactivated. Their manager access will be
                        restored and previously available packages will become
                        visible to customers again.
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-foreground">
                          {statusTarget.name}
                        </span>{" "}
                        will be marked as active again.
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isUpdatingStatus}
                  onClick={() => setStatusTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant={statusTarget.isActive ? "destructive" : "default"}
                  disabled={isUpdatingStatus}
                  onClick={handleConfirmStatusChange}
                >
                  {isUpdatingStatus ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Updating...
                    </>
                  ) : statusTarget.isActive ? (
                    <>
                      <UserX className="size-4" />
                      Deactivate
                    </>
                  ) : (
                    <>
                      <UserCheck className="size-4" />
                      Activate
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* রোল পরিবর্তন (Customer ↔ Manager) কনফার্মেশন মডাল */}
      {roleTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-[1px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="user-role-dialog-title"
          aria-describedby="user-role-dialog-description"
        >
          <Card className="w-full max-w-md rounded-xl border-border bg-card shadow-xl">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                  <UserCog className="size-5" />
                </span>
                <div className="space-y-1.5">
                  <h2
                    id="user-role-dialog-title"
                    className="font-heading text-lg font-semibold text-foreground"
                  >
                    {roleTarget.nextRole === "customer"
                      ? "Move Manager to Customer?"
                      : "Promote Customer to Manager?"}
                  </h2>
                  <p
                    id="user-role-dialog-description"
                    className="text-sm leading-relaxed text-muted-foreground"
                  >
                    {roleTarget.nextRole === "customer" ? (
                      <>
                        <span className="font-medium text-foreground">
                          {roleTarget.user.name}
                        </span>{" "}
                        will be switched from Manager to Customer. Their
                        catering packages will be automatically hidden from
                        customers, and they will lose manager dashboard access.
                        Their account active status ({roleTarget.user.isActive ? "Active" : "Inactive"}) will remain unchanged.
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-foreground">
                          {roleTarget.user.name}
                        </span>{" "}
                        will be promoted from Customer to Manager and gain
                        access to the manager dashboard to create packages and
                        handle bookings.
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isUpdatingRole}
                  onClick={() => setRoleTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant={
                    roleTarget.nextRole === "customer"
                      ? "destructive"
                      : "default"
                  }
                  disabled={isUpdatingRole}
                  onClick={handleConfirmRoleChange}
                >
                  {isUpdatingRole ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Updating...
                    </>
                  ) : roleTarget.nextRole === "customer" ? (
                    "Move to Customer"
                  ) : (
                    "Promote to Manager"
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
