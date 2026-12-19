import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";

interface ImgbbApiResponse {
  success?: boolean;
  data?: {
    url?: string;
  };
  error?: {
    message?: string;
  };
}

/**
 * মেমোরিতে থাকা ছবির ফাইলকে base64 করে ImgBB-তে আপলোড করে এবং পাবলিক URL রিটার্ন করে।
 */
async function uploadImageToImgbb(
  file: Express.Multer.File,
): Promise<{ url: string }> {
  if (!env.IMGBB_API_KEY) {
    throw new AppError(500, "IMGBB_API_KEY is not configured on the server.");
  }

  const formData = new FormData();
  formData.append("image", file.buffer.toString("base64"));

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(env.IMGBB_API_KEY)}`,
    {
      method: "POST",
      body: formData,
    },
  );

  const result = (await response.json()) as ImgbbApiResponse;

  if (!response.ok || !result.success || !result.data?.url) {
    throw new AppError(
      502,
      result.error?.message || "Failed to upload image to ImgBB.",
    );
  }

  return { url: result.data.url };
}

export const uploadService = {
  uploadImageToImgbb,
};
