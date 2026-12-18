import { type NextFunction, type Request, type Response } from "express";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { type ICategory } from "./category.model.js";
import { categoryService } from "./category.service.js";

/**
 * GET /api/v1/categories কন্ট্রোলার:
 * ডাটাবেস থেকে সব অ্যাক্টিভ ক্যাটাগরি এনে স্ট্যান্ডার্ড JSON ফরম্যাটে রেসপন্স পাঠায়।
 */
export async function getCategories(
  _req: Request,
  res: Response<ApiSuccessResponse<ICategory[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const categories = await categoryService.getActiveCategories();

    res.status(200).json({
      success: true,
      message: "Categories fetched successfully.",
      data: categories,
    });
  } catch (error: unknown) {
    next(error);
  }
}
