import { z } from "zod";
import { PAYMENT_RECORD_STATUSES } from "./payment.model.js";

// MongoDB-এর ২৪ অক্ষরের বৈধ ObjectId স্ট্রিং যাচাইয়ের রেজেক্স
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

/**
 * MongoDB ObjectId স্ট্রিং ভ্যালিডেশন স্কিমা।
 */
const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, "Invalid MongoDB ObjectId format.");

/**
 * খালি কুয়েরি স্ট্রিং (?status=) এলে সেটি undefined-এ রূপান্তর করে।
 */
function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

/**
 * GET /api/v1/payments/:id রুটের প্যারামিটার ভ্যালিডেশন।
 */
export const paymentIdParamSchema = z.object({
  id: objectIdSchema,
});

/**
 * POST /api/v1/payments/initiate ইনপুট স্কিমা।
 * নিরাপত্তা: এখানে কোনো amount বা price গ্রহণ করা হয় না; সার্ভার DB থেকে totalAmount নেয়।
 */
export const initiatePaymentSchema = z.object({
  bookingId: objectIdSchema,
});

/**
 * POST /api/v1/payments/verify ইনপুট স্কিমা:
 * Stripe Checkout থেকে ফেরত আসা sessionId দিয়ে সার্ভার-সাইডে পেমেন্ট যাচাই করা হয়।
 */
export const verifyPaymentSchema = z.object({
  sessionId: z.string().trim().min(1, "Stripe session ID is required."),
  transactionId: z.string().trim().min(1).optional(),
});

// পেমেন্ট তালিকার শেয়ার্ড ফিল্টার ও পেজিনেশন ফিল্ড
const listPaymentsQueryShape = {
  status: z.preprocess(
    emptyStringToUndefined,
    z.enum(PAYMENT_RECORD_STATUSES).optional(),
  ),
  page: z.preprocess(
    emptyStringToUndefined,
    z.coerce
      .number({ error: "page must be a valid number." })
      .int("page must be a whole number.")
      .min(1, "page must be at least 1.")
      .default(1),
  ),
  limit: z.preprocess(
    emptyStringToUndefined,
    z.coerce
      .number({ error: "limit must be a valid number." })
      .int("limit must be a whole number.")
      .min(1, "limit must be at least 1.")
      .max(50, "limit cannot exceed 50.")
      .default(10),
  ),
};

/**
 * GET /api/v1/payments/my কুয়েরি ভ্যালিডেশন।
 */
export const customerPaymentsQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে customerId কুয়েরি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  customerId: objectIdSchema,
  ...listPaymentsQueryShape,
});

/**
 * GET /api/v1/payments/manager কুয়েরি ভ্যালিডেশন।
 */
export const managerPaymentsQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে managerId কুয়েরি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  managerId: objectIdSchema,
  ...listPaymentsQueryShape,
});

/**
 * GET /api/v1/payments (Admin) কুয়েরি ভ্যালিডেশন।
 */
export const adminPaymentsQuerySchema = z.object({
  ...listPaymentsQueryShape,
});

export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type CustomerPaymentsQueryInput = z.infer<
  typeof customerPaymentsQuerySchema
>;
export type ManagerPaymentsQueryInput = z.infer<
  typeof managerPaymentsQuerySchema
>;
export type AdminPaymentsQueryInput = z.infer<typeof adminPaymentsQuerySchema>;
