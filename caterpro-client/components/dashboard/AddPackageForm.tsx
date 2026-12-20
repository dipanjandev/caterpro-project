"use client"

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
  Banknote,
  CheckCircle2,
  ImagePlus,
  Info,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react"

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

// আপাতত API সংযোগ ছাড়া UI যাচাইয়ের জন্য ডামি ক্যাটাগরি তালিকা।
// পরের ধাপে GET /api/v1/categories থেকে আসল ক্যাটাগরি লোড করা হবে।
const DUMMY_CATEGORIES = [
  { id: "wedding", name: "Wedding Catering" },
  { id: "corporate", name: "Corporate Event" },
  { id: "birthday", name: "Birthday Party" },
  { id: "holud", name: "Gaye Holud & Mehendi" },
  { id: "family", name: "Family Gathering" },
] as const

// মেনু আইটেমের ফুড ক্যাটাগরির জন্য সহজ সাজেশন তালিকা
const FOOD_CATEGORY_SUGGESTIONS = [
  "Starter",
  "Main Course",
  "Live Counter",
  "Rice & Bread",
  "Dessert",
  "Beverage",
] as const

// ইমেজ আপলোডের অনুমোদিত ফরম্যাট ও সর্বোচ্চ সাইজ (২ MB)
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
 * ক্যাটারিং ম্যানেজারের জন্য নতুন প্যাকেজ তৈরির ফর্ম UI।
 * আপাতত শুধু ফ্রন্টএন্ড ইনপুট ফিল্ড, লোকাল ইমেজ প্রিভিউ এবং ডাইনামিক মেনু আইটেম
 * বিল্ডার এখানে রাখা হয়েছে; কোনো API কল এখনো সংযুক্ত করা হয়নি।
 */
