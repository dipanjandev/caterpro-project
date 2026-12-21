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
 * GET /api/v1/users/me কুয়েরি প্যারামিটারের ভ্যালিডেশন স্কিমা।
 * আপাতত সিকিউরিটি ধাপ বাকি থাকায় userId কুয়েরি থেকে নেওয়া হচ্ছে।
 */
export const getMeQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে userId কুয়েরি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  userId: objectIdSchema,
});

export type GetMeQueryInput = z.infer<typeof getMeQuerySchema>;
