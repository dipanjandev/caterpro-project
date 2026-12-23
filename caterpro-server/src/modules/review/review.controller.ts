import { type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser } from "../../middlewares/auth.js";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import {
  type IPopulatedReview,
  type IPopulatedTestimonial,
  type PackageReviewsData,
  reviewService,
} from "./review.service.js";
import {
  createReviewSchema,
  packageIdParamSchema,
  packageReviewsQuerySchema,
  testimonialsQuerySchema,
} from "./review.validation.js";

/**
 * POST /api/v1/reviews কন্ট্রোলার:
 * Completed বুকিংয়ের জন্য কাস্টমারের রেটিং ও রিভিউ যাচাই করে সংরক্ষণ করে।
 */
export async function createReview(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedReview>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedData = createReviewSchema.parse(req.body);
    const review = await reviewService.createReview(
      currentUser.id,
      validatedData,
    );

    res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      data: review,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/reviews/package/:packageId কন্ট্রোলার:
 * একটি নির্দিষ্ট প্যাকেজের পাবলিক রিভিউ, গড় রেটিং ও পেজিনেশন meta পাঠায়।
 */
export async function getPackageReviews(
  req: Request,
  res: Response<ApiSuccessResponse<PackageReviewsData>>,
  next: NextFunction,
): Promise<void> {
  try {
    const { packageId } = packageIdParamSchema.parse(req.params);
    const validatedQuery = packageReviewsQuerySchema.parse(req.query);
    const result = await reviewService.getPackageReviews(
      packageId,
      validatedQuery,
    );

    res.status(200).json({
      success: true,
      message: "Package reviews retrieved successfully.",
      data: {
        reviews: result.reviews,
        summary: result.summary,
      },
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/reviews/testimonials কন্ট্রোলার:
 * হোম পেজের জন্য উচ্চ রেটিংয়ের পাবলিক টেস্টিমোনিয়াল তালিকা পাঠায়।
 */
export async function getTestimonials(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedTestimonial[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedQuery = testimonialsQuerySchema.parse(req.query);
    const testimonials = await reviewService.getTestimonials(validatedQuery);

    res.status(200).json({
      success: true,
      message: "Testimonials retrieved successfully.",
      data: testimonials,
    });
  } catch (error: unknown) {
    next(error);
  }
}
