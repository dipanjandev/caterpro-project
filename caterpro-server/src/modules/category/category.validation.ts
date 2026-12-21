import { z } from "zod";

// MongoDB-এর ২৪ অক্ষরের বৈধ ObjectId স্ট্রিং যাচাই করার রেজেক্স
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

/**
 * MongoDB ObjectId স্ট্রিং ভ্যালিডেশন স্কিমা:
 * ভুল আইডি ফরম্যাট পাঠালে Mongoose CastError-এর আগেই স্পষ্ট এরর মেসেজ দেয়।
 */
const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, "Invalid MongoDB ObjectId format.");

/**
 * ঐচ্ছিক HTTPS ইমেজ URL স্কিমা:
 * খালি স্ট্রিং ("") দিলে ফিল্ডটি মুছে (clear) ফেলার অনুমতি দেয়,
 * আর মান দিলে নিরাপদ HTTPS URL যাচাই করে।
 */
const optionalHttpsUrlSchema = z.union([
  z.literal(""),
  z
    .url({
      protocol: /^https$/,
      hostname: z.regexes.domain,
      error: "Please provide a valid HTTPS image URL.",
    })
    .trim(),
]);

/**
 * খালি কুয়েরি স্ট্রিং (যেমন ?search=&isActive=) এলে সেটি undefined-এ রূপান্তর করে,
 * যাতে Zod ভুল করে খালি স্ট্রিংকে অবৈধ মান হিসেবে ধরে না নেয়।
 */
function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

/**
 * GET /api/v1/categories কুয়েরি প্যারামিটারের ভ্যালিডেশন স্কিমা।
 * ডিফল্টভাবে শুধু অ্যাক্টিভ ক্যাটাগরি দেয়; অ্যাডমিন includeInactive=true পাঠালে ইনঅ্যাক্টিভসহ দেখতে পারে।
 */
export const getCategoriesQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে includeInactive=true শুধুমাত্র admin রোলের জন্য অনুমোদিত হবে।
  includeInactive: z.preprocess(
    emptyStringToUndefined,
    z.enum(["true", "false"]).optional(),
  ),
  isActive: z.preprocess(
    emptyStringToUndefined,
    z.enum(["true", "false"]).optional(),
  ),
  search: z.preprocess(
    emptyStringToUndefined,
    z
      .string()
      .trim()
      .max(100, "Search query cannot exceed 100 characters.")
      .optional(),
  ),
});

/**
 * PATCH ও DELETE /api/v1/categories/:id প্যারামিটার ভ্যালিডেশন স্কিমা।
 */
export const categoryIdParamSchema = z.object({
  id: objectIdSchema,
});

/**
 * POST /api/v1/categories (Admin) বডি ভ্যালিডেশন স্কিমা।
 * নতুন ক্যাটারিং ক্যাটাগরি তৈরির সময় নাম ও ঐচ্ছিক বিবরণ/ছবি/আইকন যাচাই করে।
 */
export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(100, "Category name cannot exceed 100 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Category description cannot exceed 500 characters.")
    .optional(),
  image: optionalHttpsUrlSchema.optional(),
  icon: z
    .string()
    .trim()
    .max(60, "Category icon name cannot exceed 60 characters.")
    .optional(),
  isActive: z.boolean().default(true),
});

/**
 * PATCH /api/v1/categories/:id (Admin) বডি ভ্যালিডেশন স্কিমা।
 * নাম, বিবরণ, ছবি, আইকন বা isActive টগল করার জন্য আংশিক আপডেট সমর্থন করে।
 */
export const updateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Category name must be at least 2 characters.")
      .max(100, "Category name cannot exceed 100 characters.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(500, "Category description cannot exceed 500 characters.")
      .optional(),
    image: optionalHttpsUrlSchema.optional(),
    icon: z
      .string()
      .trim()
      .max(60, "Category icon name cannot exceed 60 characters.")
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export type CategoryIdParamInput = z.infer<typeof categoryIdParamSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type GetCategoriesQueryInput = z.infer<typeof getCategoriesQuerySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
