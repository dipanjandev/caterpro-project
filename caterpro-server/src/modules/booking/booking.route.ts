import { Router } from "express";
import { requireRole, verifyAuth } from "../../middlewares/auth.js";
import {
  cancelBooking,
  createBooking,
  decideBooking,
  getAllBookingsForAdmin,
  getBookingById,
  getCustomerBookings,
  getManagerBookings,
  moderateBooking,
  updateBookingStatus,
} from "./booking.controller.js";

// /api/v1/bookings সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const bookingRouter: Router = Router();

// নতুন ক্যাটারিং বুকিং তৈরির এন্ডপয়েন্ট (কাস্টমার ও ম্যানেজার অন্যের প্যাকেজ বুক করতে পারবে)
bookingRouter.post(
  "/",
  verifyAuth,
  requireRole(["customer", "manager"]),
  createBooking,
);

// নিজের করা বুকিংগুলোর তালিকা (অবশ্যই /:id রুটের ওপরে রাখতে হবে)
bookingRouter.get(
  "/my",
  verifyAuth,
  requireRole(["customer", "manager"]),
  getCustomerBookings,
);

// ম্যানেজারের কাছে আসা বুকিং অনুরোধ ও ইভেন্টের তালিকা (অবশ্যই /:id রুটের ওপরে রাখতে হবে)
bookingRouter.get(
  "/manager",
  verifyAuth,
  requireRole(["manager"]),
  getManagerBookings,
);

// অ্যাডমিন মডারেশনের জন্য প্ল্যাটফর্মের সব বুকিংয়ের তালিকা
bookingRouter.get("/", verifyAuth, requireRole(["admin"]), getAllBookingsForAdmin);

// আইডি অনুযায়ী নির্দিষ্ট একটি বুকিংয়ের বিস্তারিত তথ্য (ownership যাচাই সার্ভিসে হয়)
bookingRouter.get("/:id", verifyAuth, getBookingById);

// কাস্টমার বা বুকিংদাতা ম্যানেজারের Pending বুকিং বাতিলের এন্ডপয়েন্ট
bookingRouter.patch(
  "/:id/cancel",
  verifyAuth,
  requireRole(["customer", "manager"]),
  cancelBooking,
);

// ম্যানেজারের Pending বুকিং গ্রহণ (Confirmed) বা প্রত্যাখ্যান (Rejected) করার এন্ডপয়েন্ট
bookingRouter.patch(
  "/:id/decision",
  verifyAuth,
  requireRole(["manager"]),
  decideBooking,
);

// ম্যানেজারের ইভেন্ট অগ্রগতি (Confirmed -> Preparation -> In Progress -> Completed) আপডেটের এন্ডপয়েন্ট
bookingRouter.patch(
  "/:id/status",
  verifyAuth,
  requireRole(["manager"]),
  updateBookingStatus,
);

// অ্যাডমিনের রিপোর্টেড/সন্দেহজনক বুকিং মডারেশন (ফ্ল্যাগ, নোট, বাতিল/প্রত্যাখ্যান) এন্ডপয়েন্ট
bookingRouter.patch(
  "/:id/moderate",
  verifyAuth,
  requireRole(["admin"]),
  moderateBooking,
);

export { bookingRouter };
