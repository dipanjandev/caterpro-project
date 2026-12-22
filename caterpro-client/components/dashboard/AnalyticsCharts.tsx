"use client"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { formatBdtAmount } from "@/components/bookings/BookingStatusBadge"
import type {
  BookingStatusCount,
  MonthlyRevenuePoint,
  MonthlyTrendPoint,
} from "@/types/analytics.types"
import type { BookingStatus } from "@/types/booking.types"

// প্রতিটি বুকিং স্ট্যাটাসের জন্য Light Mode বান্ধব ব্র্যান্ড কালার ম্যাপ
const STATUS_BAR_COLORS: Record<BookingStatus, string> = {
  Pending: "#b45309",
  Confirmed: "#0369a1",
  Preparation: "#7c3aed",
  "In Progress": "#881337",
  Completed: "#15803d",
  Rejected: "#e11d48",
  Cancelled: "#78716c",
}

interface TooltipPayloadItem {
  name?: string
  value?: number | string
  dataKey?: string
  color?: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string
}

/**
 * বড় BDT সংখ্যাকে Y-অক্ষের সংক্ষিপ্ত লেবেলে (যেমন ৳12k) রূপান্তর করে।
 */
function formatCompactBdt(value: number): string {
  if (value >= 100000) {
    return `৳${(value / 100000).toFixed(1)}L`
  }
  if (value >= 1000) {
    return `৳${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`
  }
  return `৳${value}`
}

/**
 * মাসিক আয়ের এরিয়া চার্টের কাস্টম টুলটিপ (টাইপ-সেফ, কোনো `any` নেই)।
 */
function RevenueTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null
  }

  const revenueItem = payload.find((item) => item.dataKey === "revenue")
  const bookingsItem = payload.find((item) => item.dataKey === "bookings")
  const txItem = payload.find((item) => item.dataKey === "paidTransactions")

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="mb-1.5 font-semibold text-foreground">{label}</p>
      {revenueItem ? (
        <p className="flex items-center justify-between gap-4 text-muted-foreground">
          <span>Revenue</span>
          <span className="font-semibold text-primary">
            {formatBdtAmount(Number(revenueItem.value ?? 0))}
          </span>
        </p>
      ) : null}
      {bookingsItem ? (
        <p className="flex items-center justify-between gap-4 text-muted-foreground">
          <span>Bookings</span>
          <span className="font-semibold text-amber-800">
            {Number(bookingsItem.value ?? 0)}
          </span>
        </p>
      ) : null}
      {txItem ? (
        <p className="flex items-center justify-between gap-4 text-muted-foreground">
          <span>Paid Tx</span>
          <span className="font-medium text-foreground">
            {Number(txItem.value ?? 0)}
          </span>
        </p>
      ) : null}
    </div>
  )
}

/**
 * বুকিং স্ট্যাটাস বার চার্টের কাস্টম টুলটিপ।
 */
function StatusTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null
  }

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-foreground">{label}</p>
      <p className="mt-0.5 text-muted-foreground">
        Bookings:{" "}
        <span className="font-semibold text-foreground">
          {Number(payload[0]?.value ?? 0)}
        </span>
      </p>
    </div>
  )
}

/**
 * ম্যানেজার ড্যাশবোর্ডের মাসিক আয়ের রেসপনসিভ এরিয়া চার্ট।
 */
export function MonthlyRevenueChart({ data }: { data: MonthlyRevenuePoint[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
        >
          <defs>
            <linearGradient
              id="caterproRevenueFill"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="5%" stopColor="#881337" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#881337" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#e7e5e4"
          />
          <XAxis
            dataKey="label"
            tick={{ fill: "#57534e", fontSize: 11 }}
            axisLine={{ stroke: "#e7e5e4" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatCompactBdt}
            tick={{ fill: "#57534e", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={58}
          />
          <Tooltip content={<RevenueTooltip />} />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#881337"
            strokeWidth={2.5}
            fill="url(#caterproRevenueFill)"
            activeDot={{ r: 5, fill: "#881337", stroke: "#ffffff" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের মাসিক আয় (এরিয়া) ও বুকিং সংখ্যা (বার/লাইন) ট্রেন্ড চার্ট।
 */
export function MonthlyRevenueTrendsChart({
  data,
}: {
  data: MonthlyTrendPoint[]
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
        >
          <defs>
            <linearGradient
              id="caterproAdminRevenueFill"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="5%" stopColor="#881337" stopOpacity={0.24} />
              <stop offset="95%" stopColor="#881337" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#e7e5e4"
          />
          <XAxis
            dataKey="label"
            tick={{ fill: "#57534e", fontSize: 11 }}
            axisLine={{ stroke: "#e7e5e4" }}
            tickLine={false}
          />
          <YAxis
            yAxisId="revenue"
            tickFormatter={formatCompactBdt}
            tick={{ fill: "#57534e", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={58}
          />
          <YAxis
            yAxisId="bookings"
            orientation="right"
            allowDecimals={false}
            tick={{ fill: "#92400e", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={34}
          />
          <Tooltip content={<RevenueTooltip />} />
          <Area
            yAxisId="revenue"
            type="monotone"
            dataKey="revenue"
            stroke="#881337"
            strokeWidth={2.5}
            fill="url(#caterproAdminRevenueFill)"
            activeDot={{ r: 5, fill: "#881337", stroke: "#ffffff" }}
          />
          <Area
            yAxisId="bookings"
            type="monotone"
            dataKey="bookings"
            stroke="#b45309"
            strokeWidth={2}
            fillOpacity={0}
            activeDot={{ r: 4, fill: "#b45309", stroke: "#ffffff" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/**
 * সব ৭টি বুকিং স্ট্যাটাসের বিতরণ দেখানোর অনুভূমিক বার চার্ট।
 * সব স্ট্যাটাস শূন্যসহ থাকায় কোনো লেবেল বাদ পড়ে না বা ওভারল্যাপ হয় না।
 */
export function BookingStatusBarChart({
  data,
}: {
  data: BookingStatusCount[]
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="#e7e5e4"
          />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fill: "#57534e", fontSize: 11 }}
            axisLine={{ stroke: "#e7e5e4" }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="status"
            tick={{ fill: "#1c1917", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={88}
          />
          <Tooltip content={<StatusTooltip />} />
          <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={24}>
            {data.map((entry) => (
              <Cell
                key={entry.status}
                fill={STATUS_BAR_COLORS[entry.status]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
