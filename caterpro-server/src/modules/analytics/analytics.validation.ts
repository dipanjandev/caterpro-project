import { z } from "zod";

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
 * GET /api/v1/analytics/manager কুয়েরি ভ্যালিডেশন স্কিমা।
 */
export const managerAnalyticsQuerySchema = z.object({
  months: monthsQueryField,
});

/**
 * GET /api/v1/analytics/admin কুয়েরি ভ্যালিডেশন স্কিমা।
 */
export const adminAnalyticsQuerySchema = z.object({
  months: monthsQueryField,
});

export type ManagerAnalyticsQueryInput = z.infer<
  typeof managerAnalyticsQuerySchema
>;
export type AdminAnalyticsQueryInput = z.infer<
  typeof adminAnalyticsQuerySchema
>;
