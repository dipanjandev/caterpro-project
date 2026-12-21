import { type NextFunction, type Request, type Response } from "express";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { type ICategory } from "./category.model.js";
import {
  categoryService,
  type DeleteCategoryResult,
} from "./category.service.js";
import {
  categoryIdParamSchema,
  createCategorySchema,
  getCategoriesQuerySchema,
  updateCategorySchema,
} from "./category.validation.js";

/**
 * GET /api/v1/categories কন্ট্রোলার:
 * ডিফল্টভাবে শুধু অ্যাক্টিভ ক্যাটাগরি ফেরত দেয়; includeInactive=true দিলে অ্যাডমিনের জন্য সব ক্যাটাগরি দেখায়।
 */
export async function getCategories(
  req: Request,
  res: Response<ApiSuccessResponse<ICategory[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedQuery = getCategoriesQuerySchema.parse(req.query);
    const categories = await categoryService.getCategories(validatedQuery);

    res.status(200).json({
      success: true,
      message: "Categories fetched successfully.",
      data: categories,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * POST /api/v1/categories কন্ট্রোলার (Admin):
 * Zod দিয়ে রিকোয়েস্ট বডি যাচাই করে নতুন ক্যাটারিং ক্যাটাগরি তৈরি করে।
 */
export async function createCategory(
  req: Request,
  res: Response<ApiSuccessResponse<ICategory>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedBody = createCategorySchema.parse(req.body);
    const category = await categoryService.createCategory(validatedBody);

    res.status(201).json({
      success: true,
      message: "Category created successfully.",
      data: category,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * PATCH /api/v1/categories/:id কন্ট্রোলার (Admin):
 * ক্যাটাগরির নাম/বিবরণ/ছবি/আইকন আপডেট অথবা Active/Inactive টগল করে।
 */
export async function updateCategory(
  req: Request,
  res: Response<ApiSuccessResponse<ICategory>>,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = categoryIdParamSchema.parse(req.params);
    const validatedBody = updateCategorySchema.parse(req.body);
    const category = await categoryService.updateCategory(id, validatedBody);

    res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      data: category,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * DELETE /api/v1/categories/:id কন্ট্রোলার (Admin):
 * কোনো প্যাকেজে ব্যবহৃত না থাকলে স্থায়ীভাবে মুছে দেয়, আর ব্যবহৃত থাকলে নিরাপদভাবে ডিঅ্যাক্টিভেট করে।
 */
export async function deleteCategory(
  req: Request,
  res: Response<ApiSuccessResponse<DeleteCategoryResult>>,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = categoryIdParamSchema.parse(req.params);
    const result = await categoryService.deleteCategory(id);

    const message = result.deleted
      ? "Category permanently deleted successfully."
      : "Category is linked to existing packages, so it was deactivated instead.";

    res.status(200).json({
      success: true,
      message,
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}
