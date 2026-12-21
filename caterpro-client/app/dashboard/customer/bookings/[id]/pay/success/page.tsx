import type { Metadata } from "next"

import { PaymentSuccessView } from "@/components/dashboard/PaymentSuccessView"

export const metadata: Metadata = {
  title: "Payment Verified — Customer Dashboard — CaterPro",
}

interface CustomerBookingPaymentSuccessPageProps {
  params: Promise<{
    id: string
  }>
  searchParams: Promise<{
    session_id?: string | string[]
    transaction_id?: string | string[]
  }>
}

/**
 * অ্যারে বা স্ট্রিং query param থেকে প্রথম মান নিরাপদভাবে বের করে।
 */
function getFirstParam(value?: string | string[]): string | undefined {
  if (typeof value === "string") {
    return value.trim() || undefined
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0].trim() || undefined
  }
  return undefined
}

/**
 * Stripe Checkout সফল রিটার্ন পেজ (`/dashboard/customer/bookings/[id]/pay/success`)।
 */
export default async function CustomerBookingPaymentSuccessPage({
  params,
  searchParams,
}: CustomerBookingPaymentSuccessPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams])

  const sessionId = getFirstParam(query.session_id)
  const transactionId = getFirstParam(query.transaction_id)

  return (
    <PaymentSuccessView
      bookingId={id}
      sessionId={sessionId}
      transactionId={transactionId}
    />
  )
}
