import express, { type Request, type Response, type Router } from "express";
import type { ApiSuccessResponse } from "../../types/api.types.js";

// সার্ভার অ্যাভেইলেবিলিটি টেস্ট করার জন্য রাউটার
export const availabilityRouter: Router = express.Router();

// GET /api/v1/availability: স্ট্যান্ডার্ড JSON ফরম্যাটে রেসপন্স পাঠায়
availabilityRouter.get("/", (_req: Request, res: Response) => {
  const response: ApiSuccessResponse<{ available: boolean }> = {
    success: true,
    message: "Server is available now testing",
    data: {
      available: true,
    },
  };

  res.status(200).json(response);
});
