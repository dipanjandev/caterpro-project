import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import multer from "multer";
import { AppError } from "../../utils/AppError.js";
import { uploadImage } from "./upload.controller.js";

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

// ডিস্কে সেভ না করে সরাসরি মেমোরিতে ফাইল রেখে ImgBB-তে পাঠানোর জন্য কনফিগারেশন
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      callback(
        new AppError(400, "Only JPG, PNG, and WebP images are allowed."),
      );
      return;
    }
    callback(null, true);
  },
});

/**
 * Multer-এর ফাইল সাইজ/ফিল্ড এররকে স্ট্যান্ডার্ড AppError(400)-এ রূপান্তর করে।
 */
function handleSingleImageUpload(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  upload.single("image")(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        next(new AppError(400, "Image size must be 2 MB or smaller."));
        return;
      }
      next(new AppError(400, error.message));
      return;
    }

    if (error) {
      next(error);
      return;
    }

    next();
  });
}

export const uploadRouter: Router = Router();

// POST /api/v1/upload
uploadRouter.post("/", handleSingleImageUpload, uploadImage);
