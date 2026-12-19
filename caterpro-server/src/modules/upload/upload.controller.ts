import { type NextFunction, type Request, type Response } from "express";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { AppError } from "../../utils/AppError.js";
import { uploadService } from "./upload.service.js";

/**
 * POST /api/v1/upload কন্ট্রোলার:
 * আপলোড করা ছবি ImgBB-তে পাঠিয়ে ছবির URL রিটার্ন করে।
 */
export async function uploadImage(
  req: Request,
  res: Response<ApiSuccessResponse<{ url: string }>>,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError(400, "Please select an image file to upload.");
    }

    const uploaded = await uploadService.uploadImageToImgbb(req.file);

    res.status(200).json({
      success: true,
      message: "Image uploaded successfully.",
      data: uploaded,
    });
  } catch (error: unknown) {
    next(error);
  }
}