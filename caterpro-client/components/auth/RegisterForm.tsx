"use client"

import {
  type ChangeEvent,
  type SubmitEvent,
  useEffect,
  useRef,
  useState,
} from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Lock,
  Mail,
  User,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ApiResponse, UploadedImageData } from "@/types/api.types"

interface RegisterFormErrors {
  name?: string
  photo?: string
  email?: string
  password?: string
  confirmPassword?: string
}

// সাধারণ ইমেইল ফরম্যাট যাচাইয়ের রেজেক্স
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// BetterAuth-এর ডিফল্ট ন্যূনতম পাসওয়ার্ড দৈর্ঘ্য ৮ অক্ষর
const MIN_PASSWORD_LENGTH = 8

// প্রোফাইল ছবির সর্বোচ্চ সাইজ ২ MB এবং অনুমোদিত ফরম্যাট
const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"]

/**
 * রেজিস্ট্রেশন ফর্মের সব ফিল্ড যাচাই করে কোনো ত্রুটি থাকলে সেগুলোর মেসেজ রিটার্ন করে।
 */
function validateRegisterFields(
  name: string,
  email: string,
  password: string,
  confirmPassword: string
): RegisterFormErrors {
  const errors: RegisterFormErrors = {}
  const trimmedName = name.trim()
  const trimmedEmail = email.trim()

  if (!trimmedName) {
    errors.name = "Please enter your full name."
  } else if (trimmedName.length < 2) {
    errors.name = "Name must be at least 2 characters long."
  }

  if (!trimmedEmail) {
    errors.email = "Please enter your email address."
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address."
  }

  if (!password) {
    errors.password = "Please create a password."
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your password."
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match."
  }

  return errors
}

/**
 * গুগল সাইন-আপ বাটনের জন্য অফিসিয়াল চার-রঙের ব্র্যান্ড আইকন।
 * `lucide-react`-এ Google ব্র্যান্ড লোগো না থাকায় নিয়ম অনুযায়ী এখানে কাস্টম SVG ব্যবহার করা হয়েছে।
 */
function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  )
}

/**
 * ইন্টারঅ্যাক্টিভ রেজিস্ট্রেশন ফর্ম (Client Component)।
 * পুরো রেজিস্ট্রেশন পেজটিকে Server Component হিসেবে রেখে শুধু ফর্মের ইন্টারঅ্যাক্টিভ অংশ
 * (ইনপুট স্টেট, ছবি প্রিভিউ, ভ্যালিডেশন, পাসওয়ার্ড শো/হাইড) এখানে রাখা হয়েছে।
 * নিরাপত্তার নিয়ম অনুযায়ী এখানে কোনো role সিলেক্টর রাখা হয়নি — নতুন অ্যাকাউন্ট সবসময় `customer` হিসেবে তৈরি হবে।
 */
