import { type NextFunction, type Request, type Response } from "express";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { type IUser } from "./user.model.js";
import { userService } from "./user.service.js";
import { getMeQuerySchema } from "./user.validation.js";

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
    // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে query-এর বদলে req.user.id ব্যবহার করা হবে।
    const { userId } = getMeQuerySchema.parse(req.query);
    const user = await userService.getMyProfile(userId);

    res.status(200).json({
      success: true,
      message: "User profile retrieved successfully.",
      data: user,
    });
  } catch (error: unknown) {
    next(error);
  }
}
