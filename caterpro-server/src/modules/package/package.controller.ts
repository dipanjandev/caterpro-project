import { type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser } from "../../middlewares/auth.js";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { type IPackage } from "./package.model.js";
import {
  type DeletePackageResult,
  type IPopulatedPackage,
  type IPublicPackageDetail,
  packageService,
} from "./package.service.js";
import {
  adminPackagesQuerySchema,
  createPackageSchema,
  getPackagesQuerySchema,
  managerPackagesQuerySchema,
  packageIdParamSchema,
  updatePackageSchema,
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
    const currentUser = getAuthenticatedUser(req);
    const validatedData = createPackageSchema.parse(req.body);
    const createdPackage = await packageService.createPackage(
      currentUser.id,
      validatedData,
    );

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
 * GET /api/v1/packages/manage/my কন্ট্রোলার:
 * ম্যানেজারের নিজের সব প্যাকেজের (Archived-সহ) তালিকা ও পেজিনেশন meta পাঠায়।
 */
export async function getManagerPackages(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPackage[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const validatedQuery = managerPackagesQuerySchema.parse(req.query);
    const result = await packageService.getManagerPackages(
      currentUser.id,
      validatedQuery,
    );

    res.status(200).json({
      success: true,
      message: "Manager packages retrieved successfully.",
      data: result.packages,
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/packages/manage/all কন্ট্রোলার:
 * অ্যাডমিন মডারেশনের জন্য সব ম্যানেজারের প্যাকেজ তালিকা ও পেজিনেশন meta পাঠায়।
 */
export async function getAllPackagesForAdmin(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPackage[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedQuery = adminPackagesQuerySchema.parse(req.query);
    const result = await packageService.getAllPackagesForAdmin(validatedQuery);

    res.status(200).json({
      success: true,
      message: "All packages retrieved successfully.",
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
  res: Response<ApiSuccessResponse<IPublicPackageDetail>>,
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

/**
 * PATCH /api/v1/packages/:id কন্ট্রোলার:
 * URL আইডি ও রিকোয়েস্ট বডি Zod দিয়ে যাচাই করে প্যাকেজ এবং এম্বেডেড মেনু আপডেট করে।
 */
export async function updatePackage(
  req: Request,
  res: Response<ApiSuccessResponse<IPopulatedPackage>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const { id } = packageIdParamSchema.parse(req.params);
    const validatedData = updatePackageSchema.parse(req.body);
    const updatedPackage = await packageService.updatePackage(
      id,
      validatedData,
      currentUser,
    );

    res.status(200).json({
      success: true,
      message: "Package updated successfully.",
      data: updatedPackage,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * DELETE /api/v1/packages/:id কন্ট্রোলার:
 * কোনো বুকিং না থাকলে প্যাকেজ স্থায়ীভাবে ডিলিট করে, আর বুকিং থাকলে নিরাপদভাবে আর্কাইভ করে।
 */
export async function deletePackage(
  req: Request,
  res: Response<ApiSuccessResponse<DeletePackageResult>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const { id } = packageIdParamSchema.parse(req.params);
    const result = await packageService.deletePackage(id, currentUser);

    const message =
      result.mode === "deleted"
        ? "Package deleted successfully."
        : result.alreadyArchived
          ? "Package is already archived."
          : "Package archived successfully.";

    res.status(200).json({
      success: true,
      message,
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}