export function RegisterForm() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false)
  const [errors, setErrors] = useState<RegisterFormErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // মেমোরি লিক এড়াতে প্রিভিউ URL বদলালে বা কম্পোনেন্ট আনমাউন্ট হলে পুরোনো object URL পরিষ্কার করা হচ্ছে
  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl)
      }
    }
  }, [photoPreviewUrl])

  // ইউজার ছবি নির্বাচন করলে শুধু ফরম্যাট ও সাইজ যাচাই করে ব্রাউজারে লোকাল প্রিভিউ দেখানো হচ্ছে।
  // এই ধাপে কোনো ImgBB আপলোড হচ্ছে না; ফর্ম সাবমিটের সময় ব্যাকএন্ডের মাধ্যমে আপলোড করা হবে।
  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) {
      return
    }

    if (!ALLOWED_PHOTO_TYPES.includes(selectedFile.type)) {
      setErrors((prev) => ({
        ...prev,
        photo: "Please select a JPG, PNG, or WebP image.",
      }))
      event.target.value = ""
      return
    }

    if (selectedFile.size > MAX_PHOTO_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        photo: "Image size must be 2 MB or smaller.",
      }))
      event.target.value = ""
      return
    }

    setErrors((prev) => ({ ...prev, photo: undefined }))
    setPhotoFile(selectedFile)
    setPhotoPreviewUrl(URL.createObjectURL(selectedFile))
  }

  // নির্বাচিত ছবি মুছে ফেলার জন্য ফাইল স্টেট ও ইনপুট রিসেট করা হচ্ছে
  const handleRemovePhoto = () => {
    setPhotoFile(null)
    setPhotoPreviewUrl(null)
    setErrors((prev) => ({ ...prev, photo: undefined }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  // ফর্ম সাবমিট হলে ভ্যালিডেশন শেষে BetterAuth-এ রেজিস্ট্রেশন রিকোয়েস্ট পাঠানো হচ্ছে
  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setServerError(null)

    const validationErrors = validateRegisterFields(
      name,
      email,
      password,
      confirmPassword
    )
    setErrors((prev) => ({
      ...validationErrors,
      photo: prev.photo,
    }))

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setIsSubmitting(true)

    try {
      // ছবি নির্বাচিত থাকলে আগে ব্যাকএন্ডের POST /api/v1/upload এন্ডপয়েন্ট দিয়ে ImgBB-তে আপলোড করা হচ্ছে।
      // নিরাপত্তার কারণে ImgBB API Key কখনোই ক্লায়েন্টে রাখা হয় না; সার্ভার আপলোড করে শুধু URL রিটার্ন করে।
      let imageUrl: string | undefined
      if (photoFile) {
        const formData = new FormData()
        formData.append("image", photoFile)

        const apiBaseUrl =
          process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
        const uploadRes = await fetch(`${apiBaseUrl}/api/v1/upload`, {
          method: "POST",
          body: formData,
        })
        const uploadData =
          (await uploadRes.json()) as Partial<ApiResponse<UploadedImageData>>

        if (!uploadRes.ok || !uploadData.success || !uploadData.data?.url) {
          setServerError(
            uploadData.message ||
              "Failed to upload profile photo. Please try again."
          )
          return
        }

        imageUrl = uploadData.data.url
      }

      // BetterAuth-এর মাধ্যমে নতুন customer অ্যাকাউন্ট তৈরি করা হচ্ছে (role সার্ভার থেকে অটো সেট হয়)
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        ...(imageUrl ? { image: imageUrl } : {}),
      })

      if (error) {
        setServerError(
          error.message || "Could not create your account. Please try again."
        )
        return
      }

      // সফলভাবে রেজিস্ট্রেশন ও অটো-সাইন-ইন হলে হোম পেজে রিডাইরেক্ট করে সার্ভার ডাটা রিফ্রেশ করা হচ্ছে
      router.push("/")
      router.refresh()
    } catch {
      setServerError(
        "Unable to reach the server. Please make sure the backend is running."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  /**
   * BetterAuth-এর মাধ্যমে Google OAuth সাইন-আপ/সাইন-ইন শুরু করে।
   * নতুন অ্যাকাউন্ট তৈরি হলেও সার্ভারের নিয়মে role সবসময় "customer" হিসেবে সেট হয়।
   */
  const handleGoogleSignUp = async () => {
    if (isSubmitting || isGoogleSubmitting) return
    setErrors({})
    setServerError(null)
    setIsGoogleSubmitting(true)

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/`,
        // OAuth এরর হলে বা ইউজার Cancel করলে ব্যাকএন্ডে না গিয়ে ফ্রন্টএন্ডের রেজিস্টার পেজে ফিরিয়ে আনবে
        errorCallbackURL: `${window.location.origin}/register`,
      })

      if (error) {
        setServerError(
          error.message || "Google sign-up could not be started. Please try again."
        )
        setIsGoogleSubmitting(false)
      }
    } catch {
      setServerError(
        "Unable to reach the server. Please make sure the backend is running."
      )
      setIsGoogleSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {/* সার্ভার থেকে আসা রেজিস্ট্রেশন ত্রুটির বার্তা */}
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-xs leading-relaxed text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      {/* ঐচ্ছিক প্রোফাইল ছবি সিলেক্টর (ফর্ম সাবমিটের সময় ব্যাকএন্ডের মাধ্যমে ImgBB-তে আপলোড হয়) */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="register-photo" className="text-foreground">
          Profile Photo{" "}
          <span className="text-xs font-normal text-muted-foreground">
            (Optional)
          </span>
        </Label>
        <div className="flex items-center gap-3.5 rounded-lg border border-dashed border-border bg-background/70 p-3">
          {/* নির্বাচিত ছবির প্রিভিউ অথবা ডিফল্ট ক্যামেরা/ইউজার প্লেসহোল্ডার */}
          <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-card text-muted-foreground">
            {photoPreviewUrl ? (
              // লোকাল প্রিভিউ `blob:` URL হওয়ায় এখানে `next/image`-এর বদলে সাধারণ `img` ট্যাগ ব্যবহার করা হয়েছে
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoPreviewUrl}
                alt="Selected profile preview"
                className="size-full object-cover"
              />
            ) : (
              <ImagePlus className="size-5" aria-hidden="true" />
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <input
              ref={fileInputRef}
              id="register-photo"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              aria-invalid={Boolean(errors.photo)}
              aria-describedby={
                errors.photo ? "register-photo-error" : undefined
              }
              className="sr-only"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 border-border bg-card text-xs font-medium text-foreground hover:bg-secondary"
              >
                {photoFile ? "Change Photo" : "Upload Photo"}
              </Button>
              {photoFile && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRemovePhoto}
                  className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:bg-secondary hover:text-destructive"
                >
                  <X className="size-3.5" />
                  Remove
                </Button>
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {photoFile
                ? photoFile.name
                : "JPG, PNG, or WebP (max 2 MB). Uploaded via ImgBB."}
            </p>
          </div>
        </div>
        {errors.photo && (
          <p
            id="register-photo-error"
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {errors.photo}
          </p>
        )}
      </div>

      {/* পূর্ণ নাম ইনপুট ফিল্ড */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="register-name" className="text-foreground">
          Full Name
        </Label>
        <div className="relative">
          <User
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Rahim Uddin"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              if (errors.name) {
                setErrors((prev) => ({ ...prev, name: undefined }))
              }
            }}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "register-name-error" : undefined}
            className="h-10 bg-card pr-3 pl-9"
          />
        </div>
        {errors.name && (
          <p
            id="register-name-error"
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {errors.name}
          </p>
        )}
      </div>

      {/* ইমেইল ইনপুট ফিল্ড */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="register-email" className="text-foreground">
          Email Address
        </Label>
        <div className="relative">
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: undefined }))
              }
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={
              errors.email ? "register-email-error" : undefined
            }
            className="h-10 bg-card pr-3 pl-9"
          />
        </div>
        {errors.email && (
          <p
            id="register-email-error"
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {errors.email}
          </p>
        )}
      </div>

      {/* পাসওয়ার্ড ইনপুট ফিল্ড এবং শো/হাইড টগল */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="register-password" className="text-foreground">
          Password
        </Label>
        <div className="relative">
          <Lock
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="register-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }))
              }
            }}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? "register-password-error" : undefined
            }
            className="h-10 bg-card pr-10 pl-9"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <p
            id="register-password-error"
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {errors.password}
          </p>
        )}
      </div>

      {/* কনফার্ম পাসওয়ার্ড ইনপুট ফিল্ড */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="register-confirm-password" className="text-foreground">
          Confirm Password
        </Label>
        <div className="relative">
          <Lock
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="register-confirm-password"
            name="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value)
              if (errors.confirmPassword) {
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }))
              }
            }}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={
              errors.confirmPassword
                ? "register-confirm-password-error"
                : undefined
            }
            className="h-10 bg-card pr-10 pl-9"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={
              showConfirmPassword
                ? "Hide confirm password"
                : "Show confirm password"
            }
            className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showConfirmPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
        {errors.confirmPassword && (
          <p
            id="register-confirm-password-error"
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {errors.confirmPassword}
          </p>
        )}
      </div>

      {/* মূল অ্যাকাউন্ট তৈরি বাটন */}
      <Button
        type="submit"
        disabled={isSubmitting || isGoogleSubmitting}
        className="mt-1 h-10 w-full bg-primary text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary-hover"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Creating Account...
          </>
        ) : (
          "Create Account"
        )}
      </Button>

      {/* ইমেইল ও গুগল সাইন-আপের মাঝখানে বিভাজক */}
      <div className="relative flex items-center py-0.5">
        <Separator className="flex-1" />
        <span className="px-3 text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Or
        </span>
        <Separator className="flex-1" />
      </div>

      {/* গুগল দিয়ে সাইন-আপ বাটন */}
      <Button
        type="button"
        variant="outline"
        disabled={isSubmitting || isGoogleSubmitting}
        onClick={handleGoogleSignUp}
        className={cn(
          "h-10 w-full gap-2.5 border-border bg-card text-sm font-medium text-foreground shadow-xs hover:bg-secondary"
        )}
      >
        {isGoogleSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Redirecting to Google...
          </>
        ) : (
          <>
            <GoogleIcon />
            Continue with Google
          </>
        )}
      </Button>

      {/* আগের অ্যাকাউন্ট থাকলে লগইন পেজে যাওয়ার লিংক */}
      <p className="pt-1 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary underline-offset-4 transition-colors hover:text-primary-hover hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  )
}
