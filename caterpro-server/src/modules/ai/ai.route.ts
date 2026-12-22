import { Router } from "express";
import { chatWithAssistant } from "./ai.controller.js";

// /api/v1/ai সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const aiRouter: Router = Router();

// পাবলিক AI চ্যাটবট রাউট: শুধু অ্যাক্টিভ প্যাকেজের ওপর ভিত্তি করে উত্তর দেয়
aiRouter.post("/chat", chatWithAssistant);

export { aiRouter };
