import { Router } from "express";
import { availabilityRouter } from "../modules/availability/availability.route.js";
import { bookingRouter } from "../modules/booking/booking.route.js";
import { categoryRouter } from "../modules/category/category.route.js";
import { packageRouter } from "../modules/package/package.route.js";
import { uploadRouter } from "../modules/upload/upload.route.js";
import { userRouter } from "../modules/user/user.route.js";
import { paymentRouter } from "../modules/payment/payment.route.js";
import { analyticsRouter } from "../modules/analytics/analytics.route.js";
import { reviewRouter } from "../modules/review/review.route.js";
import { aiRouter } from "../modules/ai/ai.route.js";

// সব /api/v1 মডিউল রাউট এক জায়গায় যুক্ত করার জন্য সেন্ট্রাল রাউটার
const router: Router = Router();

// প্র্যাকটিস রাউট: সার্ভার অ্যাভেইলেবিলিটি চেক করার জন্য
router.use("/availability", availabilityRouter);

// (/api/v1/users) ইউজার ও প্রোফাইল মডিউলের রাউট
router.use("/users", userRouter);

// (/api/v1/categories) ক্যাটাগরি মডিউলের সব রাউট
router.use("/categories", categoryRouter);

// (/api/v1/packages) ক্যাটারিং প্যাকেজ মডিউলের সব রাউট
router.use("/packages", packageRouter);

// (/api/v1/bookings) ক্যাটারিং বুকিং মডিউলের সব রাউট
router.use("/bookings", bookingRouter);

// (/api/v1/payments) Stripe পেমেন্ট মডিউলের সব রাউট
router.use("/payments", paymentRouter);

// (/api/v1/reviews) রিভিউ ও টেস্টিমোনিয়াল মডিউলের সব রাউট
router.use("/reviews", reviewRouter);

// (/api/v1/analytics) ড্যাশবোর্ড অ্যানালিটিক্স মডিউলের সব রাউট
router.use("/analytics", analyticsRouter);

// (/api/v1/ai) CaterPro Assistant AI চ্যাটবট মডিউলের রাউট
router.use("/ai", aiRouter);

// আপলোড এর রাউট
router.use("/upload", uploadRouter);

export default router;
