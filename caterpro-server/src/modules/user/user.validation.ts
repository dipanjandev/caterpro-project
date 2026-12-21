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
 * GET ও PATCH /api/v1/users/me কুয়েরি প্যারামিটারের ভ্যালিডেশন স্কিমা।
 * আপাতত সিকিউরিটি ধাপ বাকি থাকায় userId কুয়েরি থেকে নেওয়া হচ্ছে।
 */
export const getMeQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে userId কুয়েরি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  userId: objectIdSchema,
});

/**
 * PATCH /api/v1/users/me বডি ভ্যালিডেশন স্কিমা।
 * শুধু নিরাপদ প্রোফাইল ও ম্যানেজার বিজনেস ফিল্ডগুলোই গ্রহণ করে; role ও isActive আলাদাভাবে ব্লক করা হয়।
 */
export const updateMeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(100, "Name cannot exceed 100 characters.")
      .optional(),
    image: optionalHttpsUrlSchema.optional(),
    phone: z
      .string()
      .trim()
      .max(30, "Phone number cannot exceed 30 characters.")
      .optional(),
    address: z
      .string()
      .trim()
      .max(300, "Address cannot exceed 300 characters.")
      .optional(),
    businessName: z
      .string()
      .trim()
      .max(150, "Business name cannot exceed 150 characters.")
      .optional(),
    businessDescription: z
      .string()
      .trim()
      .max(1000, "Business description cannot exceed 1000 characters.")
      .optional(),
    businessImage: optionalHttpsUrlSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
  });

/**
 * খালি কুয়েরি স্ট্রিং (যেমন ?role=&search=&isActive=) এলে সেটি undefined-এ রূপান্তর করে,
 * যাতে Zod ভুল করে খালি স্ট্রিংকে অবৈধ enum বা স্ট্রিং মান হিসেবে ধরে না নেয়।
 */
function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

/**
 * GET /api/v1/users (Admin) কুয়েরি প্যারামিটারের ভ্যালিডেশন স্কিমা।
 * রোল ফিল্টার, সার্চ, অ্যাক্টিভ স্ট্যাটাস ও পেজিনেশন যাচাই করে।
 */
export const getUsersQuerySchema = z.object({
  role: z.preprocess(
    emptyStringToUndefined,
    z.enum(["customer", "manager", "admin"]).optional(),
  ),
  search: z.preprocess(
    emptyStringToUndefined,
    z
      .string()
      .trim()
      .max(100, "Search query cannot exceed 100 characters.")
      .optional(),
  ),
  isActive: z.preprocess(
    emptyStringToUndefined,
    z.enum(["true", "false"]).optional(),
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
});

/**
 * POST /api/v1/users/managers (Admin) বডি ভ্যালিডেশন স্কিমা।
 * নতুন ক্যাটারিং ম্যানেজার অ্যাকাউন্ট তৈরির সময় প্রয়োজনীয় ব্যক্তিগত ও বিজনেস তথ্য যাচাই করে।
 */
export const createManagerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name cannot exceed 100 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Please provide a valid email address." })),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number cannot exceed 30 characters.")
    .optional(),
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters.")
    .max(150, "Business name cannot exceed 150 characters."),
  businessDescription: z
    .string()
    .trim()
    .max(1000, "Business description cannot exceed 1000 characters.")
    .optional(),
  businessImage: optionalHttpsUrlSchema.optional(),
});

/**
 * PATCH /api/v1/users/:id/role এবং PATCH /api/v1/users/:id/status প্যারামিটার ভ্যালিডেশন স্কিমা।
 */
export const userIdParamSchema = z.object({
  id: objectIdSchema,
});

/**
 * PATCH /api/v1/users/:id/role বডি ভ্যালিডেশন স্কিমা।
 * অ্যাডমিন ইউজারের রোল নিরাপদভাবে customer, manager বা admin-এ পরিবর্তন করতে পারে।
 */
export const updateUserRoleSchema = z.object({
  role: z.enum(["customer", "manager", "admin"], {
    error: "Role must be customer, manager, or admin.",
  }),
});

/**
 * PATCH /api/v1/users/:id/status বডি ভ্যালিডেশন স্কিমা।
 * অ্যাডমিন ইউজারের অ্যাকাউন্ট স্ট্যাটাস (active / inactive) নিরাপদভাবে আপডেট করে।
 */
export const updateUserStatusSchema = z.object({
  isActive: z.boolean({
    error: "isActive must be a boolean value.",
  }),
});

export type CreateManagerInput = z.infer<typeof createManagerSchema>;
export type GetMeQueryInput = z.infer<typeof getMeQuerySchema>;
export type GetUsersQueryInput = z.infer<typeof getUsersQuerySchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
