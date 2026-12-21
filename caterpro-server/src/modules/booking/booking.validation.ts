import { z } from "zod";
import {
  ADMIN_MODERATION_STATUSES,
  BOOKING_STATUSES,
  MANAGER_DECISION_STATUSES,
  MANAGER_PROGRESS_STATUSES,
  PAYMENT_STATUSES,
} from "./booking.model.js";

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
 * খালি কুয়েরি স্ট্রিং (যেমন ?search=&bookingStatus=) এলে সেটি undefined-এ রূপান্তর করে,
 * যাতে Zod ভুল করে খালি স্ট্রিংকে অবৈধ মান হিসেবে ধরে না নেয়।
 */
function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

/**
 * সব বুকিং প্যারামিটার রুটের (:id) আইডি ভ্যালিডেশন স্কিমা।
 */
export const bookingIdParamSchema = z.object({
  id: objectIdSchema,
});

/**
 * নতুন বুকিং তৈরির (POST /api/v1/bookings) ইনপুট ভ্যালিডেশন স্কিমা।
 * totalAmount, pricePerPerson, managerId, bookingStatus ও paymentStatus এখানে গ্রহণ করা হয় না—
 * Zod অজানা ফিল্ডগুলো স্বয়ংক্রিয়ভাবে বাদ দিয়ে সার্ভার-সাইড হিসাব ও নিরাপত্তা নিশ্চিত করে।
 */
export const createBookingSchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে customerId বডি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  customerId: objectIdSchema,
  packageId: objectIdSchema,
  eventType: z
    .string()
    .trim()
    .min(2, "Event type must be at least 2 characters.")
    .max(100, "Event type cannot exceed 100 characters."),
  eventDate: z.coerce
    .date({ error: "Please provide a valid event date." })
    .refine((date) => date.getTime() > Date.now(), {
      message: "Event date must be in the future.",
    }),
  location: z
    .string()
    .trim()
    .min(5, "Event location must be at least 5 characters.")
    .max(300, "Event location cannot exceed 300 characters."),
  guestCount: z
    .number()
    .int("Guest count must be a whole number.")
    .min(1, "Guest count must be at least 1.")
    .max(100000, "Guest count cannot exceed 100,000."),
  specialInstructions: z
    .string()
    .trim()
    .max(1000, "Special instructions cannot exceed 1000 characters.")
    .optional(),
});

/**
 * কাস্টমার, ম্যানেজার ও অ্যাডমিন বুকিং তালিকার শেয়ার্ড কুয়েরি ফিল্টার ও পেজিনেশন স্কিমা।
 */
const listBookingsQueryShape = {
  search: z.preprocess(
    emptyStringToUndefined,
    z
      .string()
      .trim()
      .max(100, "Search query cannot exceed 100 characters.")
      .optional(),
  ),
  bookingStatus: z.preprocess(
    emptyStringToUndefined,
    z.enum(BOOKING_STATUSES).optional(),
  ),
  paymentStatus: z.preprocess(
    emptyStringToUndefined,
    z.enum(PAYMENT_STATUSES).optional(),
  ),
  isFlagged: z.preprocess(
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
};

/**
 * GET /api/v1/bookings/my (Customer/Manager নিজের বুকিং লিস্ট) কুয়েরি ভ্যালিডেশন স্কিমা।
 */
export const customerBookingsQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে customerId কুয়েরি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  customerId: objectIdSchema,
  ...listBookingsQueryShape,
});

/**
 * GET /api/v1/bookings/manager (Manager অ্যাসাইনকৃত বুকিং লিস্ট) কুয়েরি ভ্যালিডেশন স্কিমা।
 */
export const managerBookingsQuerySchema = z.object({
  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে managerId কুয়েরি থেকে নয়, req.user.id থেকে নেওয়া হবে।
  managerId: objectIdSchema,
  ...listBookingsQueryShape,
});

/**
 * GET /api/v1/bookings (Admin সব বুকিং মনিটরিং) কুয়েরি ভ্যালিডেশন স্কিমা।
 */
export const adminBookingsQuerySchema = z.object({
  customerId: z.preprocess(emptyStringToUndefined, objectIdSchema.optional()),
  managerId: z.preprocess(emptyStringToUndefined, objectIdSchema.optional()),
  packageId: z.preprocess(emptyStringToUndefined, objectIdSchema.optional()),
  ...listBookingsQueryShape,
});

/**
 * PATCH /api/v1/bookings/:id/decision (ম্যানেজারের গ্রহণ/প্রত্যাখ্যান সিদ্ধান্ত) ভ্যালিডেশন স্কিমা।
 */
export const bookingDecisionSchema = z.object({
  decision: z.enum(MANAGER_DECISION_STATUSES, {
    error: "Decision must be either Confirmed or Rejected.",
  }),
});

/**
 * PATCH /api/v1/bookings/:id/status (ম্যানেজারের ইভেন্ট অগ্রগতি আপডেট) ভ্যালিডেশন স্কিমা।
 * paymentStatus কখনোই এই রুট থেকে পরিবর্তন করা যায় না।
 */
export const updateBookingStatusSchema = z.object({
  bookingStatus: z.enum(MANAGER_PROGRESS_STATUSES, {
    error: "Status must be Preparation, In Progress, or Completed.",
  }),
});

/**
 * PATCH /api/v1/bookings/:id/moderate (অ্যাডমিনের রিপোর্ট/ফ্রড মডারেশন) ভ্যালিডেশন স্কিমা।
 * অন্তত একটি ফিল্ড পাঠানো বাধ্যতামূলক; খালি স্ট্রিং দিয়ে পুরোনো নোট বা কারণ পরিষ্কার করা যায়।
 */
export const moderateBookingSchema = z
  .object({
    isFlagged: z.boolean().optional(),
    flagReason: z
      .string()
      .trim()
      .max(500, "Flag reason cannot exceed 500 characters.")
      .optional(),
    adminNote: z
      .string()
      .trim()
      .max(1000, "Admin note cannot exceed 1000 characters.")
      .optional(),
    bookingStatus: z
      .enum(ADMIN_MODERATION_STATUSES, {
        error: "Moderation status must be Cancelled or Rejected.",
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one moderation field must be provided.",
  });

export type BookingIdParamInput = z.infer<typeof bookingIdParamSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type CustomerBookingsQueryInput = z.infer<
  typeof customerBookingsQuerySchema
>;
export type ManagerBookingsQueryInput = z.infer<
  typeof managerBookingsQuerySchema
>;
export type AdminBookingsQueryInput = z.infer<typeof adminBookingsQuerySchema>;
export type BookingDecisionInput = z.infer<typeof bookingDecisionSchema>;
export type UpdateBookingStatusInput = z.infer<
  typeof updateBookingStatusSchema
>;
export type ModerateBookingInput = z.infer<typeof moderateBookingSchema>;
