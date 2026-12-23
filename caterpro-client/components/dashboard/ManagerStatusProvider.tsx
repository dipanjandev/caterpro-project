"use client"

import { authFetch } from "@/lib/api-auth"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { RefreshCw, ShieldAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { ApiResponse } from "@/types/api.types"
import type { UserProfile } from "@/types/user.types"

// ব্যাকএন্ড API বেস URL (পাবলিক পরিবেশ ভেরিয়েবল থেকে নেওয়া হয়)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

interface ManagerStatusContextValue {
  isManagerInactive: boolean
  isCheckingStatus: boolean
  statusVersion: number
  refreshStatus: () => void
}

const ManagerStatusContext = createContext<ManagerStatusContextValue | null>(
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
 * লগইন করা ম্যানেজারের সর্বশেষ প্রোফাইল ও isActive স্ট্যাটাস ব্যাকএন্ড থেকে আনে।
 */
async function requestManagerStatus(
  userId: string,
  signal?: AbortSignal
): Promise<UserProfile | null> {
  const response = await authFetch(
    `${API_BASE_URL}/api/v1/users/me`,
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
 * ম্যানেজার ড্যাশবোর্ডের সব পেজের জন্য একক লাইভ অ্যাক্টিভ/ইনঅ্যাক্টিভ স্ট্যাটাস কনটেক্সট।
 * ম্যানেজার ইনঅ্যাক্টিভ হলে প্রতিটি `/dashboard/manager/*` পেজের উপরে একটি পরিষ্কার
 * সতর্কবার্তা দেখায় এবং নিচের কম্পোনেন্টগুলোর সাথে রিফ্রেশ স্ট্যাটাস সিঙ্ক রাখে।
 */
export function ManagerStatusProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const userId = session?.user?.id ?? null

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isCheckingStatus, setIsCheckingStatus] = useState<boolean>(false)
  const [statusVersion, setStatusVersion] = useState<number>(0)

  // সেশন তৈরি হলে বা রিফ্রেশ করলে ব্যাকএন্ড থেকে সর্বশেষ রোল ও isActive মান আনা হয়
  useEffect(() => {
    if (isSessionPending) {
      return
    }

    if (!userId) {
      const frameId = requestAnimationFrame(() => {
        setProfile(null)
        setIsCheckingStatus(false)
      })
      return () => cancelAnimationFrame(frameId)
    }

    const controller = new AbortController()
    const frameId = requestAnimationFrame(() => {
      if (!controller.signal.aborted) {
        setIsCheckingStatus(true)
      }
    })

    requestManagerStatus(userId, controller.signal)
      .then((loadedProfile) => {
        if (!controller.signal.aborted) {
          setProfile(loadedProfile)
        }
      })
      .catch(() => {
        // স্ট্যাটাস লোড ব্যর্থ হলে পেজ রেন্ডারে অপ্রয়োজনীয় বাধা দেওয়া হয় না
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsCheckingStatus(false)
        }
      })

    return () => {
      cancelAnimationFrame(frameId)
      controller.abort()
    }
  }, [isSessionPending, userId, statusVersion])

  // শুধু manager রোলের ইউজার ইনঅ্যাক্টিভ হলেই সতর্কবার্তা ও লক চালু হবে
  const isManagerInactive =
    profile !== null && profile.role === "manager" && !profile.isActive

  // ম্যানুয়ালি স্ট্যাটাস রিফ্রেশ করলে নিচের চাইল্ড কম্পোনেন্টগুলোও নতুন ডেটা আনতে পারে
  const refreshStatus = useCallback(() => {
    setStatusVersion((prev) => prev + 1)
  }, [])

  const contextValue = useMemo<ManagerStatusContextValue>(
    () => ({
      isManagerInactive,
      isCheckingStatus,
      statusVersion,
      refreshStatus,
    }),
    [isManagerInactive, isCheckingStatus, statusVersion, refreshStatus]
  )

  return (
    <ManagerStatusContext.Provider value={contextValue}>
      <div className="space-y-6">
        {isManagerInactive ? (
          <Card
            role="alert"
            className="mx-auto max-w-6xl rounded-xl border-amber-300 bg-amber-50/90 shadow-sm"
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
                    Your manager account is currently inactive. Your packages
                    are hidden from customers, and business actions (managing
                    packages or updating business details) are paused. You can
                    still edit your personal profile details or browse and book
                    other catering packages as a customer. Please contact an
                    administrator to reactivate your account.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={refreshStatus}
                disabled={isCheckingStatus}
                className="shrink-0 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
              >
                <RefreshCw
                  className={cn("size-3.5", isCheckingStatus && "animate-spin")}
                />
                Refresh Status
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {children}
      </div>
    </ManagerStatusContext.Provider>
  )
}

/**
 * ম্যানেজার ড্যাশবোর্ডের চাইল্ড কম্পোনেন্টে স্ট্যাটাস পড়ার হুক।
 * ম্যানেজার লেআউটের বাইরে (যেমন customer প্রোফাইলে) ব্যবহার করলে নিরাপদভাবে null ফেরত দেয়।
 */
export function useManagerStatus(): ManagerStatusContextValue | null {
  return useContext(ManagerStatusContext)
}
