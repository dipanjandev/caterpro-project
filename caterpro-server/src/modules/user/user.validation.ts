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

export type GetMeQueryInput = z.infer<typeof getMeQuerySchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
