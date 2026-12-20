"use client"

import { type SubmitEvent, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { CategoryOption } from "@/types/category.types"
import type { PackageSortOption } from "@/types/package.types"

// shadcn/Base UI Select-এ খালি স্ট্রিং এড়িয়ে "all" এবং "newest" ডিফল্ট মান ব্যবহার করা হচ্ছে
const ALL_CATEGORIES_VALUE = "all"
const DEFAULT_SORT_VALUE = "newest"

interface PackagesFilterBarProps {
  categories: CategoryOption[]
  initialSearch: string
  initialCategory: string
  initialMinPrice: string
  initialMaxPrice: string
  initialSort: PackageSortOption | ""
}

interface FilterDraft {
  search: string
  category: string
  minPrice: string
  maxPrice: string
  sort: string
}

/**
 * পাবলিক `/packages` পেজের সার্চ, ক্যাটাগরি ফিল্টার, প্রাইস রেঞ্জ ও সর্টিং বার।
 * কোনো ফিল্টার নিজে ডেটা ফিল্টার করে না — বরং URL কুয়েরি প্যারাম আপডেট করে `page` ১-এ রিসেট করে,
 * যাতে সার্ভার কম্পোনেন্ট ব্যাকএন্ড (`GET /api/v1/packages`) থেকে নতুন রেজাল্ট নিয়ে আসে।
 */
export function PackagesFilterBar({
  categories,
  initialSearch,
  initialCategory,
  initialMinPrice,
  initialMaxPrice,
  initialSort,
}: PackagesFilterBarProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [search, setSearch] = useState<string>(initialSearch)
  const [category, setCategory] = useState<string>(
    initialCategory || ALL_CATEGORIES_VALUE
  )
  const [minPrice, setMinPrice] = useState<string>(initialMinPrice)
  const [maxPrice, setMaxPrice] = useState<string>(initialMaxPrice)
  const [sort, setSort] = useState<string>(initialSort || DEFAULT_SORT_VALUE)
  const [priceError, setPriceError] = useState<string | null>(null)

  // Base UI Select-এর value অনুযায়ী মানুষের পাঠযোগ্য লেবেল দেখানোর জন্য ম্যাপ তৈরি
  const categoryItems: Record<string, string> = {
    [ALL_CATEGORIES_VALUE]: "All Categories",
  }
  for (const cat of categories) {
    categoryItems[cat._id] = cat.name
  }

  const sortItems: Record<string, string> = {
    [DEFAULT_SORT_VALUE]: "Newest First",
    price_asc: "Price: Low to High",
    price_desc: "Price: High to Low",
  }

  const hasActiveFilters = Boolean(
    initialSearch ||
      initialCategory ||
      initialMinPrice ||
      initialMaxPrice ||
      initialSort
  )

  const hasDraftValues = Boolean(
    search.trim() ||
      category !== ALL_CATEGORIES_VALUE ||
      minPrice.trim() ||
      maxPrice.trim() ||
      sort !== DEFAULT_SORT_VALUE
  )

  /**
   * প্রাইস রেঞ্জ যাচাই করে URL কুয়েরি তৈরি করে এবং নতুন ফিল্টারে `/packages`-এ নেভিগেট করে।
   * ফিল্টার বদলালে `page` বাদ দেওয়া হয়, যাতে ব্যাকএন্ড সবসময় পেজ ১ থেকে ডেটা দেখায়।
   */
  function applyFilters(draft: FilterDraft): void {
    const trimmedMin = draft.minPrice.trim()
    const trimmedMax = draft.maxPrice.trim()

    if (trimmedMin !== "" && trimmedMax !== "") {
      const minVal = Number(trimmedMin)
      const maxVal = Number(trimmedMax)
      if (!Number.isNaN(minVal) && !Number.isNaN(maxVal) && minVal > maxVal) {
        setPriceError("Min price cannot be greater than max price.")
        return
      }
    }

    setPriceError(null)

    const params = new URLSearchParams()
    const trimmedSearch = draft.search.trim()

    if (trimmedSearch) {
      params.set("search", trimmedSearch)
    }
    if (draft.category && draft.category !== ALL_CATEGORIES_VALUE) {
      params.set("category", draft.category)
    }
    if (trimmedMin !== "") {
      params.set("minPrice", trimmedMin)
    }
    if (trimmedMax !== "") {
      params.set("maxPrice", trimmedMax)
    }
    if (draft.sort === "price_asc" || draft.sort === "price_desc") {
      params.set("sort", draft.sort)
    }

    const queryString = params.toString()
    const targetUrl = queryString ? `/packages?${queryString}` : "/packages"

    startTransition(() => {
      router.push(targetUrl, { scroll: false })
    })
  }

  /**
   * ফর্ম সাবমিট হলে (Enter চাপলে বা Apply বাটনে ক্লিক করলে) বর্তমান সব ফিল্টার URL-এ প্রয়োগ করে।
   */
  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault()
    applyFilters({ search, category, minPrice, maxPrice, sort })
  }

  /**
   * ক্যাটাগরি ড্রপডাউন বদলালেই সাথে সাথে ফিল্টার অ্যাপ্লাই করে।
   */
  function handleCategoryChange(value: string | null): void {
    const nextCategory = value ?? ALL_CATEGORIES_VALUE
    setCategory(nextCategory)
    applyFilters({ search, category: nextCategory, minPrice, maxPrice, sort })
  }

  /**
   * সর্টিং ড্রপডাউন বদলালেই সাথে সাথে নতুন ক্রম অনুযায়ী তালিকা আনে।
   */
  function handleSortChange(value: string | null): void {
    const nextSort = value ?? DEFAULT_SORT_VALUE
    setSort(nextSort)
    applyFilters({ search, category, minPrice, maxPrice, sort: nextSort })
  }

  /**
   * সব ফিল্টার, ইনপুট ও এরর মুছে দিয়ে ডিফল্ট `/packages` পেজে ফিরিয়ে নেয়।
   */
  function handleReset(): void {
    setSearch("")
    setCategory(ALL_CATEGORIES_VALUE)
    setMinPrice("")
    setMaxPrice("")
    setSort(DEFAULT_SORT_VALUE)
    setPriceError(null)

    startTransition(() => {
      router.push("/packages", { scroll: false })
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-8 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5"
      aria-label="Filter and sort catering packages"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <SlidersHorizontal
            className="size-4 text-primary"
            aria-hidden="true"
          />
          <span>Search &amp; Filter Packages</span>
        </div>

        {(hasActiveFilters || hasDraftValues) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={isPending}
            className="h-8 gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Clear Filters
          </Button>
        )}
      </div>

      {/* প্রধান ফিল্টার গ্রিড: ডেস্কটপে পরিপাটি কলাম, মোবাইলে স্ট্যাকড */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        {/* সার্চ ইনপুট */}
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
          <Label htmlFor="package-search" className="text-xs font-medium">
            Search
          </Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="package-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by package name or details..."
              className="h-9 bg-background pl-8 text-sm"
            />
          </div>
        </div>

        {/* ক্যাটাগরি সিলেক্ট (shadcn/ui Select) */}
        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="package-category" className="text-xs font-medium">
            Category
          </Label>
          <Select
            value={category}
            onValueChange={handleCategoryChange}
            items={categoryItems}
          >
            <SelectTrigger
              id="package-category"
              className="w-full bg-background data-[size=default]:h-9"
            >
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent align="start">
              <SelectItem value={ALL_CATEGORIES_VALUE}>
                All Categories
              </SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat._id} value={cat._id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* ন্যূনতম মূল্য */}
        <div className="space-y-1.5 lg:col-span-1">
          <Label htmlFor="package-min-price" className="text-xs font-medium">
            Min (৳)
          </Label>
          <Input
            id="package-min-price"
            type="number"
            min={0}
            step={50}
            inputMode="numeric"
            value={minPrice}
            onChange={(event) => {
              setMinPrice(event.target.value)
              if (priceError) setPriceError(null)
            }}
            placeholder="0"
            aria-invalid={Boolean(priceError)}
            className="h-9 bg-background text-sm tabular-nums"
          />
        </div>

        {/* সর্বোচ্চ মূল্য */}
        <div className="space-y-1.5 lg:col-span-1">
          <Label htmlFor="package-max-price" className="text-xs font-medium">
            Max (৳)
          </Label>
          <Input
            id="package-max-price"
            type="number"
            min={0}
            step={50}
            inputMode="numeric"
            value={maxPrice}
            onChange={(event) => {
              setMaxPrice(event.target.value)
              if (priceError) setPriceError(null)
            }}
            placeholder="Any"
            aria-invalid={Boolean(priceError)}
            className="h-9 bg-background text-sm tabular-nums"
          />
        </div>

        {/* সর্টিং সিলেক্ট (shadcn/ui Select) */}
        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="package-sort" className="text-xs font-medium">
            Sort By
          </Label>
          <Select
            value={sort}
            onValueChange={handleSortChange}
            items={sortItems}
          >
            <SelectTrigger
              id="package-sort"
              className="w-full bg-background data-[size=default]:h-9"
            >
              <SelectValue placeholder="Newest First" />
            </SelectTrigger>
            <SelectContent align="start">
              <SelectItem value={DEFAULT_SORT_VALUE}>Newest First</SelectItem>
              <SelectItem value="price_asc">Price: Low to High</SelectItem>
              <SelectItem value="price_desc">Price: High to Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Apply বাটন */}
        <div className="sm:col-span-2 lg:col-span-2">
          <Button
            type="submit"
            disabled={isPending}
            className="h-9 w-full rounded-lg text-sm font-medium hover:bg-primary-hover"
          >
            {isPending ? "Filtering..." : "Apply Filters"}
          </Button>
        </div>
      </div>

      {/* ভুল প্রাইস রেঞ্জ দিলে স্পষ্ট ইনলাইন এরর মেসেজ */}
      {priceError && (
        <p
          role="alert"
          className="mt-2.5 text-xs font-medium text-rose-700"
        >
          {priceError}
        </p>
      )}
    </form>
  )
}
