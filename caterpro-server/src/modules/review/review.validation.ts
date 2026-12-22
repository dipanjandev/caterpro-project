import { z } from "zod";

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
 * খালি কুয়েরি স্ট্রিং (?limit=) এলে সেটি undefined-এ রূপান্তর করে।
 */
function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

/**
 * POST /api/v1/reviews ইনপুট ভ্যালিডেশন স্কিমা।
 * নিরাপত্তার জন্য packageId ক্লায়েন্ট থেকে নেওয়া হয় না; সার্ভার বুকিং ডকুমেন্ট থেকেই সেটি নেয়।
 */
export const createReviewSchema = z.object({
  bookingId: objectIdSchema,
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে customerId রিকোয়েস্ট বডি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  customerId: objectIdSchema,
  rating: z
    .number({ error: "Rating must be a valid number." })
    .int("Rating must be a whole number.")
    .min(1, "Rating must be at least 1.")
    .max(5, "Rating cannot exceed 5."),
  comment: z
    .string()
    .trim()
    .min(5, "Review comment must be at least 5 characters long.")
    .max(1000, "Review comment cannot exceed 1000 characters."),
});

/**
 * GET /api/v1/reviews/package/:packageId রুটের প্যারামিটার ভ্যালিডেশন।
 */
export const packageIdParamSchema = z.object({
  packageId: objectIdSchema,
});

/**
 * GET /api/v1/reviews/package/:packageId কুয়েরি পেজিনেশন ভ্যালিডেশন।
 */
export const packageReviewsQuerySchema = z.object({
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
});

/**
 * GET /api/v1/reviews/testimonials কুয়েরি ভ্যালিডেশন।
 */
export const testimonialsQuerySchema = z.object({
  limit: z.preprocess(
    emptyStringToUndefined,
    z.coerce
      .number({ error: "limit must be a valid number." })
      .int("limit must be a whole number.")
      .min(1, "limit must be at least 1.")
      .max(12, "limit cannot exceed 12.")
      .default(6),
  ),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type PackageReviewsQueryInput = z.infer<
  typeof packageReviewsQuerySchema
>;
export type TestimonialsQueryInput = z.infer<typeof testimonialsQuerySchema>;
