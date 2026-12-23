"use client"

import { useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Loader2, LogOut } from "lucide-react"

import { useDashboardAuth } from "@/components/dashboard/DashboardAuthGuard"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { UserRole } from "@/types/auth.types"

// প্রতিটি রোলের জন্য পরিষ্কার লেবেল ও হালকা ব্র্যান্ড-সম্মত ব্যাজ স্টাইল
const ROLE_BADGE_CONFIG: Record<
  UserRole,
  { label: string; className: string }
> = {
  customer: {
    label: "Customer",
    className: "bg-stone-100 text-stone-700 ring-stone-200",
  },
  manager: {
    label: "Manager",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  admin: {
    label: "Admin",
    className: "bg-primary/10 text-primary ring-primary/20",
  },
}

/**
 * ইউজারের নামের প্রথম অক্ষর বড় হাতের করে বের করে (ছবি না থাকলে অ্যাভাটার ফলব্যাক)।
 */
function getUserInitial(name: string): string {
  const trimmed = name.trim()
  if (trimmed.length === 0) {
    return "U"
  }
  return trimmed[0].toUpperCase()
}

/**
 * ড্যাশবোর্ড সাইডবার ফুটার (Client Component):
 * যাচাইকৃত ইউজারের নাম, ইমেইল, রোল ব্যাজ ও সরাসরি Sign Out বাটন দেখায়।
 * সাইডবার আইকন-আকারে (`collapsible="icon"`) ছোট করলেও কোনো কনটেন্ট ভেঙে না গিয়ে টুলটিপসহ দেখায়।
 */
export function DashboardSidebarFooter() {
  const router = useRouter()
  const dashboardAuth = useDashboardAuth()
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null)
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false)

  if (!dashboardAuth) {
    return null
  }

  const { user } = dashboardAuth
  const badge = ROLE_BADGE_CONFIG[user.role]
  const avatarUrl =
    user.image && user.image !== failedImageUrl ? user.image : null

  /**
   * ডাবল ক্লিক রোধ করে BetterAuth-এ সাইন-আউট করে এবং লগইন পেজে পাঠায়।
   */
  const handleSignOut = async () => {
    if (isSigningOut) {
      return
    }
    setIsSigningOut(true)
    try {
      const { error } = await authClient.signOut()
      if (error) {
        return
      }
      router.replace("/login")
      router.refresh()
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <div className="space-y-2 p-2">
      {/* ইউজার প্রোফাইল কার্ড: সাইডবার ছোট হলে শুধু অ্যাভাটার দেখায় */}
      <div className="flex items-center gap-2.5 rounded-lg border border-sidebar-border bg-background/70 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
        <div
          title={`${user.name} (${badge.label})`}
          className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-xs font-semibold text-primary ring-1 ring-primary/15"
        >
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={user.name}
              fill
              sizes="32px"
              className="object-cover"
              onError={() => setFailedImageUrl(avatarUrl)}
            />
          ) : (
            getUserInitial(user.name)
          )}
        </div>

        <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-xs font-semibold text-foreground">
              {user.name}
            </p>
            <span
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1",
                badge.className
              )}
            >
              {badge.label}
            </span>
          </div>
          <p className="truncate text-[11px] text-muted-foreground">
            {user.email}
          </p>
        </div>
      </div>

      {/* সরাসরি সাইন-আউট বাটন (আইকন-মোডে টুলটিপসহ দেখায়) */}
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip="Sign Out"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
            className="text-rose-700 hover:bg-rose-50 hover:text-rose-800 disabled:opacity-60"
          >
            {isSigningOut ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <LogOut aria-hidden="true" />
            )}
            <span>{isSigningOut ? "Signing out..." : "Sign Out"}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </div>
  )
}
