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
 * নিরাপদ HTTP/HTTPS ইমেজ URL ভ্যালিডেশন স্কিমা:
 * javascript: বা অবৈধ স্কিমের URL ডাটাবেসে সংরক্ষণ হওয়া আটকায়।
 */
const httpUrlSchema = z
  .url({
    protocol: /^https?$/,
    hostname: z.regexes.domain,
    error: "Please provide a valid HTTP or HTTPS image URL.",
  })
  .trim();

/**
 * প্যাকেজের ভেতরের প্রতিটি এম্বেডেড মেনু আইটেমের ভ্যালিডেশন স্কিমা।
 */
const menuItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Menu item name must be at least 2 characters.")
    .max(120, "Menu item name cannot exceed 120 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Menu item description cannot exceed 500 characters.")
    .optional(),
  foodCategory: z
    .string()
    .trim()
    .min(2, "Food category must be at least 2 characters.")
    .max(60, "Food category cannot exceed 60 characters."),
  image: httpUrlSchema.optional(),
});

/**
 * নতুন ক্যাটারিং প্যাকেজ তৈরির (POST /api/v1/packages) ইনপুট ভ্যালিডেশন স্কিমা।
 * অজানা বা সংরক্ষিত ফিল্ড (যেমন isArchived, isFeatured) Zod স্বয়ংক্রিয়ভাবে বাদ দেয়।
 */
export const createPackageSchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth + requireRole(["manager"]) যুক্ত হলে managerId বডি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  managerId: objectIdSchema,
  categoryId: objectIdSchema,
  name: z
    .string()
    .trim()
    .min(2, "Package name must be at least 2 characters.")
    .max(150, "Package name cannot exceed 150 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Package description must be at least 10 characters.")
    .max(2000, "Package description cannot exceed 2000 characters."),
  image: httpUrlSchema,
  pricePerPerson: z
    .number()
    .finite("Price per person must be a valid number.")
    .min(1, "Price per person must be at least 1."),
  minGuestCount: z
    .number()
    .int("Minimum guest count must be a whole number.")
    .min(1, "Minimum guest count must be at least 1.")
    .default(1),
  isAvailable: z.boolean().default(true),
  menuItems: z.array(menuItemSchema).default([]),
  additionalInfo: z
    .string()
    .trim()
    .max(1000, "Additional info cannot exceed 1000 characters.")
    .optional(),
});

/**
 * ভ্যালিডেশন শেষে তৈরি হওয়া টাইপ-সেফ ইনপুট টাইপ।
 */
export type CreatePackageInput = z.infer<typeof createPackageSchema>;

/**
 * খালি কুয়েরি স্ট্রিং (যেমন ?minPrice=&category=) এলে সেটি undefined-এ রূপান্তর করে,
 * যাতে Zod ভুল করে "" কে 0 বা অবৈধ আইডি হিসেবে ধরে না নেয়।
 */
function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

/**
 * GET /api/v1/packages কুয়েরি প্যারামিটারের ভ্যালিডেশন স্কিমা।
 * সার্চ, ক্যাটাগরি ফিল্টার, প্রাইস রেঞ্জ, featured, সর্টিং ও পেজিনেশন যাচাই করে।
 */
export const getPackagesQuerySchema = z
  .object({
    search: z.preprocess(
      emptyStringToUndefined,
      z
        .string()
        .trim()
        .max(100, "Search query cannot exceed 100 characters.")
        .optional(),
    ),
    category: z.preprocess(emptyStringToUndefined, objectIdSchema.optional()),
    minPrice: z.preprocess(
      emptyStringToUndefined,
      z.coerce
        .number({ error: "minPrice must be a valid number." })
        .finite("minPrice must be a valid number.")
        .min(0, "minPrice cannot be negative.")
        .optional(),
    ),
    maxPrice: z.preprocess(
      emptyStringToUndefined,
      z.coerce
        .number({ error: "maxPrice must be a valid number." })
        .finite("maxPrice must be a valid number.")
        .min(0, "maxPrice cannot be negative.")
        .optional(),
    ),
    featured: z.preprocess(
      emptyStringToUndefined,
      z.enum(["true", "false"]).optional(),
    ),
    sort: z.preprocess(
      emptyStringToUndefined,
      z.enum(["price_asc", "price_desc"]).optional(),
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
  })
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.minPrice <= query.maxPrice,
    {
      message: "minPrice cannot be greater than maxPrice.",
      path: ["minPrice"],
    },
  );

