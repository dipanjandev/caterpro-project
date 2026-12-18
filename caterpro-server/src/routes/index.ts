import { Router } from "express";
import { availabilityRouter } from "../modules/availability/availability.route.js";

// সব /api/v1 মডিউল রাউট এক জায়গায় যুক্ত করার জন্য সেন্ট্রাল রাউটার
const router: Router = Router();

// প্র্যাকটিস রাউট: সার্ভার অ্যাভেইলেবিলিটি চেক করার জন্য
router.use("/availability", availabilityRouter);

export default router;
