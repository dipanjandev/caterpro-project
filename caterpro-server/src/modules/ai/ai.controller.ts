import { type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser } from "../../middlewares/auth.js";
import { type ApiSuccessResponse } from "../../types/api.types.js";
import { type AiChatResult, aiService } from "./ai.service.js";
import { chatRequestSchema } from "./ai.validation.js";

/**
 * POST /api/v1/ai/chat কন্ট্রোলার:
 * লগইনকৃত ইউজারের পরিচয় verifyAuth থেকে নিয়ে মেসেজ ও হিস্ট্রি ভ্যালিডেট করে
 * এবং CaterPro Assistant-এর উত্তর পাঠায়।
 */
export async function chatWithAssistant(
  req: Request,
  res: Response<ApiSuccessResponse<AiChatResult>>,
  next: NextFunction,
): Promise<void> {
  try {
    const authenticatedUser = getAuthenticatedUser(req);
    const validatedPayload = chatRequestSchema.parse(req.body);
    const result = await aiService.chatWithAssistant(
      validatedPayload,
      authenticatedUser,
    );

    res.status(200).json({
      success: true,
      message: "Assistant response generated successfully.",
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
}
