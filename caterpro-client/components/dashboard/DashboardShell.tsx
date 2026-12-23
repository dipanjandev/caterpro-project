import Link from "next/link"
import { Home } from "lucide-react"

import { DashboardSidebarFooter } from "@/components/dashboard/DashboardSidebarFooter"
import { DashboardSidebarNav } from "@/components/dashboard/DashboardSidebarNav"
import { BrandLogo } from "@/components/layout/BrandLogo"
import { buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface DashboardShellProps {
  children: React.ReactNode
}

/**
 * সব ড্যাশবোর্ড পেজের (`/dashboard/...`) মূল রেসপন্সিভ শেল।
 * এখানে `variant="inset"` (সাদা সাইডবার + Soft Ivory ইনসেট কন্টেন্ট কার্ড) এবং
 * `collapsible="icon"` (ডেস্কটপে আইকন-আকারে ছোট করার সুবিধা) একসাথে ব্যবহার করা হয়েছে।
 * মোবাইলে shadcn `Sidebar` নিজে থেকেই এটিকে `Sheet` ড্রয়ারে রূপান্তর করে দেয়।
 * রোলভিত্তিক সাইডবার লিংকগুলো আলাদা `DashboardSidebarNav` Client Component থেকে রেন্ডার হয়।
 */
export function DashboardShell({ children }: DashboardShellProps) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <Sidebar variant="inset" collapsible="icon">
          {/* সাইডবারের শীর্ষে ব্র্যান্ড লোগো; হেডারের উচ্চতার সাথে মিল রেখে h-14 করা হয়েছে */}
          <SidebarHeader className="h-14 justify-center px-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0">
            <BrandLogo collapseToIcon />
          </SidebarHeader>

          <Separator className="bg-sidebar-border" />

          {/* রোলভিত্তিক নেভিগেশন মেনু (customer, manager, admin) */}
          <SidebarContent>
            <DashboardSidebarNav />
          </SidebarContent>

          <Separator className="bg-sidebar-border" />

          {/* যাচাইকৃত ইউজারের নাম/রোল ব্যাজ ও সরাসরি সাইন-আউট অ্যাকশন */}
          <SidebarFooter className="p-0">
            <DashboardSidebarFooter />
          </SidebarFooter>

          {/* ডেস্কটপে সাইডবারের কিনারায় ক্লিক করেও ছোট-বড় করার রেল */}
          <SidebarRail />
        </Sidebar>

        {/* মূল ইনসেট কন্টেন্ট এরিয়া (হালকা বর্ডার ও রাউন্ডেড কোণসহ) */}
        <SidebarInset className="overflow-x-clip border border-transparent md:border-border/80">
          <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-card/80 px-4 backdrop-blur md:rounded-t-xl">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="-ml-1 text-foreground" />
              <Separator
                orientation="vertical"
                className="mr-1 h-4 data-[orientation=vertical]:self-center"
              />
              <span className="font-heading text-base font-semibold text-foreground">
                Dashboard
              </span>
            </div>

            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-8 gap-1.5 rounded-lg px-3 text-xs font-medium text-foreground hover:bg-secondary"
              )}
            >
              <Home className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Back to Home</span>
            </Link>
          </header>

          {/* প্রতিটি ড্যাশবোর্ড পেজের মূল কন্টেন্ট এখানে রেন্ডার হবে */}
          <div className="flex-1 p-4 sm:p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
