import { type NextFunction, type Request, type Response } from "express";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { type IPackage } from "./package.model.js";
import { packageService } from "./package.service.js";
import { createPackageSchema } from "./package.validation.js";

/**
 * POST /api/v1/packages কন্ট্রোলার:
 * রিকোয়েস্ট বডি Zod দিয়ে যাচাই করে নতুন ক্যাটারিং প্যাকেজ তৈরি করে
 * এবং স্ট্যান্ডার্ড 201 Created JSON রেসপন্স পাঠায়।
 */
export async function createPackage(
  req: Request,
  res: Response<ApiSuccessResponse<IPackage>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedData = createPackageSchema.parse(req.body);
    const createdPackage = await packageService.createPackage(validatedData);

    res.status(201).json({
      success: true,
      message: "Package created successfully.",
      data: createdPackage,
    });
  } catch (error: unknown) {
    next(error);
  }
}
