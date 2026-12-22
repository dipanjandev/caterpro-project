import type { BookingStatus, PaymentStatus } from "@/types/booking.types"

/**
 * বুকিং স্ট্যাটাস অনুযায়ী চার্টে ব্যবহারের জন্য প্রতিটি স্ট্যাটাসের সংখ্যা।
 */
export interface BookingStatusCount {
  status: BookingStatus
  count: number
}

/**
 * মাসিক আয় ও সফল লেনদেনের ডেটা পয়েন্ট (শূন্য মানসহ প্রতিটি মাস)।
 */
export interface MonthlyRevenuePoint {
  month: string
  label: string
  revenue: number
  paidTransactions: number
}

/**
 * অ্যাডমিন চার্টের মাসিক ট্রেন্ড ডেটা পয়েন্ট (আয়, বুকিং ও পেমেন্ট একসাথে)।
 */
export interface MonthlyTrendPoint extends MonthlyRevenuePoint {
  bookings: number
}

/**
 * জনপ্রিয়/শীর্ষ প্যাকেজের সারসংক্ষেপ আইটেম।
 */
export interface PopularPackageItem {
  packageId: string
  name: string
  image: string
  bookingCount: number
  totalGuests: number
  totalValue: number
}

/**
 * কাস্টমার ড্যাশবোর্ডের আসন্ন বা সাম্প্রতিক বুকিংয়ের সংক্ষিপ্ত প্রিভিউ আইটেম।
 */
export interface CustomerBookingPreview {
  _id: string
  packageName: string
  packageImage?: string
  eventType: string
  eventDate: string
  location: string
  guestCount: number
  totalAmount: number
  bookingStatus: BookingStatus
  paymentStatus: PaymentStatus
  createdAt?: string
}

/**
 * ম্যানেজার ড্যাশবোর্ডে পেমেন্ট বাকি থাকা সম্পন্ন ইভেন্টের আইটেম।
 */
export interface AwaitingPaymentBookingItem {
  _id: string
  packageName: string
  eventType: string
  eventDate: string
  totalAmount: number
  paymentStatus: PaymentStatus
}

/**
 * GET /api/v1/analytics/customer রেসপন্স ডেটা টাইপ।
 */
export interface CustomerAnalyticsData {
  summary: {
    totalBookings: number
    activeBookings: number
    completedBookings: number
    cancelledOrRejectedBookings: number
    totalSpent: number
    paidTransactions: number
    awaitingPaymentCount: number
    awaitingPaymentAmount: number
  }
  statusDistribution: BookingStatusCount[]
  upcomingBookings: CustomerBookingPreview[]
  recentBookings: CustomerBookingPreview[]
}

/**
 * GET /api/v1/analytics/manager রেসপন্স ডেটা টাইপ।
 */
export interface ManagerAnalyticsData {
  summary: {
    totalRevenue: number
    paidTransactions: number
    totalBookings: number
    pendingRequests: number
    activeEvents: number
    completedEvents: number
    awaitingPaymentCount: number
    awaitingPaymentAmount: number
    totalPackages: number
    activePackages: number
    archivedPackages: number
    featuredPackages: number
  }
  statusDistribution: BookingStatusCount[]
  monthlyRevenue: MonthlyRevenuePoint[]
  popularPackages: PopularPackageItem[]
  awaitingPaymentBookings: AwaitingPaymentBookingItem[]
}

/**
 * GET /api/v1/analytics/admin রেসপন্স ডেটা টাইপ।
 */
export interface AdminAnalyticsData {
  summary: {
    totalRevenue: number
    paidTransactions: number
    totalBookings: number
    pendingBookings: number
    activeBookings: number
    completedBookings: number
    flaggedBookings: number
    awaitingPaymentCount: number
    awaitingPaymentAmount: number
    totalCustomers: number
    activeCustomers: number
    totalManagers: number
    activeManagers: number
    totalAdmins: number
    totalPackages: number
    activePackages: number
    archivedPackages: number
    featuredPackages: number
    totalCategories: number
    activeCategories: number
  }
  statusDistribution: BookingStatusCount[]
  monthlyTrends: MonthlyTrendPoint[]
  topPackages: PopularPackageItem[]
}
