"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  AlertCircle,
  Home,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
} from "lucide-react"

import { BrandLogo } from "@/components/layout/BrandLogo"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { authFetch } from "@/lib/api-auth"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { UserRole } from "@/types/auth.types"
import type { UserProfile } from "@/types/user.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

type GuardStatus =
  | "checking"
  | "verified"
  | "unauthenticated"
  | "deactivated"
  | "error"

interface GuardState {
  checkedUserId: string | null
  status: GuardStatus
  user: UserProfile | null
  message: string | null
}

interface DashboardAuthContextValue {
  user: UserProfile
  isRefreshing: boolean
  statusVersion: number
  refreshAuth: () => void
}

const DashboardAuthContext = createContext<DashboardAuthContextValue | null>(
  null
)

/**
 * JSON রেসপন্স নিরাপদভাবে পার্স করে, যাতে নন-JSON এররে UI ক্র্যাশ না করে।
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
 * বর্তমান ড্যাশবোর্ড রুট অনুযায়ী অনুমোদিত রোল তালিকা নির্ধারণ করে।
 * ব্যাকএন্ডের RBAC নিয়মের সাথে মিল রেখে ম্যানেজারকেও কাস্টমার বুকিং/প্রোফাইল রুটে অনুমতি দেওয়া হয়েছে।
 */
function getAllowedRolesForPath(pathname: string): readonly UserRole[] | null {
  if (
    pathname === "/dashboard/admin" ||
    pathname.startsWith("/dashboard/admin/")
  ) {
    return ["admin"]
  }

  if (
    pathname === "/dashboard/manager" ||
    pathname.startsWith("/dashboard/manager/")
  ) {
    return ["manager"]
  }

  if (
    pathname === "/dashboard/customer" ||
    pathname.startsWith("/dashboard/customer/")
  ) {
    return ["customer", "manager"]
  }

  return null
}

/**
 * যাচাই চলাকালীন বা রিডাইরেক্টের সময় পরিষ্কার ও ব্র্যান্ড-সম্মত লোডিং স্ক্রিন দেখায়।
 * এতে অননুমোদিত ইউজার কখনোই ভুল রোলের সাইডবার বা পেজ শেল দেখতে পায় না।
 */
function DashboardGuardStatusScreen({
  label,
  sublabel,
}: {
  label: string
  sublabel: string
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="flex flex-col items-center gap-6 text-center">
        <BrandLogo />
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-5 py-3.5 shadow-xs">
          <Loader2
            className="size-4 shrink-0 animate-spin text-primary"
            aria-hidden="true"
          />
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">{label}</p>
            <p className="text-xs text-muted-foreground">{sublabel}</p>
          </div>
        </div>
      </div>
    </main>
  )
}

/**
 * সব ড্যাশবোর্ড রুটের (`/dashboard/*`) কেন্দ্রীয় অথেন্টিকেশন ও রোল গার্ড।
 * 1) লগইন না থাকলে `/login`-এ পাঠায়।
 * 2) ব্যাকএন্ডের `GET /api/v1/users/me` থেকে লাইভ `role` ও `isActive` যাচাই করে।
 * 3) অ্যাকাউন্ট ডিঅ্যাক্টিভেটেড হলে (`403`) সাইডবার ও ড্যাশবোর্ড ব্লক করে স্পষ্ট নোটিশ ও সাইন-আউট বাটন দেখায়।
 * 4) ইউজারের রোলের সাথে রুট না মিললে কোনো ভুল UI দেখানোর আগেই `/unauthorized`-এ রিডাইরেক্ট করে।
 */
