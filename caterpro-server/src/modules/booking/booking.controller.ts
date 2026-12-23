import { type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser } from "../../middlewares/auth.js";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { bookingService, type IPopulatedBooking } from "./booking.service.js";
import {
  adminBookingsQuerySchema,
  bookingDecisionSchema,
  bookingIdParamSchema,
  createBookingSchema,
  customerBookingsQuerySchema,
  managerBookingsQuerySchema,
  moderateBookingSchema,
  updateBookingStatusSchema,
} from "./booking.validation.js";

/**
 * POST /api/v1/bookings কন্ট্রোলার:
 * রিকোয়েস্ট বডি Zod দিয়ে যাচাই করে সার্ভার-হিসাবকৃত মোট মূল্য ও স্ন্যাপশটসহ নতুন বুকিং তৈরি করে।
 */
export async function createBooking(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedBooking>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedData = createBookingSchema.parse(req.body);
    const createdBooking = await bookingService.createBooking(
      currentUser.id,
      validatedData,
    );

    res.status(201).json({
      success: true,
      message: "Booking created successfully.",
      data: createdBooking,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/bookings/my কন্ট্রোলার:
 * কাস্টমার বা ম্যানেজারের নিজের করা বুকিংগুলোর পেজিনেটেড তালিকা ও meta ফেরত পাঠায়।
 */
export async function getCustomerBookings(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedBooking[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedQuery = customerBookingsQuerySchema.parse(req.query);
    const result = await bookingService.getCustomerBookings(
      currentUser.id,
      validatedQuery,
    );

    res.status(200).json({
      success: true,
      message: "My bookings retrieved successfully.",
      data: result.bookings,
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/bookings/manager কন্ট্রোলার:
 * নির্দিষ্ট ম্যানেজারের কাছে আসা বুকিংগুলোর পেজিনেটেড তালিকা ও meta ফেরত পাঠায়।
 */
export async function getManagerBookings(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedBooking[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedQuery = managerBookingsQuerySchema.parse(req.query);
    const result = await bookingService.getManagerBookings(
      currentUser.id,
      validatedQuery,
    );

    res.status(200).json({
      success: true,
      message: "Manager bookings retrieved successfully.",
      data: result.bookings,
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/bookings কন্ট্রোলার (Admin):
 * অ্যাডমিন মডারেশনের জন্য প্ল্যাটফর্মের সব বুকিংয়ের ফিল্টার্ড ও পেজিনেটেড তালিকা পাঠায়।
 */
export async function getAllBookingsForAdmin(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedBooking[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedQuery = adminBookingsQuerySchema.parse(req.query);
    const result = await bookingService.getAllBookingsForAdmin(validatedQuery);

    res.status(200).json({
      success: true,
      message: "All bookings retrieved successfully.",
      data: result.bookings,
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/bookings/:id কন্ট্রোলার:
 * URL প্যারামিটারের ObjectId যাচাই করে একটি বুকিংয়ের বিস্তারিত তথ্য পাঠায়।
 */
export async function getBookingById(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedBooking>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const { id } = bookingIdParamSchema.parse(req.params);
    const booking = await bookingService.getBookingById(id, currentUser);

    res.status(200).json({
      success: true,
      message: "Booking details retrieved successfully.",
      data: booking,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * PATCH /api/v1/bookings/:id/cancel কন্ট্রোলার:
 * কাস্টমার বা বুকিংদাতা ম্যানেজারের Pending বুকিং বাতিল করে।
 */
export async function cancelBooking(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedBooking>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const { id } = bookingIdParamSchema.parse(req.params);
    const booking = await bookingService.cancelBooking(id, currentUser.id);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully.",
      data: booking,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * PATCH /api/v1/bookings/:id/decision কন্ট্রোলার:
 * ম্যানেজার Pending বুকিং গ্রহণ (Confirmed) অথবা প্রত্যাখ্যান (Rejected) করে।
 */
export async function decideBooking(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedBooking>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const { id } = bookingIdParamSchema.parse(req.params);
    const validatedData = bookingDecisionSchema.parse(req.body);
    const booking = await bookingService.decideBooking(
      id,
      validatedData,
      currentUser.id,
    );

    const message =
      validatedData.decision === "Confirmed"
        ? "Booking confirmed successfully."
        : "Booking rejected successfully.";

    res.status(200).json({
      success: true,
      message,
      data: booking,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * PATCH /api/v1/bookings/:id/status কন্ট্রোলার:
 * ম্যানেজার ইভেন্টের অগ্রগতি Confirmed -> Preparation -> In Progress -> Completed ক্রমে এগিয়ে নেয়।
 */
export async function updateBookingStatus(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedBooking>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const { id } = bookingIdParamSchema.parse(req.params);
    const validatedData = updateBookingStatusSchema.parse(req.body);
    const booking = await bookingService.updateBookingStatus(
      id,
      validatedData,
      currentUser.id,
    );

    res.status(200).json({
      success: true,
      message: `Booking status updated to ${validatedData.bookingStatus}.`,
      data: booking,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * PATCH /api/v1/bookings/:id/moderate কন্ট্রোলার (Admin):
 * রিপোর্টেড বা সন্দেহজনক বুকিং ফ্ল্যাগ, নোট সংযোজন অথবা বাতিল/প্রত্যাখ্যান করে।
 */
export async function moderateBooking(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedBooking>>,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = bookingIdParamSchema.parse(req.params);
    const validatedData = moderateBookingSchema.parse(req.body);
    const booking = await bookingService.moderateBooking(id, validatedData);

    res.status(200).json({
      success: true,
      message: "Booking moderation updated successfully.",
      data: booking,
    });
  } catch (error: unknown) {
    next(error);
  }
}
