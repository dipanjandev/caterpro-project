import Link from "next/link"
import { UtensilsCrossed } from "lucide-react"

import { BrandLogo } from "@/components/layout/BrandLogo"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"

interface DashboardShellProps {
  children: React.ReactNode
}

/**
 * সব ড্যাশবোর্ড পেজের (`/dashboard/...`) মূল রেসপন্সিভ শেল।
 * এখানে `variant="inset"` (সাদা সাইডবার + Soft Ivory ইনসেট কন্টেন্ট কার্ড) এবং
 * `collapsible="icon"` (ডেস্কটপে আইকন-আকারে ছোট করার সুবিধা) একসাথে ব্যবহার করা হয়েছে।
 * মোবাইলে shadcn `Sidebar` নিজে থেকেই এটিকে `Sheet` ড্রয়ারে রূপান্তর করে দেয়।
 * আপাতত সাইডবারে শুধু Packages পেজের মিনিমাল লিংক রাখা হয়েছে; বাকি রোলভিত্তিক মেনু ও ফুটার পরে যুক্ত করা হবে।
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

          {/* আপাতত ম্যানেজারের Packages পেজে যাওয়ার জন্য একটি মিনিমাল লিংক রাখা হয়েছে;
              বাকি রোলভিত্তিক মেনু আইটেমগুলো পরের ধাপে যুক্ত করা হবে */}
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      tooltip="Packages"
                      render={<Link href="/dashboard/manager/packages" />}
                    >
                      <UtensilsCrossed />
                      <span>Packages</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          {/* ভবিষ্যতের ইউজার প্রোফাইল / সাইন-আউট অ্যাকশনের জন্য সংরক্ষিত খালি ফুটার */}
          <SidebarFooter />

          {/* ডেস্কটপে সাইডবারের কিনারায় ক্লিক করেও ছোট-বড় করার রেল */}
          <SidebarRail />
        </Sidebar>

        {/* মূল ইনসেট কন্টেন্ট এরিয়া (হালকা বর্ডার ও রাউন্ডেড কোণসহ) */}
        <SidebarInset className="overflow-x-clip border border-transparent md:border-border/80">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border/80 bg-card/80 px-4 backdrop-blur md:rounded-t-xl">
            <SidebarTrigger className="-ml-1 text-foreground" />
            <Separator
              orientation="vertical"
              className="mr-1 h-4 data-[orientation=vertical]:self-center"
            />
            <span className="font-heading text-base font-semibold text-foreground">
              Dashboard
            </span>
          </header>

          {/* প্রতিটি ড্যাশবোর্ড পেজের মূল কন্টেন্ট এখানে রেন্ডার হবে */}
          <div className="flex-1 p-4 sm:p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