export function DashboardAuthGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const sessionUserId = session?.user?.id ?? null

  const [guardState, setGuardState] = useState<GuardState>({
    checkedUserId: null,
    status: "checking",
    user: null,
    message: null,
  })
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [statusVersion, setStatusVersion] = useState<number>(0)
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false)

  // সক্রিয় ইউজারের সর্বশেষ যাচাইকৃত স্টেট মনে রাখা হচ্ছে যাতে রুট পরিবর্তনে ব্যাকগ্রাউন্ডে নীরবে যাচাই করা যায়
  const verifiedUserIdRef = useRef<string | null>(null)

  const refreshAuth = useCallback(() => {
    setStatusVersion((prev) => prev + 1)
  }, [])

  // সেশন তৈরি হলে, রুট বদলালে বা রিফ্রেশ চাপলে ব্যাকএন্ড থেকে লাইভ রোল ও isActive যাচাই করা হচ্ছে
  useEffect(() => {
    if (isSessionPending) {
      return
    }

    if (!sessionUserId) {
      verifiedUserIdRef.current = null
      router.replace("/login")
      return
    }

    const controller = new AbortController()
    const isBackgroundCheck = verifiedUserIdRef.current === sessionUserId

    const frameId = requestAnimationFrame(() => {
      if (controller.signal.aborted) {
        return
      }
      if (isBackgroundCheck) {
        setIsRefreshing(true)
      } else {
        setGuardState({
          checkedUserId: sessionUserId,
          status: "checking",
          user: null,
          message: null,
        })
      }
    })

    async function verifyLiveAccount() {
      try {
        const response = await authFetch(`${API_BASE_URL}/api/v1/users/me`, {
          cache: "no-store",
          signal: controller.signal,
        })

        const payload = await safeParseJson<UserProfile>(response)

        if (controller.signal.aborted) {
          return
        }

        if (response.status === 401) {
          verifiedUserIdRef.current = null
          setGuardState({
            checkedUserId: sessionUserId,
            status: "unauthenticated",
            user: null,
            message: payload?.message ?? "Please sign in to continue.",
          })
          return
        }

        if (response.status === 403) {
          verifiedUserIdRef.current = null
          setGuardState({
            checkedUserId: sessionUserId,
            status: "deactivated",
            user: null,
            message:
              payload?.message ??
              "Your account has been deactivated. Please contact support.",
          })
          return
        }

        if (!response.ok || !payload?.success || !payload.data) {
          if (!isBackgroundCheck) {
            setGuardState({
              checkedUserId: sessionUserId,
              status: "error",
              user: null,
              message:
                payload?.message ??
                "Unable to verify your dashboard access. Please try again.",
            })
          }
          return
        }

        if (!payload.data.isActive) {
          verifiedUserIdRef.current = null
          setGuardState({
            checkedUserId: sessionUserId,
            status: "deactivated",
            user: null,
            message:
              "Your account has been deactivated. Please contact support.",
          })
          return
        }

        verifiedUserIdRef.current = sessionUserId
        setGuardState({
          checkedUserId: sessionUserId,
          status: "verified",
          user: payload.data,
          message: null,
        })
      } catch {
        if (controller.signal.aborted) {
          return
        }
        if (!isBackgroundCheck) {
          setGuardState({
            checkedUserId: sessionUserId,
            status: "error",
            user: null,
            message:
              "Unable to reach the server to verify your access. Please try again.",
          })
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsRefreshing(false)
        }
      }
    }

    void verifyLiveAccount()

    return () => {
      cancelAnimationFrame(frameId)
      controller.abort()
    }
  }, [isSessionPending, sessionUserId, pathname, statusVersion, router])

  // বর্তমান সেশনের সাথে guardState না মিললে নিরাপদভাবে "checking" ধরা হচ্ছে (অ্যাকাউন্ট সুইচ সুরক্ষা)
  const effectiveStatus: GuardStatus =
    isSessionPending || !sessionUserId
      ? "checking"
      : guardState.checkedUserId === sessionUserId
        ? guardState.status
        : "checking"

  const verifiedUser =
    effectiveStatus === "verified" && guardState.user ? guardState.user : null

  const isDashboardRoot = pathname === "/dashboard" || pathname === "/dashboard/"
  const allowedRoles = getAllowedRolesForPath(pathname)
  const isRoleMismatch =
    verifiedUser !== null &&
    allowedRoles !== null &&
    !allowedRoles.includes(verifiedUser.role)

  // টোকেন অবৈধ (401), `/dashboard` রুট, অথবা রোল অমিল হলে সাথে সাথে নিরাপদ রুটে রিডাইরেক্ট
  useEffect(() => {
    if (effectiveStatus === "unauthenticated") {
      router.replace("/login")
      return
    }

    if (!verifiedUser) {
      return
    }

    if (isDashboardRoot) {
      router.replace(`/dashboard/${verifiedUser.role}`)
      return
    }

    if (isRoleMismatch) {
      router.replace("/unauthorized")
    }
  }, [effectiveStatus, verifiedUser, isDashboardRoot, isRoleMismatch, router])

  /**
   * ডিঅ্যাক্টিভেটেড বা এরর স্ক্রিন থেকে ইউজারকে নিরাপদভাবে সাইন-আউট করে লগইন পেজে পাঠায়।
   */
  const handleSignOut = async () => {
    if (isSigningOut) {
      return
    }
    setIsSigningOut(true)
    try {
      await authClient.signOut()
      verifiedUserIdRef.current = null
      router.replace("/login")
      router.refresh()
    } finally {
      setIsSigningOut(false)
    }
  }

  const contextValue = useMemo<DashboardAuthContextValue | null>(() => {
    if (!verifiedUser) {
      return null
    }
    return {
      user: verifiedUser,
      isRefreshing,
      statusVersion,
      refreshAuth,
    }
  }, [verifiedUser, isRefreshing, statusVersion, refreshAuth])

  // সেশন না থাকলে লগইন রিডাইরেক্ট UI
  if (!isSessionPending && !sessionUserId) {
    return (
      <DashboardGuardStatusScreen
        label="Redirecting to sign in..."
        sublabel="Please log in to access your dashboard."
      />
    )
  }

  // সেশন বা ব্যাকএন্ড প্রোফাইল যাচাই চলাকালীন লোডিং স্ক্রিন
  if (effectiveStatus === "checking") {
    return (
      <DashboardGuardStatusScreen
        label="Verifying dashboard access..."
        sublabel="Checking your account role and status."
      />
    )
  }

  if (effectiveStatus === "unauthenticated") {
    return (
      <DashboardGuardStatusScreen
        label="Redirecting to sign in..."
        sublabel="Your session has expired. Please sign in again."
      />
    )
  }

  // অ্যাকাউন্ট ডিঅ্যাক্টিভেটেড হলে সাইডবার বা ব্রোকেন এরর কার্ডের বদলে পরিষ্কার সতর্কবার্তা ও সাইন-আউট স্ক্রিন
  if (effectiveStatus === "deactivated") {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-12 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-amber-500/10 blur-3xl"
        />

        <div className="relative z-10 flex w-full max-w-lg flex-col items-center gap-8">
          <BrandLogo />

          <Card
            role="alert"
            className="w-full rounded-xl bg-card py-0 shadow-sm ring-1 ring-amber-200"
          >
            <CardContent className="flex flex-col items-center px-6 py-10 text-center sm:px-10 sm:py-12">
              <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 ring-1 ring-amber-200">
                <ShieldAlert
                  className="size-8"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>

              <p className="text-xs font-semibold tracking-[0.2em] text-amber-800 uppercase">
                Account Inactive
              </p>
              <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Account Deactivated
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                {guardState.message ??
                  "Your account has been deactivated. Please contact support."}
              </p>

              <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Button
                  type="button"
                  onClick={handleSignOut}
                  disabled={isSigningOut}
                  className="h-10 gap-2 rounded-lg px-5 text-sm font-medium shadow-sm hover:bg-primary-hover"
                >
                  {isSigningOut ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="size-4" aria-hidden="true" />
                  )}
                  Sign Out
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={refreshAuth}
                  disabled={isRefreshing}
                  className="h-10 gap-2 rounded-lg px-5 text-sm font-medium hover:bg-secondary"
                >
                  <RefreshCw
                    className={cn("size-4", isRefreshing && "animate-spin")}
                    aria-hidden="true"
                  />
                  Check Again
                </Button>
              </div>

              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "mt-4 h-9 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                )}
              >
                <Home className="size-3.5" aria-hidden="true" />
                Back to Home
              </Link>
            </CardContent>
          </Card>
        </div>
      </main>
    )
  }

  // সার্ভার সাময়িকভাবে পাওয়া না গেলে ভুল সাইডবার না দেখিয়ে নিরাপদ Retry স্ক্রিন
  if (effectiveStatus === "error" || !verifiedUser || !contextValue) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 sm:px-6">
        <div className="flex w-full max-w-lg flex-col items-center gap-8">
          <BrandLogo />

          <Card
            role="alert"
            className="w-full rounded-xl bg-card py-0 shadow-sm ring-1 ring-border"
          >
            <CardContent className="flex flex-col items-center px-6 py-10 text-center sm:px-10">
              <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 ring-1 ring-rose-200">
                <AlertCircle className="size-7" aria-hidden="true" />
              </div>

              <h1 className="font-heading text-2xl font-bold text-foreground">
                Unable to Verify Access
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                {guardState.message ??
                  "Something went wrong while checking your account. Please try again."}
              </p>

              <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Button
                  type="button"
                  onClick={refreshAuth}
                  disabled={isRefreshing}
                  className="h-10 gap-2 rounded-lg px-5 text-sm font-medium"
                >
                  <RefreshCw
                    className={cn("size-4", isRefreshing && "animate-spin")}
                    aria-hidden="true"
                  />
                  Try Again
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSignOut}
                  disabled={isSigningOut}
                  className="h-10 gap-2 rounded-lg px-5 text-sm font-medium"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign Out
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    )
  }

  // `/dashboard` রুট বা অননুমোদিত রোল হলে চাইল্ড UI দেখানোর আগেই রিডাইরেক্ট স্ক্রিন
  if (isDashboardRoot) {
    return (
      <DashboardGuardStatusScreen
        label="Opening your dashboard..."
        sublabel="Redirecting to your role workspace."
      />
    )
  }

  if (isRoleMismatch) {
    return (
      <DashboardGuardStatusScreen
        label="Access denied"
        sublabel="Redirecting to the unauthorized page..."
      />
    )
  }

  return (
    <DashboardAuthContext.Provider value={contextValue}>
      {children}
    </DashboardAuthContext.Provider>
  )
}

/**
 * ড্যাশবোর্ডের চাইল্ড কম্পোনেন্টে যাচাইকৃত লাইভ ইউজার তথ্য পড়ার হুক।
 * DashboardAuthGuard-এর বাইরে ব্যবহার করলে নিরাপদভাবে null রিটার্ন করে।
 */
export function useDashboardAuth(): DashboardAuthContextValue | null {
  return useContext(DashboardAuthContext)
}
