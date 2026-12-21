import { Router } from "express";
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
// TODO: সিকিউরিটি ধাপে verifyAuth, requireRole(["customer", "manager"]) ও booking ownership চেক যুক্ত করতে হবে।
paymentRouter.post("/initiate", initiatePayment);

// Stripe Checkout সেশন সার্ভার-সাইডে যাচাই করার এন্ডপয়েন্ট
// TODO: সিকিউরিটি ধাপে verifyAuth ও ownership চেক যুক্ত করতে হবে।
paymentRouter.post("/verify", verifyPayment);

// নিজের পেমেন্ট হিস্ট্রি (অবশ্যই /:id রুটের ওপরে রাখতে হবে)
// TODO: সিকিউরিটি ধাপে verifyAuth ও requireRole(["customer", "manager"]) যুক্ত করতে হবে।
paymentRouter.get("/my", getCustomerPayments);

// ম্যানেজারের পেমেন্ট তালিকা (অবশ্যই /:id রুটের ওপরে রাখতে হবে)
// TODO: সিকিউরিটি ধাপে verifyAuth ও requireRole(["manager"]) যুক্ত করতে হবে।
paymentRouter.get("/manager", getManagerPayments);

// অ্যাডমিনের সব লেনদেনের তালিকা
// TODO: সিকিউরিটি ধাপে verifyAuth ও requireRole(["admin"]) যুক্ত করতে হবে।
paymentRouter.get("/", getAllPaymentsForAdmin);

// আইডি অনুযায়ী একটি নির্দিষ্ট পেমেন্টের বিস্তারিত তথ্য
// TODO: সিকিউরিটি ধাপে verifyAuth ও ownership চেক (customer / manager / admin) যুক্ত করতে হবে।
paymentRouter.get("/:id", getPaymentById);

export { paymentRouter };
