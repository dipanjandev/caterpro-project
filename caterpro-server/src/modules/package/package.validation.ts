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