/**
 * GET /api/v1/packages/:id প্যারামিটারের ভ্যালিডেশন স্কিমা।
 */
export const packageIdParamSchema = z.object({
  id: objectIdSchema,
});

/**
 * ম্যানেজ লিস্ট (manager/admin) কুয়েরি প্যারামিটারের শেয়ার্ড বেস শেপ।
 * পাবলিক লিস্টের মতো এখানে শুধু available/unarchived নয়, প্রয়োজন অনুযায়ী সব স্ট্যাটাস ফিল্টার করা যায়।
 */
const managePackagesQueryShape = {
  search: z.preprocess(
    emptyStringToUndefined,
    z
      .string()
      .trim()
      .max(100, "Search query cannot exceed 100 characters.")
      .optional(),
  ),
  category: z.preprocess(emptyStringToUndefined, objectIdSchema.optional()),
  isAvailable: z.preprocess(
    emptyStringToUndefined,
    z.enum(["true", "false"]).optional(),
  ),
  isArchived: z.preprocess(
    emptyStringToUndefined,
    z.enum(["true", "false"]).optional(),
  ),
  featured: z.preprocess(
    emptyStringToUndefined,
    z.enum(["true", "false"]).optional(),
  ),
  sort: z.preprocess(
    emptyStringToUndefined,
    z.enum(["price_asc", "price_desc"]).optional(),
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
 * GET /api/v1/packages/manage/my কুয়েরি প্যারামিটারের ভ্যালিডেশন স্কিমা।
 */
export const managerPackagesQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে managerId কুয়েরি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  managerId: objectIdSchema,
  ...managePackagesQueryShape,
});

/**
 * GET /api/v1/packages/manage/all (Admin মডারেশন) কুয়েরি প্যারামিটারের ভ্যালিডেশন স্কিমা।
 */
export const adminPackagesQuerySchema = z.object({
  managerId: z.preprocess(emptyStringToUndefined, objectIdSchema.optional()),
  ...managePackagesQueryShape,
});

/**
 * PATCH /api/v1/packages/:id আপডেট ইনপুট ভ্যালিডেশন স্কিমা।
 * সব ফিল্ড optional রাখা হয়েছে, তবে সম্পূর্ণ খালি বডি ({}) গ্রহণ করা হয় না।
 */
export const updatePackageSchema = z
  .object({
    categoryId: objectIdSchema.optional(),
    name: z
      .string()
      .trim()
      .min(2, "Package name must be at least 2 characters.")
      .max(150, "Package name cannot exceed 150 characters.")
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, "Package description must be at least 10 characters.")
      .max(2000, "Package description cannot exceed 2000 characters.")
      .optional(),
    image: httpUrlSchema.optional(),
    pricePerPerson: z
      .number()
      .finite("Price per person must be a valid number.")
      .min(1, "Price per person must be at least 1.")
      .optional(),
    minGuestCount: z
      .number()
      .int("Minimum guest count must be a whole number.")
      .min(1, "Minimum guest count must be at least 1.")
      .optional(),
    isAvailable: z.boolean().optional(),
    // TODO: সিকিউরিটি ধাপে isFeatured শুধু admin-ই আপডেট করতে পারবে (manager হলে 403 দিতে হবে)।
    isFeatured: z.boolean().optional(),
    menuItems: z.array(menuItemSchema).optional(),
    additionalInfo: z
      .string()
      .trim()
      .max(1000, "Additional info cannot exceed 1000 characters.")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

export type GetPackagesQueryInput = z.infer<typeof getPackagesQuerySchema>;
export type PackageIdParamInput = z.infer<typeof packageIdParamSchema>;
export type ManagerPackagesQueryInput = z.infer<
  typeof managerPackagesQuerySchema
>;
export type AdminPackagesQueryInput = z.infer<typeof adminPackagesQuerySchema>;
export type UpdatePackageInput = z.infer<typeof updatePackageSchema>;
