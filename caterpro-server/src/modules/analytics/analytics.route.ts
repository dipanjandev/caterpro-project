import { Router } from "express";
import {
  getAdminAnalytics,
  getCustomerAnalytics,
  getManagerAnalytics,
} from "./analytics.controller.js";

// /api/v1/analytics সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const analyticsRouter: Router = Router();

// কাস্টমার ড্যাশবোর্ড অ্যানালিটিক্স
// TODO: সিকিউরিটি ধাপে verifyAuth, requireRole(["customer", "manager", "admin"]) ও req.user.id যুক্ত করতে হবে।
analyticsRouter.get("/customer", getCustomerAnalytics);

// ম্যানেজার ড্যাশবোর্ড অ্যানালিটিক্স
// TODO: সিকিউরিটি ধাপে verifyAuth, requireRole(["manager", "admin"]) ও req.user.id যুক্ত করতে হবে।
analyticsRouter.get("/manager", getManagerAnalytics);

// অ্যাডমিন প্ল্যাটফর্ম-ওয়াইড অ্যানালিটিক্স
// TODO: সিকিউরিটি ধাপে verifyAuth ও requireRole(["admin"]) যুক্ত করতে হবে।
analyticsRouter.get("/admin", getAdminAnalytics);

export { analyticsRouter };
