import { Router } from "express";
import { requireRole, verifyAuth } from "../../middlewares/auth.js";
import {
  getAdminAnalytics,
  getCustomerAnalytics,
  getManagerAnalytics,
} from "./analytics.controller.js";

// /api/v1/analytics সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const analyticsRouter: Router = Router();

// কাস্টমার ড্যাশবোর্ড অ্যানালিটিক্স (নিজের বুকিংয়ের মধ্যে সীমাবদ্ধ)
analyticsRouter.get(
  "/customer",
  verifyAuth,
  requireRole(["customer", "manager", "admin"]),
  getCustomerAnalytics,
);

// ম্যানেজার ড্যাশবোর্ড অ্যানালিটিক্স (নিজের প্যাকেজ/বুকিংয়ের মধ্যে সীমাবদ্ধ)
analyticsRouter.get(
  "/manager",
  verifyAuth,
  requireRole(["manager", "admin"]),
  getManagerAnalytics,
);

// অ্যাডমিন প্ল্যাটফর্ম-ওয়াইড অ্যানালিটিক্স
analyticsRouter.get(
  "/admin",
  verifyAuth,
  requireRole(["admin"]),
  getAdminAnalytics,
);

export { analyticsRouter };
