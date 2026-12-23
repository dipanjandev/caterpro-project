"use client"

import { createContext, useContext, useMemo, type ReactNode } from "react"
import { RefreshCw, ShieldAlert } from "lucide-react"

import { useDashboardAuth } from "@/components/dashboard/DashboardAuthGuard"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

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
 * ম্যানেজার ড্যাশবোর্ডের সব পেজের জন্য একক লাইভ অ্যাক্টিভ/ইনঅ্যাক্টিভ স্ট্যাটাস কনটেক্সট।
 * আলাদা করে দ্বিতীয়বার `/api/v1/users/me` কল না করে DashboardAuthGuard-এর যাচাইকৃত
 * লাইভ প্রোফাইল থেকেই স্ট্যাটাস সরবরাহ করে (আর ডিঅ্যাক্টিভেটেড অ্যাকাউন্ট সরাসরি গার্ডেই ব্লক হয়)।
 */
export function ManagerStatusProvider({ children }: { children: ReactNode }) {
  const dashboardAuth = useDashboardAuth()

  const profile = dashboardAuth?.user ?? null
  const isCheckingStatus = dashboardAuth?.isRefreshing ?? false
  const statusVersion = dashboardAuth?.statusVersion ?? 0
  const refreshStatus = dashboardAuth?.refreshAuth

  // শুধু manager রোলের ইউজার ইনঅ্যাক্টিভ হলেই সতর্কবার্তা ও লক চালু হবে
  const isManagerInactive =
    profile !== null && profile.role === "manager" && !profile.isActive

  const contextValue = useMemo<ManagerStatusContextValue>(
    () => ({
      isManagerInactive,
      isCheckingStatus,
      statusVersion,
      refreshStatus: refreshStatus ?? (() => {}),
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
                onClick={contextValue.refreshStatus}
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
