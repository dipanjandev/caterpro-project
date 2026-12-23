"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  ReceiptText,
  Store,
  UserCircle,
  UserCog,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react"

import { useDashboardAuth } from "@/components/dashboard/DashboardAuthGuard"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import type { UserRole } from "@/types/auth.types"

interface SidebarNavItem {
  label: string
  href: string
  icon: LucideIcon
}

// প্রতিটি রোলের ড্যাশবোর্ড সাইডবার মেনু ও হেডিং লেবেলের একক কনফিগারেশন
const ROLE_LABELS: Record<UserRole, string> = {
  customer: "Customer",
  manager: "Manager",
  admin: "Admin",
}

const ROLE_NAV_ITEMS: Record<UserRole, readonly SidebarNavItem[]> = {
  customer: [
    { label: "Overview", href: "/dashboard/customer", icon: LayoutDashboard },
    {
      label: "My Bookings",
      href: "/dashboard/customer/bookings",
      icon: ClipboardList,
    },
    {
      label: "Booking Progress",
      href: "/dashboard/customer/progress",
      icon: CalendarCheck,
    },
    {
      label: "Profile",
      href: "/dashboard/customer/profile",
      icon: UserCircle,
    },
  ],
  manager: [
    { label: "Overview", href: "/dashboard/manager", icon: LayoutDashboard },
    {
      label: "My Packages",
      href: "/dashboard/manager/packages",
      icon: UtensilsCrossed,
    },
    {
      label: "Booking Requests",
      href: "/dashboard/manager/bookings",
      icon: ClipboardList,
    },
    {
      label: "Event Progress",
      href: "/dashboard/manager/events",
      icon: CalendarCheck,
    },
    {
      label: "Payments",
      href: "/dashboard/manager/payments",
      icon: CreditCard,
    },
    {
      label: "Business Profile",
      href: "/dashboard/manager/profile",
      icon: Store,
    },
  ],
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    {
      label: "Managers",
      href: "/dashboard/admin/managers",
      icon: UserCog,
    },
    {
      label: "Customers",
      href: "/dashboard/admin/customers",
      icon: Users,
    },
    {
      label: "All Packages",
      href: "/dashboard/admin/packages",
      icon: UtensilsCrossed,
    },
    {
      label: "Categories",
      href: "/dashboard/admin/categories",
      icon: FolderKanban,
    },
    {
      label: "Bookings",
      href: "/dashboard/admin/bookings",
      icon: ClipboardList,
    },
    {
      label: "Transactions",
      href: "/dashboard/admin/transactions",
      icon: ReceiptText,
    },
  ],
}

/**
 * সাইডবার আইটেমটি বর্তমান পেজের সাথে মেলে কি না তা যাচাই করে।
 * Overview রুটগুলোর জন্য এক্স্যাক্ট ম্যাচ এবং বাকিগুলোর জন্য সাব-রুট ম্যাচ ব্যবহার করা হয়।
 */
function isItemActive(pathname: string, href: string, role: UserRole): boolean {
  const roleRoot = `/dashboard/${role}`
  if (href === roleRoot) {
    return pathname === roleRoot
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}

/**
 * ড্যাশবোর্ড সাইডবারের রোলভিত্তিক নেভিগেশন তালিকা।
 * URL পাথের বদলে DashboardAuthGuard থেকে পাওয়া ব্যাকএন্ড-যাচাইকৃত রোল ব্যবহার করে,
 * যাতে কোনো ইউজার ভুল রোলের URL-এ গেলেও সেই রোলের মেনু দেখতে না পায়।
 * DashboardShell-কে Server Component রাখার জন্য শুধু এই ইন্টারঅ্যাক্টিভ অংশটি Client Component করা হয়েছে।
 */
export function DashboardSidebarNav() {
  const pathname = usePathname()
  const dashboardAuth = useDashboardAuth()

  if (!dashboardAuth) {
    return null
  }

  const role = dashboardAuth.user.role
  const items = ROLE_NAV_ITEMS[role]

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{ROLE_LABELS[role]} Menu</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const Icon = item.icon
            const active = isItemActive(pathname, item.href, role)

            return (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  isActive={active}
                  tooltip={item.label}
                  render={<Link href={item.href} />}
                >
                  <Icon />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
