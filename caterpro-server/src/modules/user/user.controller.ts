import { type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser } from "../../middlewares/auth.js";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { AppError } from "../../utils/AppError.js";
import { type IUser } from "./user.model.js";
import { userService } from "./user.service.js";
import {
  createManagerSchema,
  getUsersQuerySchema,
  updateMeSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  userIdParamSchema,
} from "./user.validation.js";

/**
 * রিকোয়েস্ট বডিতে সংরক্ষিত প্রিভিলেজ ফিল্ড (role বা isActive) পাঠানো হয়েছে কি না যাচাই করে।
 */
function hasBlockedPrivilegeField(body: unknown): boolean {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  return "role" in body || "isActive" in body;
}

/**
 * POST /api/v1/users/managers কন্ট্রোলার (Admin):
 * নতুন ক্যাটারিং ম্যানেজার অ্যাকাউন্ট তৈরি করে 201 Created রেসপন্স পাঠায়।
 */
export async function createManager(
  req: Request,
  res: Response<ApiSuccessResponse<IUser>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedData = createManagerSchema.parse(req.body);
    const manager = await userService.createManager(validatedData);

    res.status(201).json({
      success: true,
      message: "Manager account created successfully.",
      data: manager,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/users কন্ট্রোলার (Admin):
 * রোল ফিল্টার, অ্যাক্টিভ স্ট্যাটাস, সার্চ ও পেজিনেশনসহ সব ইউজারের তালিকা ফেরত দেয়।
 */
export async function getAllUsers(
  req: Request,
  res: Response<ApiSuccessResponse<IUser[]>>,
  next: NextFunction,
): Promise<void> {
  try {
    const validatedQuery = getUsersQuerySchema.parse(req.query);
    const result = await userService.getAllUsers(validatedQuery);

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully.",
      data: result.users,
      meta: result.meta,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * GET /api/v1/users/me কন্ট্রোলার:
 * ইউজারের নিজের প্রোফাইল তথ্য (নাম, ইমেইল, ছবি, ফোন, বিজনেস ইনফো ইত্যাদি) ফেরত দেয়।
 */
export async function getMe(
  req: Request,
  res: Response<ApiSuccessResponse<IUser>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const user = await userService.getMyProfile(currentUser.id);

    res.status(200).json({
      success: true,
      message: "User profile retrieved successfully.",
      data: user,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * PATCH /api/v1/users/me কন্ট্রোলার:
 * ইউজারের নিজের প্রোফাইল ও ম্যানেজারের বিজনেস তথ্য আপডেট করে।
 * নিরাপত্তার জন্য role ও isActive পরিবর্তনের চেষ্টা 403 এরর দিয়ে ব্লক করে।
 */
export async function updateMe(
  req: Request,
  res: Response<ApiSuccessResponse<IUser>>,
  next: NextFunction,
): Promise<void> {
  try {
    if (hasBlockedPrivilegeField(req.body)) {
      throw new AppError(
        403,
        "You are not allowed to modify role or account status.",
      );
    }

    const currentUser = getAuthenticatedUser(req);
    const validatedData = updateMeSchema.parse(req.body);
    const updatedUser = await userService.updateMyProfile(
      currentUser.id,
      validatedData,
    );

    res.status(200).json({
      success: true,
      message: "User profile updated successfully.",
      data: updatedUser,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * PATCH /api/v1/users/:id/role কন্ট্রোলার (Admin):
 * নির্দিষ্ট ইউজারের রোল (customer / manager / admin) আপডেট করে।
 */
export async function updateUserRole(
  req: Request,
  res: Response<ApiSuccessResponse<IUser>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const { id } = userIdParamSchema.parse(req.params);
    const { role } = updateUserRoleSchema.parse(req.body);
    const updatedUser = await userService.updateUserRole(
      id,
      role,
      currentUser.id,
    );

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}.`,
      data: updatedUser,
    });
  } catch (error: unknown) {
    next(error);
  }
}

/**
 * PATCH /api/v1/users/:id/status কন্ট্রোলার (Admin):
 * নির্দিষ্ট ইউজারের অ্যাকাউন্ট স্ট্যাটাস (active / inactive) আপডেট করে।
 */
export async function updateUserStatus(
  req: Request,
  res: Response<ApiSuccessResponse<IUser>>,
  next: NextFunction,
): Promise<void> {
  try {
    const currentUser = getAuthenticatedUser(req);
    const { id } = userIdParamSchema.parse(req.params);
    const { isActive } = updateUserStatusSchema.parse(req.body);
    const updatedUser = await userService.updateUserStatus(
      id,
      isActive,
      currentUser.id,
    );

    res.status(200).json({
      success: true,
      message: isActive
        ? "User account activated successfully."
        : "User account deactivated successfully.",
      data: updatedUser,
    });
  } catch (error: unknown) {
    next(error);
  }
}
