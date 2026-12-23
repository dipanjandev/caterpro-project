import { Router } from "express";
import { verifyAuth } from "../../middlewares/auth.js";
import { chatWithAssistant } from "./ai.controller.js";

// /api/v1/ai সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const aiRouter: Router = Router();

// প্রোটেক্টেড AI চ্যাটবট রাউট: শুধু লগইনকৃত ইউজাররা অ্যাক্টিভ প্যাকেজ ও নিজের বুকিং/পেমেন্ট তথ্য জানতে পারবে
aiRouter.post("/chat", verifyAuth, chatWithAssistant);

export { aiRouter };
