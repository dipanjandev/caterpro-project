"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronDown, LayoutDashboard, LogOut, Menu } from "lucide-react"

import { BrandLogo } from "@/components/layout/BrandLogo"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

/**
 * সিস্টেমে থাকা তিনটি অনুমোদিত ইউজার রোল।
 * BetterAuth যুক্ত হলে এই টাইপ দিয়েই ড্যাশবোর্ড লিংক নির্ধারণ করা হবে।
 */
export type NavUserRole = "customer" | "manager" | "admin"

/**
 * ন্যাভবারে লগইন করা ইউজারের প্রয়োজনীয় তথ্য দেখানোর টাইপ।
 */
export interface NavUser {
  name: string
  email: string
  role: NavUserRole
}

interface NavBarProps {
  /** BetterAuth যুক্ত না হওয়া পর্যন্ত এটি খালি (null) থাকবে */
  user?: NavUser | null
  /** লগআউট বাটনে ক্লিক করলে এই ফাংশনটি কল হবে */
  onLogout?: () => void
}

interface NavLinkItem {
  label: string
  href: string
}

// পাবলিক ন্যাভবার লিংকগুলোর একক তালিকা (নতুন পেজ যোগ হলে এখানে আপডেট করলেই হবে)
const NAV_LINKS: readonly NavLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Packages", href: "/packages" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
]

/**
 * বর্তমান পেজটি সক্রিয় লিংকের সাথে মেলে কি না তা যাচাই করে।
 * হোম রুটের ("/") জন্য এক্স্যাক্ট ম্যাচ এবং বাকিগুলোর জন্য সাব-রুট ম্যাচ করা হয়।
 */
function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/"
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}

/**
 * ইউজারের নাম থেকে সংক্ষিপ্ত আদ্যক্ষর (যেমন: "Rahim Uddin" -> "RU") তৈরি করে।
 */
function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "U"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

/**
 * পাবলিক পেজগুলোর রেসপন্সিভ ও স্টিকি ন্যাভবার।
 * পুরো ন্যাভবারটি ইন্টারঅ্যাক্টিভ হওয়ায় (অ্যাকটিভ লিংক, ড্রপডাউন, মোবাইল Sheet)
 * অযথা ছোট ছোট ফাইলে না ভেঙে একসাথে পরিষ্কারভাবে এখানে রাখা হয়েছে।
 */
export function NavBar({ user = null, onLogout }: NavBarProps) {
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // ইউজারের রোল অনুযায়ী তার নিজস্ব ড্যাশবোর্ড রুট ঠিক করা হচ্ছে
  const dashboardHref = user ? `/dashboard/${user.role}` : "/dashboard/customer"

  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-card/95 backdrop-blur supports-backdrop-filter:bg-card/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* বাম পাশে ব্র্যান্ড লোগো */}
        <BrandLogo />

        {/* মাঝখানে ডেস্কটপ ন্যাভিগেশন লিংক */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((item) => {
            const active = isActiveRoute(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                {item.label}
                {/* সক্রিয় লিংকের নিচে সূক্ষ্ম Deep Maroon দাগ */}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3.5 -bottom-3.5 h-0.5 rounded-full bg-primary"
                  />
                )}
              </Link>
            )
          })}
        </nav>

        {/* ডান পাশে ডেস্কটপ Auth বা Profile ড্রপডাউন */}
        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    className="h-10 gap-2 rounded-lg border-border bg-card pr-2.5 pl-2 hover:bg-secondary"
                  />
                }
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
                  {getUserInitials(user.name)}
                </span>
                <span className="max-w-32 truncate text-sm font-medium text-foreground">
                  {user.name}
                </span>
                <ChevronDown className="size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex flex-col gap-0.5 py-2">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {user.name}
                    </span>
                    <span className="truncate text-xs font-normal text-muted-foreground">
                      {user.email}
                    </span>
                    <span className="mt-1 inline-flex w-fit rounded-md bg-accent px-1.5 py-0.5 text-[11px] font-medium text-primary capitalize">
                      {user.role}
                    </span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    render={
                      <Link href={dashboardHref} className="cursor-pointer" />
                    }
                  >
                    <LayoutDashboard className="size-4" />
                    Dashboard
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={onLogout}
                  className="cursor-pointer"
                >
                  <LogOut className="size-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "h-9 px-4 text-sm font-medium text-foreground hover:bg-secondary"
                )}
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-9 px-4 text-sm font-medium shadow-sm hover:bg-primary-hover"
                )}
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* মোবাইলের জন্য shadcn/ui Sheet মেনু */}
        <div className="md:hidden">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Open navigation menu"
                  className="size-9 rounded-lg"
                />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent
              side="right"
              className="flex w-[82vw] max-w-xs flex-col gap-0 p-0"
            >
              <SheetHeader className="px-5 pt-5 pb-4 text-left">
                <SheetTitle>
                  <BrandLogo onClick={closeMobileMenu} />
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Wedding, corporate &amp; private events
                </SheetDescription>
              </SheetHeader>

              <Separator />

              {/* মোবাইল ন্যাভ লিংক তালিকা */}
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-1 px-3 py-4"
              >
                {NAV_LINKS.map((item) => {
                  const active = isActiveRoute(pathname, item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMobileMenu}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-accent text-primary"
                          : "text-foreground hover:bg-secondary"
                      )}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </nav>

              <div className="mt-auto">
                <Separator />
                {/* মোবাইল Auth / Profile অ্যাকশন */}
                <div className="flex flex-col gap-2.5 p-4">
                  {user ? (
                    <>
                      <div className="flex items-center gap-3 rounded-lg bg-secondary/70 p-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
                          {getUserInitials(user.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {user.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={dashboardHref}
                        onClick={closeMobileMenu}
                        className={cn(
                          buttonVariants({ variant: "default" }),
                          "h-10 w-full justify-center gap-2 hover:bg-primary-hover"
                        )}
                      >
                        <LayoutDashboard className="size-4" />
                        Dashboard
                      </Link>
                      <Button
                        variant="outline"
                        onClick={() => {
                          closeMobileMenu()
                          onLogout?.()
                        }}
                        className="h-10 w-full justify-center gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <LogOut className="size-4" />
                        Logout
                      </Button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        onClick={closeMobileMenu}
                        className={cn(
                          buttonVariants({ variant: "outline" }),
                          "h-10 w-full justify-center"
                        )}
                      >
                        Sign In
                      </Link>
                      <Link
                        href="/register"
                        onClick={closeMobileMenu}
                        className={cn(
                          buttonVariants({ variant: "default" }),
                          "h-10 w-full justify-center shadow-sm hover:bg-primary-hover"
                        )}
                      >
                        Get Started
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
