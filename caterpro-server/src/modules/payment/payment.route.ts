import { Router } from "express";
import { requireRole, verifyAuth } from "../../middlewares/auth.js";
import {
  getAllPaymentsForAdmin,
  getCustomerPayments,
  getManagerPayments,
  getPaymentById,
  initiatePayment,
  verifyPayment,
} from "./payment.controller.js";

// /api/v1/payments সংক্রান্ত সব রুট এই রাউটারে রাখা হচ্ছে
const paymentRouter: Router = Router();

// Completed বুকিংয়ের জন্য Stripe Checkout Session তৈরির এন্ডপয়েন্ট
paymentRouter.post(
  "/initiate",
  verifyAuth,
  requireRole(["customer", "manager"]),
  initiatePayment,
);

// Stripe Checkout সেশন সার্ভার-সাইডে যাচাই করার এন্ডপয়েন্ট
paymentRouter.post(
  "/verify",
  verifyAuth,
  requireRole(["customer", "manager"]),
  verifyPayment,
);

// নিজের পেমেন্ট হিস্ট্রি (অবশ্যই /:id রুটের ওপরে রাখতে হবে)
paymentRouter.get(
  "/my",
  verifyAuth,
  requireRole(["customer", "manager"]),
  getCustomerPayments,
);

// ম্যানেজারের পেমেন্ট তালিকা (অবশ্যই /:id রুটের ওপরে রাখতে হবে)
paymentRouter.get(
  "/manager",
  verifyAuth,
  requireRole(["manager"]),
  getManagerPayments,
);

// অ্যাডমিনের সব লেনদেনের তালিকা
paymentRouter.get("/", verifyAuth, requireRole(["admin"]), getAllPaymentsForAdmin);

// আইডি অনুযায়ী একটি নির্দিষ্ট পেমেন্টের বিস্তারিত তথ্য (ownership যাচাই সার্ভিসে হয়)
paymentRouter.get("/:id", verifyAuth, getPaymentById);

export { paymentRouter };
