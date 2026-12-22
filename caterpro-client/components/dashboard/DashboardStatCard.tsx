import type { LucideIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface DashboardStatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  tone?: "primary" | "gold" | "neutral" | "danger"
}

const TONE_STYLES: Record<
  NonNullable<DashboardStatCardProps["tone"]>,
  string
> = {
  primary: "bg-accent text-primary",
  gold: "bg-amber-50 text-amber-800 border border-amber-200/70",
  neutral: "bg-muted text-foreground",
  danger: "bg-rose-50 text-rose-700 border border-rose-200/70",
}

/**
 * তিনটি ড্যাশবোর্ড ওভারভিউ পেজে শেয়ার্ড KPI পরিসংখ্যান কার্ড।
 * `DESIGN.md`-এর Light Mode ও 60-30-10 কালার রুল অনুসরণ করে তৈরি।
 */
export function DashboardStatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "primary",
}: DashboardStatCardProps) {
  return (
    <Card className="rounded-xl border-border/80 bg-card shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {title}
          </p>
          <p className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {value}
          </p>
          {subtitle ? (
            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            TONE_STYLES[tone]
          )}
        >
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
      </CardContent>
    </Card>
  )
}
