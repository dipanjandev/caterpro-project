import type { BookingStatus, PaymentStatus } from "@/types/booking.types"

/**
 * পেমেন্ট রেকর্ডের অনুমোদিত স্ট্যাটাস টাইপ (ব্যাকএন্ড payment.model.ts-এর সাথে মিলিয়ে রাখা)।
 */
export type PaymentRecordStatus = "Pending" | "Paid" | "Failed" | "Refunded"

/**
 * POST /api/v1/payments/initiate API-এর সফল রেসপন্স ডেটা টাইপ।
 */
export interface InitiatePaymentData {
  paymentUrl: string
  sessionId: string
  transactionId: string
}

/**
 * পেমেন্ট রেসপন্সে populate হয়ে আসা কাস্টমার সারসংক্ষেপ টাইপ।
 */
export interface PaymentCustomerSummary {
  _id: string
  name: string
  email: string
  phone?: string
  image?: string
}

/**
 * পেমেন্ট রেসপন্সে populate হয়ে আসা ম্যানেজার সারসংক্ষেপ টাইপ।
 */
export interface PaymentManagerSummary extends PaymentCustomerSummary {
  businessName?: string
}

/**
 * পেমেন্ট রেসপন্সে populate হয়ে আসা বুকিং সারসংক্ষেপ টাইপ।
 */
export interface PaymentBookingSummary {
  _id: string
  eventType: string
  eventDate: string
  location: string
  guestCount: number
  bookingStatus: BookingStatus
  paymentStatus: PaymentStatus
  packageSnapshot: {
    name: string
  }
}

/**
 * পেমেন্ট ভেরিফিকেশন ও লিস্ট API থেকে প্রাপ্ত পূর্ণ পেমেন্ট রেকর্ডের টাইপ।
 */
export interface PaymentRecord {
  _id: string
  bookingId: PaymentBookingSummary
  customerId: PaymentCustomerSummary
  managerId: PaymentManagerSummary
  transactionId: string
  amount: number
  method: "stripe"
  status: PaymentRecordStatus
  gatewayResponse?: Record<string, unknown>
  paidAt?: string
  createdAt?: string
  updatedAt?: string
}
