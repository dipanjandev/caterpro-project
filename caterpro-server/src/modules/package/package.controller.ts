import { type NextFunction, type Request, type Response } from "express";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { type IPackage } from "./package.model.js";
import { type IPopulatedPackage, packageService } from "./package.service.js";
import {
  createPackageSchema,
  getPackagesQuerySchema,
  packageIdParamSchema,
} from "./package.validation.js";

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

/**
 * GET /api/v1/packages কন্ট্রোলার:
 * কুয়েরি প্যারামিটার Zod দিয়ে যাচাই করে পাবলিক প্যাকেজ তালিকা ও পেজিনেশন meta পাঠায়।
 */
export async function getPublicPackages(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPackage[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedQuery = getPackagesQuerySchema.parse(req.query);
    const result = await packageService.getPublicPackages(validatedQuery);

    res.status(200).json({
      success: true,
      message: "Packages retrieved successfully.",
      data: result.packages,
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/packages/:id কন্ট্রোলার:
 * URL প্যারামিটারের ObjectId যাচাই করে একটি প্যাকেজের বিস্তারিত ডেটা পাঠায়।
 */
export async function getPublicPackageById(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPackage>>,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = packageIdParamSchema.parse(req.params);
    const packageDoc = await packageService.getPublicPackageById(id);

    res.status(200).json({
      success: true,
      message: "Package details retrieved successfully.",
      data: packageDoc,
    });
  } catch (error: unknown) {
    next(error);
  }
}
