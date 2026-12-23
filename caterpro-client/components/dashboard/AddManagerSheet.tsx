"use client"

import { authFetch } from "@/lib/api-auth"
import { useEffect, useState, type SubmitEvent } from "react"
import Image from "next/image"
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ApiResponse, PaginationMeta } from "@/types/api.types"
import type { UserProfile } from "@/types/user.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
const CUSTOMER_PAGE_LIMIT = 8

interface AddManagerSheetProps {
  onCreated: (manager: UserProfile, message: string) => void
}

interface CustomerListFilters {
  search: string
  page: number
}

const DEFAULT_FILTERS: CustomerListFilters = {
  search: "",
  page: 1,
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
 * GET /api/v1/users?role=customer থেকে রেজিস্টার্ড কাস্টমারদের তালিকা (সার্চ ও পেজিনেশনসহ) আনে।
 */
async function requestCustomerCandidates(
  filters: CustomerListFilters,
  signal?: AbortSignal
): Promise<{ users: UserProfile[]; meta: PaginationMeta }> {
  const params = new URLSearchParams({
    role: "customer",
    page: String(filters.page),
    limit: String(CUSTOMER_PAGE_LIMIT),
  })

  if (filters.search.trim()) {
    params.set("search", filters.search.trim())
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
    throw new Error(payload?.message ?? "Failed to load customers.")
  }

  return {
    users: payload.data,
    meta: payload.meta ?? {
      page: filters.page,
      limit: CUSTOMER_PAGE_LIMIT,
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
 * কাস্টমারের ছবি থাকলে Next Image এবং না থাকলে নামের ইনিশিয়ালসহ অ্যাভাটার দেখায়।
 */
function CustomerAvatar({ user }: { user: UserProfile }) {
  if (isValidHttpsImageUrl(user.image)) {
    return (
      <div className="relative size-9 shrink-0 overflow-hidden rounded-full border border-border/70 bg-muted">
        <Image
          src={user.image}
          alt={user.name}
          fill
          sizes="36px"
          className="object-cover"
        />
      </div>
    )
  }

  return (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/15 bg-accent text-xs font-semibold text-primary">
      {getInitials(user.name)}
    </div>
  )
}

/**
 * অ্যাডমিন ড্যাশবোর্ডে রেজিস্টার্ড কাস্টমারদের টেবিল থেকে সরাসরি Manager হিসেবে প্রোমোট করার শিট।
 * GET /api/v1/users?role=customer দিয়ে তালিকা আনে এবং PATCH /api/v1/users/:id/role দিয়ে রোল পরিবর্তন করে।
 */
export function AddManagerSheet({ onCreated }: AddManagerSheetProps) {
  const [open, setOpen] = useState<boolean>(false)
  const [searchInput, setSearchInput] = useState<string>("")
  const [filters, setFilters] = useState<CustomerListFilters>(DEFAULT_FILTERS)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [customers, setCustomers] = useState<UserProfile[]>([])
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: CUSTOMER_PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  })

  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [listError, setListError] = useState<string | null>(null)

  const [promotingId, setPromotingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  // শিট খোলা থাকা অবস্থায় ফিল্টার বা রিফ্রেশ পরিবর্তনের সাথে সাথে কাস্টমার তালিকা লোড করে
  useEffect(() => {
    if (!open) {
      return
    }

    const controller = new AbortController()

    requestCustomerCandidates(filters, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setCustomers(result.users)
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
            error instanceof Error ? error.message : "Could not load customers."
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
  }, [open, filters, reloadTick])

  // শিট খোলা বা বন্ধ করার সময় প্রয়োজনীয় স্টেট পরিষ্কারভাবে সেট করে (প্রোমোট চলাকালে বন্ধ আটকানো হয়)
  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && promotingId !== null) {
      return
    }

    setOpen(nextOpen)
    setActionError(null)
    setActionSuccess(null)

    if (nextOpen) {
      setSearchInput("")
      setFilters(DEFAULT_FILTERS)
      setListError(null)
      setIsLoading(true)
    }
  }

  // ফিল্টার আপডেট করে লোডিং স্টেট চালু করে
  function updateFilters(next: Partial<CustomerListFilters>) {
    setIsLoading(true)
    setListError(null)
    setFilters((prev) => ({
      ...prev,
      ...next,
    }))
  }

  // সার্চ ফর্ম সাবমিট হলে প্রথম পেজ থেকে কাস্টমার খোঁজে
  function handleSearchSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    updateFilters({ search: searchInput.trim(), page: 1 })
  }

  // সার্চ ইনপুট ও ফিল্টার রিসেট করে সব কাস্টমার দেখায়
  function handleClearSearch() {
    setSearchInput("")
    updateFilters(DEFAULT_FILTERS)
  }

  // কাস্টমার তালিকা ম্যানুয়ালি রিফ্রেশ করে
  function handleRefresh() {
    setIsLoading(true)
    setListError(null)
    setReloadTick((prev) => prev + 1)
  }

  // নির্দিষ্ট কাস্টমারকে PATCH /api/v1/users/:id/role কল করে manager রোলে উন্নীত করে
  async function handlePromoteToManager(customer: UserProfile) {
    setPromotingId(customer._id)
    setActionError(null)
    setActionSuccess(null)

    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/v1/users/${customer._id}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ role: "manager" }),
        }
      )

      const payload = await safeParseJson<UserProfile>(response)

      if (!response.ok || !payload?.success || !payload.data) {
        setActionError(
          payload?.message ?? `Failed to promote ${customer.name} to manager.`
        )
        return
      }

      const promotedManager = payload.data
      const message =
        payload.message || "User role updated to manager."

      setActionSuccess(
        `${promotedManager.name} has been promoted to Manager.`
      )
      onCreated(promotedManager, message)

      // বর্তমান পেজের শেষ কাস্টমারটিকে প্রোমোট করা হলে আগের পেজে ফিরে গিয়ে তালিকা রিফ্রেশ করে
      setIsLoading(true)
      setListError(null)
      if (customers.length === 1 && filters.page > 1) {
        setFilters((prev) => ({
          ...prev,
          page: prev.page - 1,
        }))
      } else {
        setReloadTick((prev) => prev + 1)
      }
    } catch {
      setActionError(
        "Unable to connect to the server. Please verify the backend is running."
      )
    } finally {
      setPromotingId(null)
    }
  }

  const hasSearch = filters.search !== ""
  const startIndex = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1
  const endIndex = Math.min(meta.page * meta.limit, meta.total)

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger
        render={
          <Button type="button" className="h-9 gap-1.5 shadow-sm">
            <UserPlus className="size-4" />
            Add Manager
          </Button>
        }
      />

      <SheetContent
        side="right"
        showCloseButton={promotingId === null}
        className="w-full gap-0 bg-card p-0 data-[side=right]:sm:max-w-3xl sm:max-w-3xl"
      >
        <SheetHeader className="border-b border-border px-5 py-4 pr-12">
          <SheetTitle className="font-heading text-xl font-semibold text-foreground">
            Add Catering Manager
          </SheetTitle>
          <SheetDescription className="text-xs leading-relaxed text-muted-foreground">
            Select a registered customer from the table below and promote them
            to manager. Once promoted, they can log in and complete their
            business profile from the manager dashboard.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* কাস্টমার সার্চ ও রিফ্রেশ বার */}
          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={handleSearchSubmit}
              className="flex min-w-0 flex-1 items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search customer by name, email, or phone..."
                  className="h-9 bg-background pl-9"
                  aria-label="Search customers to promote"
                />
              </div>
              <Button type="submit" variant="outline" className="h-9 shrink-0">
                Search
              </Button>
            </form>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleRefresh}
              disabled={isLoading || promotingId !== null}
              className="size-9 shrink-0"
              title="Refresh customers"
              aria-label="Refresh customers"
            >
              <RefreshCw
                className={cn("size-4", isLoading && "animate-spin")}
              />
            </Button>

            {hasSearch ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearSearch}
                className="h-9 text-muted-foreground hover:text-foreground"
              >
                Clear
              </Button>
            ) : null}
          </div>

          {/* প্রোমোশন সফল হলে শিটের ভেতরেই বার্তা দেখায় যাতে একাধিক ইউজার একসাথে প্রোমোট করা যায় */}
          {actionSuccess ? (
            <div
              role="status"
              className="flex items-center justify-between gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
                <span>{actionSuccess}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setActionSuccess(null)}
                className="text-emerald-800 hover:bg-emerald-100 hover:text-emerald-950"
                aria-label="Dismiss message"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          ) : null}

          {/* রোল পরিবর্তনের এরর বার্তা */}
          {actionError ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" />
                <span>{actionError}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setActionError(null)}
                className="text-destructive hover:bg-destructive/15"
                aria-label="Dismiss error"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          ) : null}

          {/* কাস্টমার টেবিল কার্ড */}
          <div className="overflow-hidden rounded-xl border border-border/80 bg-background">
            {isLoading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <Skeleton className="size-9 shrink-0 rounded-full" />
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="hidden h-4 w-24 sm:block" />
                    <Skeleton className="h-6 w-16 rounded-full" />
                    <Skeleton className="h-8 w-36 rounded-md" />
                  </div>
                ))}
              </div>
            ) : listError ? (
              <div className="flex flex-col items-center justify-center gap-3 px-5 py-12 text-center">
                <AlertCircle className="size-7 text-destructive" />
                <div className="space-y-1">
                  <p className="font-heading text-base font-semibold text-foreground">
                    Unable to load customers
                  </p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    {listError}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleRefresh}>
                  <RefreshCw className="size-3.5" />
                  Try Again
                </Button>
              </div>
            ) : customers.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 px-5 py-12 text-center">
                <span className="flex size-11 items-center justify-center rounded-full bg-accent text-primary">
                  <Users className="size-5" />
                </span>
                <div className="space-y-1">
                  <p className="font-heading text-base font-semibold text-foreground">
                    {hasSearch
                      ? "No customers match your search"
                      : "No customers available to promote"}
                  </p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    {hasSearch
                      ? "Try a different name, email, or phone number."
                      : "New users who register as customers will appear here."}
                  </p>
                </div>
                {hasSearch ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearSearch}
                  >
                    Clear Search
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
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-3 py-3">Phone</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-3 py-3">Joined</th>
                        <th className="px-4 py-3 text-right">Role Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {customers.map((customer) => {
                        const isPromoting = promotingId === customer._id
                        return (
                          <tr
                            key={customer._id}
                            className="transition-colors hover:bg-muted/30"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <CustomerAvatar user={customer} />
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-foreground">
                                    {customer.name}
                                  </p>
                                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                                    <Mail className="size-3 shrink-0" />
                                    <span className="truncate">
                                      {customer.email}
                                    </span>
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-3 py-3 text-xs whitespace-nowrap text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <Phone className="size-3 shrink-0" />
                                {customer.phone || "—"}
                              </span>
                            </td>

                            <td className="px-3 py-3">
                              <span
                                className={cn(
                                  "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                  customer.isActive
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                    : "border-destructive/25 bg-destructive/10 text-destructive"
                                )}
                              >
                                {customer.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>

                            <td className="px-3 py-3 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                              {formatJoinedDate(customer.createdAt)}
                            </td>

                            <td className="px-4 py-3 text-right">
                              <Button
                                type="button"
                                size="sm"
                                disabled={promotingId !== null}
                                onClick={() => handlePromoteToManager(customer)}
                                className="h-8 gap-1.5 whitespace-nowrap"
                              >
                                {isPromoting ? (
                                  <>
                                    <Loader2 className="size-3.5 animate-spin" />
                                    Promoting...
                                  </>
                                ) : (
                                  <>
                                    <UserPlus className="size-3.5" />
                                    Promote to Manager
                                  </>
                                )}
                              </Button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* মোবাইল রেসপনসিভ কার্ড তালিকা */}
                <div className="divide-y divide-border/70 md:hidden">
                  {customers.map((customer) => {
                    const isPromoting = promotingId === customer._id
                    return (
                      <div key={customer._id} className="space-y-3 p-4">
                        <div className="flex items-start gap-2.5">
                          <CustomerAvatar user={customer} />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="truncate font-medium text-foreground">
                              {customer.name}
                            </p>
                            <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                              <Mail className="size-3 shrink-0" />
                              <span className="truncate">{customer.email}</span>
                            </p>
                            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                              <span
                                className={cn(
                                  "inline-flex rounded-full border px-2 py-0.5 font-medium",
                                  customer.isActive
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                    : "border-destructive/25 bg-destructive/10 text-destructive"
                                )}
                              >
                                {customer.isActive ? "Active" : "Inactive"}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Phone className="size-3" />
                                {customer.phone || "—"}
                              </span>
                              <span className="tabular-nums">
                                Joined {formatJoinedDate(customer.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          disabled={promotingId !== null}
                          onClick={() => handlePromoteToManager(customer)}
                          className="h-8 w-full gap-1.5"
                        >
                          {isPromoting ? (
                            <>
                              <Loader2 className="size-3.5 animate-spin" />
                              Promoting...
                            </>
                          ) : (
                            <>
                              <UserPlus className="size-3.5" />
                              Promote to Manager
                            </>
                          )}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        <SheetFooter className="flex-row flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-3.5">
          <p className="text-xs text-muted-foreground tabular-nums">
            Showing{" "}
            <span className="font-medium text-foreground">
              {startIndex}–{endIndex}
            </span>{" "}
            of <span className="font-medium text-foreground">{meta.total}</span>{" "}
            {meta.total === 1 ? "customer" : "customers"}
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading || meta.page <= 1}
              onClick={() => updateFilters({ page: meta.page - 1 })}
            >
              <ChevronLeft className="size-4" />
              Prev
            </Button>
            <span className="px-1 text-xs text-muted-foreground tabular-nums">
              {meta.page} / {Math.max(meta.totalPages, 1)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                isLoading ||
                meta.totalPages === 0 ||
                meta.page >= meta.totalPages
              }
              onClick={() => updateFilters({ page: meta.page + 1 })}
            >
              Next
              <ChevronRight className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={promotingId !== null}
              onClick={() => handleOpenChange(false)}
            >
              Close
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
