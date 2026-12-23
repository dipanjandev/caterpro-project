"use client"

import { type SubmitEvent, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

interface LoginFormErrors {
  email?: string
  password?: string
}

// সাধারণ ইমেইল ফরম্যাট যাচাইয়ের রেজেক্স
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * লগইন ফর্মের ইনপুটগুলো যাচাই করে কোনো ত্রুটি থাকলে সেগুলোর মেসেজ রিটার্ন করে।
 */
function validateLoginFields(email: string, password: string): LoginFormErrors {
  const errors: LoginFormErrors = {}
  const trimmedEmail = email.trim()

  if (!trimmedEmail) {
    errors.email = "Please enter your email address."
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address."
  }

  if (!password) {
    errors.password = "Please enter your password."
  }

  return errors
}

/**
 * গুগল লগইন বাটনের জন্য অফিসিয়াল চার-রঙের ব্র্যান্ড আইকন।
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
 * ইন্টারঅ্যাক্টিভ লগইন ফর্ম (Client Component)।
 * পুরো লগইন পেজটিকে Server Component হিসেবে রেখে শুধু ফর্মের ইন্টারঅ্যাক্টিভ অংশটুকু
 * (ইমেইল/পাসওয়ার্ড স্টেট, ভ্যালিডেশন, পাসওয়ার্ড শো/হাইড, BetterAuth সাইন-ইন) এখানে আলাদা করা হয়েছে।
 */
export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false)
  const [errors, setErrors] = useState<LoginFormErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)

  // ফর্ম সাবমিট হলে ক্লায়েন্ট-সাইড ভ্যালিডেশন শেষে BetterAuth দিয়ে সাইন-ইন করা হচ্ছে
  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setServerError(null)

    const validationErrors = validateLoginFields(email, password)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setIsSubmitting(true)

    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
      })

      if (error) {
        setServerError(
          error.message || "Invalid email or password. Please try again."
        )
        return
      }

      // সফলভাবে সাইন-ইন হলে হোম পেজে রিডাইরেক্ট করে সার্ভার ডাটা রিফ্রেশ করা হচ্ছে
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
   * BetterAuth-এর মাধ্যমে Google OAuth সাইন-ইন শুরু করে।
   * সেশন সেট হওয়ার পর ফ্রন্টএন্ডের মূল URL-এ (`window.location.origin`) ফিরিয়ে আনে।
   */
  const handleGoogleSignIn = async () => {
    if (isSubmitting || isGoogleSubmitting) return
    setErrors({})
    setServerError(null)
    setIsGoogleSubmitting(true)

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/`,
        // OAuth এরর হলে বা ইউজার Cancel করলে ব্যাকএন্ডে না গিয়ে ফ্রন্টএন্ডের লগইন পেজে ফিরিয়ে আনবে
        errorCallbackURL: `${window.location.origin}/login`,
      })

      if (error) {
        setServerError(
          error.message || "Google sign-in could not be started. Please try again."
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
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {/* সার্ভার থেকে আসা লগইন ত্রুটির বার্তা */}
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-xs leading-relaxed text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      {/* ইমেইল ইনপুট ফিল্ড */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="login-email" className="text-foreground">
          Email Address
        </Label>
        <div className="relative">
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="login-email"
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
            aria-describedby={errors.email ? "login-email-error" : undefined}
            className="h-10 bg-card pr-3 pl-9"
          />
        </div>
        {errors.email && (
          <p
            id="login-email-error"
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {errors.email}
          </p>
        )}
      </div>

      {/* পাসওয়ার্ড ইনপুট ফিল্ড এবং শো/হাইড টগল */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="login-password" className="text-foreground">
          Password
        </Label>
        <div className="relative">
          <Lock
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }))
              }
            }}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? "login-password-error" : undefined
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
            id="login-password-error"
            role="alert"
            className="text-xs font-medium text-destructive"
          >
            {errors.password}
          </p>
        )}
      </div>

      {/* মূল সাইন-ইন বাটন */}
      <Button
        type="submit"
        disabled={isSubmitting || isGoogleSubmitting}
        className="mt-1 h-10 w-full bg-primary text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary-hover"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Signing In...
          </>
        ) : (
          "Sign In"
        )}
      </Button>

      {/* ইমেইল ও গুগল লগইনের মাঝখানে বিভাজক */}
      <div className="relative flex items-center py-0.5">
        <Separator className="flex-1" />
        <span className="px-3 text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Or
        </span>
        <Separator className="flex-1" />
      </div>

      {/* গুগল দিয়ে লগইন বাটন */}
      <Button
        type="button"
        variant="outline"
        disabled={isSubmitting || isGoogleSubmitting}
        onClick={handleGoogleSignIn}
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

      {/* নতুন অ্যাকাউন্ট তৈরির লিংক */}
      <p className="pt-1 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary underline-offset-4 transition-colors hover:text-primary-hover hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  )
}
