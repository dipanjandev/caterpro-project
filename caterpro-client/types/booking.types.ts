/**
 * বুকিং স্ট্যাটাসের শেয়ার্ড টাইপ (ব্যাকএন্ড booking.model.ts-এর সাথে মিলিয়ে রাখা)।
 */
export type BookingStatus =
  | "Pending"
  | "Confirmed"
  | "Preparation"
  | "In Progress"
  | "Completed"
  | "Rejected"
  | "Cancelled"

/**
 * পেমেন্ট স্ট্যাটাসের শেয়ার্ড টাইপ।
 */
export type PaymentStatus =
  | "Unpaid"
  | "Pending"
  | "Paid"
  | "Failed"
  | "Refunded"

/**
 * ম্যানেজারের প্রাথমিক সিদ্ধান্তের অনুমোদিত স্ট্যাটাস।
 */
export type ManagerDecisionStatus = "Confirmed" | "Rejected"

/**
 * ইভেন্ট অগ্রগতির অনুমোদিত ধাপসমূহ।
 */
export type ManagerProgressStatus = "Preparation" | "In Progress" | "Completed"

/**
 * অ্যাডমিন মডারেশনের মাধ্যমে সরাসরি বাতিল/প্রত্যাখ্যান করার স্ট্যাটাস।
 */
export type AdminModerationStatus = "Cancelled" | "Rejected"

/**
 * বুকিং স্ন্যাপশটের ভেতরের মেনু আইটেমের টাইপ।
 */
export interface BookingMenuItemSnapshot {
  name: string
  description?: string
  foodCategory: string
  image?: string
}

/**
 * বুকিংয়ের সময় হিমায়িত প্যাকেজ স্ন্যাপশটের টাইপ।
 */
export interface PackageSnapshot {
  name: string
  pricePerPerson: number
  image?: string
  menuItems: BookingMenuItemSnapshot[]
}

/**
 * বুকিং রেসপন্সে populate হয়ে আসা কাস্টমার সারসংক্ষেপ টাইপ।
 */
export interface BookingCustomerSummary {
  _id: string
  name: string
  email: string
  phone?: string
  image?: string
}

/**
 * বুকিং রেসপন্সে populate হয়ে আসা ম্যানেজার সারসংক্ষেপ টাইপ।
 */
export interface BookingManagerSummary {
  _id: string
  name: string
  email: string
  phone?: string
  image?: string
  businessName?: string
}

/**
 * বুকিং API রেসপন্স থেকে প্রাপ্ত পূর্ণ বুকিং ডকুমেন্টের টাইপ।
 */
export interface Booking {
  _id: string
  customerId: BookingCustomerSummary
  managerId: BookingManagerSummary
  packageId: string
  packageSnapshot: PackageSnapshot
  eventType: string
  eventDate: string
  location: string
  guestCount: number
  specialInstructions?: string
  totalAmount: number
  bookingStatus: BookingStatus
  paymentStatus: PaymentStatus
  isFlagged: boolean
  flagReason?: string
  adminNote?: string
  createdAt?: string
  updatedAt?: string
}
