import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { requireRole, verifyAuth } from "../../middlewares/auth.js";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "./category.controller.js";

/**
 * পাবলিক কলারদের জন্য GET /categories উন্মুক্ত রাখে,
 * তবে includeInactive=true চাইলে শুধুমাত্র admin রোলকে অনুমতি দেয়।
 */
function requireAdminIfIncludeInactive(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.query.includeInactive !== "true") {
    next();
    return;
  }

  void verifyAuth(req, res, (error: unknown) => {
    if (error) {
      next(error);
      return;
    }

    requireRole(["admin"])(req, res, next);
  });
}

// /api/v1/categories সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const categoryRouter: Router = Router();

// সব অ্যাক্টিভ ক্যাটাগরি দেখার পাবলিক এন্ডপয়েন্ট (অ্যাডমিন includeInactive=true দিয়ে সব দেখতে পারে)
categoryRouter.get("/", requireAdminIfIncludeInactive, getCategories);

// নতুন ক্যাটাগরি তৈরির অ্যাডমিন এন্ডপয়েন্ট
categoryRouter.post("/", verifyAuth, requireRole(["admin"]), createCategory);

// ক্যাটাগরি আপডেট বা Active/Inactive টগলের অ্যাডমিন এন্ডপয়েন্ট
categoryRouter.patch(
  "/:id",
  verifyAuth,
  requireRole(["admin"]),
  updateCategory,
);

// ক্যাটাগরি নিরাপদ ডিলিট বা ডিঅ্যাক্টিভেট করার অ্যাডমিন এন্ডপয়েন্ট
categoryRouter.delete(
  "/:id",
  verifyAuth,
  requireRole(["admin"]),
  deleteCategory,
);

export { categoryRouter };
