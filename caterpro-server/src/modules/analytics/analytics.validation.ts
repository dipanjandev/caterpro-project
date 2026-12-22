import { z } from "zod";

// MongoDB-এর ২৪ অক্ষরের বৈধ ObjectId স্ট্রিং যাচাইয়ের রেজেক্স
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

/**
 * MongoDB ObjectId স্ট্রিং ভ্যালিডেশন স্কিমা:
 * ভুল আইডি ফরম্যাট পাঠালে আগেই পরিষ্কার 400 ভ্যালিডেশন এরর রিটার্ন করে।
 */
const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, "Invalid MongoDB ObjectId format.");

/**
 * খালি কুয়েরি স্ট্রিং (?months=) এলে সেটি undefined-এ রূপান্তর করে,
 * যাতে Zod ডিফল্ট মান ব্যবহার করতে পারে।
 */
function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

/**
 * মাসিক ট্রেন্ড চার্টের সময়সীমা (১ থেকে ১২ মাস, ডিফল্ট ৬ মাস) যাচাইয়ের শেয়ার্ড স্কিমা।
 */
const monthsQueryField = z.preprocess(
  emptyStringToUndefined,
  z.coerce
    .number({ error: "months must be a valid number." })
    .int("months must be a whole number.")
    .min(1, "months must be at least 1.")
    .max(12, "months cannot exceed 12.")
    .default(6),
);

/**
 * GET /api/v1/analytics/customer কুয়েরি ভ্যালিডেশন স্কিমা।
 */
export const customerAnalyticsQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে customerId কুয়েরি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  customerId: objectIdSchema,
});

/**
 * GET /api/v1/analytics/manager কুয়েরি ভ্যালিডেশন স্কিমা।
 */
export const managerAnalyticsQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে managerId কুয়েরি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  managerId: objectIdSchema,
  months: monthsQueryField,
});

/**
 * GET /api/v1/analytics/admin কুয়েরি ভ্যালিডেশন স্কিমা।
 */
export const adminAnalyticsQuerySchema = z.object({
  months: monthsQueryField,
});

export type CustomerAnalyticsQueryInput = z.infer<
  typeof customerAnalyticsQuerySchema
>;
export type ManagerAnalyticsQueryInput = z.infer<
  typeof managerAnalyticsQuerySchema
>;
export type AdminAnalyticsQueryInput = z.infer<
  typeof adminAnalyticsQuerySchema
>;
