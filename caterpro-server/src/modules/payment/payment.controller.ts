import { type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser } from "../../middlewares/auth.js";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import {
  paymentService,
  type InitiatePaymentResult,
  type IPopulatedPayment,
} from "./payment.service.js";
import {
  adminPaymentsQuerySchema,
  customerPaymentsQuerySchema,
  initiatePaymentSchema,
  managerPaymentsQuerySchema,
  paymentIdParamSchema,
  verifyPaymentSchema,
} from "./payment.validation.js";

/**
 * POST /api/v1/payments/initiate কন্ট্রোলার:
 * Completed বুকিংয়ের জন্য Stripe Checkout Session তৈরি করে paymentUrl ফেরত পাঠায়।
 */
export async function initiatePayment(
  req: Request,
  res: Response<ApiSuccessResponse<InitiatePaymentResult>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedData = initiatePaymentSchema.parse(req.body);
    const result = await paymentService.initiatePayment(
      currentUser.id,
      validatedData,
    );

    res.status(201).json({
      success: true,
      message: "Stripe checkout session created successfully.",
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * POST /api/v1/payments/verify কন্ট্রোলার:
 * Stripe Checkout সেশন সার্ভার-সাইডে যাচাই করে পেমেন্ট ও বুকিং "Paid" করে।
 */
export async function verifyPayment(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPayment>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedData = verifyPaymentSchema.parse(req.body);
    const payment = await paymentService.verifyPayment(
      currentUser.id,
      validatedData,
    );

    res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      data: payment,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/payments/my কন্ট্রোলার:
 * কাস্টমারের নিজের পেমেন্ট হিস্ট্রি ফেরত পাঠায়।
 */
export async function getCustomerPayments(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPayment[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedQuery = customerPaymentsQuerySchema.parse(req.query);
    const result = await paymentService.getCustomerPayments(
      currentUser.id,
      validatedQuery,
    );

    res.status(200).json({
      success: true,
      message: "My payments retrieved successfully.",
      data: result.payments,
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/payments/manager কন্ট্রোলার:
 * ম্যানেজারের প্রাপ্ত ও পেন্ডিং পেমেন্টের তালিকা ফেরত পাঠায়।
 */
export async function getManagerPayments(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPayment[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedQuery = managerPaymentsQuerySchema.parse(req.query);
    const result = await paymentService.getManagerPayments(
      currentUser.id,
      validatedQuery,
    );

    res.status(200).json({
      success: true,
      message: "Manager payments retrieved successfully.",
      data: result.payments,
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/payments কন্ট্রোলার:
 * অ্যাডমিনের জন্য সব প্ল্যাটফর্ম লেনদেনের তালিকা ফেরত পাঠায়।
 */
export async function getAllPaymentsForAdmin(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPayment[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedQuery = adminPaymentsQuerySchema.parse(req.query);
    const result = await paymentService.getAllPaymentsForAdmin(validatedQuery);

    res.status(200).json({
      success: true,
      message: "All payments retrieved successfully.",
      data: result.payments,
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/payments/:id কন্ট্রোলার:
 * নির্দিষ্ট একটি পেমেন্টের বিস্তারিত তথ্য ফেরত পাঠায়।
 */
export async function getPaymentById(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPayment>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const { id } = paymentIdParamSchema.parse(req.params);
    const payment = await paymentService.getPaymentById(id, currentUser);

    res.status(200).json({
      success: true,
      message: "Payment retrieved successfully.",
      data: payment,
    });
  } catch (error: unknown) {
    next(error);
  }
}