export function AddPackageForm() {
  const [formState, setFormState] =
    useState<PackageFormState>(INITIAL_FORM_STATE)
  const [menuItems, setMenuItems] = useState<MenuItemDraft[]>(() => [
    createEmptyMenuItem("item-1"),
  ])
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null)
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [submitNotice, setSubmitNotice] = useState<string | null>(null)

  // প্রতিটি নতুন মেনু আইটেমের ইউনিক আইডি তৈরি করতে কাউন্টার রেফ
  const nextItemIdRef = useRef<number>(2)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // লোকাল অবজেক্ট URL মেমোরি লিক এড়াতে কম্পোনেন্ট আনমাউন্ট বা ছবি পরিবর্তনের সময় revoke করা হয়
  useEffect(() => {
    return () => {
      if (coverPreviewUrl) {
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
    setSubmitNotice(null)
    setFormState((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  // প্যাকেজ অ্যাভেইলেবিলিটি চেকবক্স টগল করার হ্যান্ডলার
  function handleAvailabilityChange(event: ChangeEvent<HTMLInputElement>) {
    setSubmitNotice(null)
    setFormState((prev) => ({
      ...prev,
      isAvailable: event.target.checked,
    }))
  }

  // কভার ছবি নির্বাচন ও ক্লায়েন্ট-সাইড টাইপ/সাইজ যাচাই (আপাতত লোকাল প্রিভিউ মাত্র)
  function handleCoverImageChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null
    setImageError(null)
    setSubmitNotice(null)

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

    // আগের প্রিভিউ URL থাকলে পরিষ্কার করে নতুনটি সেট করা হয়
    if (coverPreviewUrl) {
      URL.revokeObjectURL(coverPreviewUrl)
    }

    const nextPreviewUrl = URL.createObjectURL(selectedFile)
    setCoverImageFile(selectedFile)
    setCoverPreviewUrl(nextPreviewUrl)
  }

  // নির্বাচিত কভার ছবি মুছে ফেলার হ্যান্ডলার
  function handleRemoveCoverImage() {
    if (coverPreviewUrl) {
      URL.revokeObjectURL(coverPreviewUrl)
    }
    setCoverImageFile(null)
    setCoverPreviewUrl(null)
    setImageError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  // নতুন একটি এম্বেডেড মেনু আইটেম যোগ করে
  function handleAddMenuItem() {
    const newId = `item-${nextItemIdRef.current}`
    nextItemIdRef.current += 1
    setSubmitNotice(null)
    setMenuItems((prev) => [...prev, createEmptyMenuItem(newId)])
  }

  // নির্দিষ্ট মেনু আইটেমের যেকোনো ফিল্ড আপডেট করে
  function handleMenuItemChange(
    localId: string,
    field: keyof Omit<MenuItemDraft, "localId">,
    value: string
  ) {
    setSubmitNotice(null)
    setMenuItems((prev) =>
      prev.map((item) =>
        item.localId === localId ? { ...item, [field]: value } : item
      )
    )
  }

  // নির্দিষ্ট মেনু আইটেম তালিকা থেকে বাদ দেয়
  function handleRemoveMenuItem(localId: string) {
    setSubmitNotice(null)
    setMenuItems((prev) => prev.filter((item) => item.localId !== localId))
  }

  // পুরো ফর্ম প্রাথমিক অবস্থায় ফিরিয়ে আনে
  function handleReset() {
    setFormState(INITIAL_FORM_STATE)
    setMenuItems([createEmptyMenuItem(`item-${nextItemIdRef.current}`)])
    nextItemIdRef.current += 1
    handleRemoveCoverImage()
    setSubmitNotice(null)
  }

  // ফর্ম সাবমিট হ্যান্ডলার (React 19-এর SubmitEvent ব্যবহার করা হয়েছে; এখনো API কল যুক্ত হয়নি)
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    // শুধু UI প্রিভিউর জন্য পরিষ্কার পেলোড তৈরি করা হচ্ছে।
    // পরের ধাপে এখান থেকেই ImgBB আপলোড ও POST /api/v1/packages কল করা হবে।
    const previewPayload = {
      name: formState.name.trim(),
      categoryId: formState.categoryId,
      description: formState.description.trim(),
      pricePerPerson: Number(formState.pricePerPerson) || 0,
      minGuestCount: Number(formState.minGuestCount) || 1,
      isAvailable: formState.isAvailable,
      additionalInfo: formState.additionalInfo.trim() || undefined,
      coverImageFileName: coverImageFile?.name ?? null,
      menuItems: menuItems.map((item) => ({
        name: item.name.trim(),
        foodCategory: item.foodCategory.trim(),
        description: item.description.trim() || undefined,
        image: item.image.trim() || undefined,
      })),
    }

    console.info("AddPackageForm preview payload (no API called):", previewPayload)
    setSubmitNotice(
      "UI preview only: form data is ready and logged to the console. API submission will be connected in the next step."
    )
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
      {/* API সংযোগ এখনো বাকি—ব্যবহারকারীকে পরিষ্কারভাবে জানানোর ছোট নোটিশ */}
      <div className="flex items-start gap-2.5 rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm text-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-secondary" />
        <p className="leading-relaxed">
          <span className="font-medium">UI Preview Mode:</span> Category options
          and cover image upload are using local previews for now. API
          integration will be wired after you review the layout.
        </p>
      </div>

      {submitNotice ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-accent px-4 py-3 text-sm text-foreground"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="leading-relaxed">{submitNotice}</p>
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
                    value={formState.categoryId}
                    onChange={handleFieldChange}
                    className={SELECT_CLASS}
                  >
                    <option value="">Select a category</option>
                    {DUMMY_CATEGORIES.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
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
                  rows={4}
                  value={formState.description}
                  onChange={handleFieldChange}
                  placeholder="Describe the dining experience, serving style, and what makes this package special..."
                  className={TEXTAREA_CLASS}
                />
                <p className="text-xs text-muted-foreground">
                  Minimum 10 characters recommended (max 2,000 characters).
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
                Cover Image
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                JPG, PNG, or WebP up to 2 MB. Shown on package cards and details.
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
                      onClick={handleRemoveCoverImage}
                      aria-label="Remove cover image"
                      className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-foreground/75 text-background transition-colors hover:bg-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    Selected: {coverImageFile?.name}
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
                    Local preview only (upload API next)
                  </span>
                </label>
              )}

              <input
                ref={fileInputRef}
                id="package-cover-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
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
                className="w-full font-medium shadow-sm"
              >
                <Save className="size-4" />
                Save Package
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleReset}
                className="w-full"
              >
                <RotateCcw className="size-4" />
                Reset Form
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  )
}
