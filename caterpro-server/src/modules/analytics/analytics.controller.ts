import { type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser } from "../../middlewares/auth.js";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import {
  type AdminAnalyticsData,
  type CustomerAnalyticsData,
  type ManagerAnalyticsData,
  analyticsService,
} from "./analytics.service.js";
import {
  adminAnalyticsQuerySchema,
  managerAnalyticsQuerySchema,
} from "./analytics.validation.js";

/**
 * GET /api/v1/analytics/customer কন্ট্রোলার:
 * কাস্টমার ড্যাশবোর্ডের সারসংক্ষেপ ও সাম্প্রতিক/আসন্ন বুকিংয়ের তালিকা পাঠায়।
 */
export async function getCustomerAnalytics(
  req: Request,
  res: Response<ApiSuccessResponse<CustomerAnalyticsData>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const analytics = await analyticsService.getCustomerAnalytics(
      currentUser.id,
    );

    res.status(200).json({
      success: true,
      message: "Customer analytics retrieved successfully.",
      data: analytics,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/analytics/manager কন্ট্রোলার:
 * ম্যানেজার ড্যাশবোর্ডের আয়, মাসিক চার্ট, স্ট্যাটাস ভাগ, জনপ্রিয় প্যাকেজ ও বকেয়া ইভেন্ট পাঠায়।
 */
export async function getManagerAnalytics(
  req: Request,
  res: Response<ApiSuccessResponse<ManagerAnalyticsData>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedQuery = managerAnalyticsQuerySchema.parse(req.query);
    const analytics = await analyticsService.getManagerAnalytics(
      currentUser.id,
      validatedQuery,
    );

    res.status(200).json({
      success: true,
      message: "Manager analytics retrieved successfully.",
      data: analytics,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/analytics/admin কন্ট্রোলার:
 * অ্যাডমিন ড্যাশবোর্ডের জন্য পুরো প্ল্যাটফর্মের পরিসংখ্যান ও মাসিক ট্রেন্ড পাঠায়।
 */
export async function getAdminAnalytics(
  req: Request,
  res: Response<ApiSuccessResponse<AdminAnalyticsData>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedQuery = adminAnalyticsQuerySchema.parse(req.query);
    const analytics = await analyticsService.getAdminAnalytics(validatedQuery);

    res.status(200).json({
      success: true,
      message: "Admin analytics retrieved successfully.",
      data: analytics,
    });
  } catch (error: unknown) {
    next(error);
  }
}
