import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { env } from "../../config/env.js";
import { getStripeClient } from "../../lib/stripe.js";
import { type PaginationMeta } from "../../types/api.types.js";
import { type AuthenticatedUser } from "../../types/express.d.js";
import { AppError } from "../../utils/AppError.js";
import {
  Booking,
  type BookingStatus,
  type PaymentStatus,
} from "../booking/booking.model.js";
import { Payment, type IPayment } from "./payment.model.js";
import {
  type AdminPaymentsQueryInput,
  type CustomerPaymentsQueryInput,
  type InitiatePaymentInput,
  type ManagerPaymentsQueryInput,
  type VerifyPaymentInput,
} from "./payment.validation.js";

// পপুলেটেড ফিল্ডের নিরাপদ তালিকা
const CUSTOMER_SUMMARY_FIELDS = "name email phone image";
const MANAGER_SUMMARY_FIELDS = "name email phone image businessName";
const BOOKING_SUMMARY_FIELDS =
  "eventType eventDate location guestCount bookingStatus paymentStatus packageSnapshot.name";

/**
 * পপুলেটেড কাস্টমার সারসংক্ষেপ টাইপ।
 */
export interface PopulatedPaymentCustomer {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  image?: string;
}

/**
 * পপুলেটেড ম্যানেজার সারসংক্ষেপ টাইপ।
 */
export interface PopulatedPaymentManager extends PopulatedPaymentCustomer {
  businessName?: string;
}

/**
 * পপুলেটেড বুকিং সারসংক্ষেপ টাইপ।
 */
export interface PopulatedPaymentBooking {
  _id: Types.ObjectId;
  eventType: string;
  eventDate: Date;
  location: string;
  guestCount: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  packageSnapshot: {
    name: string;
  };
}

/**
 * পপুলেটেড পেমেন্ট রেসপন্স টাইপ।
 */
export interface IPopulatedPayment extends Omit<
  IPayment,
  "bookingId" | "customerId" | "managerId"
> {
  _id: Types.ObjectId;
  bookingId: PopulatedPaymentBooking;
  customerId: PopulatedPaymentCustomer;
  managerId: PopulatedPaymentManager;
}

/**
 * Stripe Checkout সেশন তৈরির রেসপন্স টাইপ।
 */
export interface InitiatePaymentResult {
  paymentUrl: string;
  sessionId: string;
  transactionId: string;
}

/**
 * পেজিনেটেড পেমেন্ট তালিকার ফলাফল টাইপ।
 */
interface PaginatedPaymentsResult {
  payments: IPopulatedPayment[];
  meta: PaginationMeta;
}

/**
 * পেমেন্ট তালিকা আনার শেয়ার্ড হেল্পার (কাস্টমার, ম্যানেজার ও অ্যাডমিন)।
 */
async function listPayments(
  filter: Record<string, unknown>,
  page: number,
  limit: number,
): Promise<PaginatedPaymentsResult> {
  const skip = (page - 1) * limit;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate<{
        bookingId: PopulatedPaymentBooking;
      }>("bookingId", BOOKING_SUMMARY_FIELDS)
      .populate<{
        customerId: PopulatedPaymentCustomer;
      }>("customerId", CUSTOMER_SUMMARY_FIELDS)
      .populate<{
        managerId: PopulatedPaymentManager;
      }>("managerId", MANAGER_SUMMARY_FIELDS)
      .lean<IPopulatedPayment[]>(),
    Payment.countDocuments(filter),
  ]);

  return {
    payments,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/**
 * Stripe Checkout Session তৈরি করে:
 * শুধু Completed ও Unpaid/Pending বুকিংয়ের জন্যই সার্ভার-হিসাবকৃত পুরো টাকায় পেমেন্ট শুরু হয়।
 */
async function initiatePayment(
  actorUserId: string,
  payload: InitiatePaymentInput,
): Promise<InitiatePaymentResult> {
  const booking = await Booking.findById(payload.bookingId);

  if (!booking) {
    throw new AppError(404, "Booking not found.");
  }

  // শুধুমাত্র বুকিংয়ের মালিক নিজেই পেমেন্ট শুরু করতে পারবে
  if (!booking.customerId.equals(actorUserId)) {
    throw new AppError(403, "You can only initiate payment for your own booking.");
  }

  // বিজনেস রুল: সার্ভিস Completed হওয়ার আগে পেমেন্ট করা যাবে না
  if (booking.bookingStatus !== "Completed") {
    throw new AppError(
      400,
      "Payment is only available after the booking is completed.",
    );
  }

  // ডুপ্লিকেট পেমেন্ট প্রতিরোধ
  if (booking.paymentStatus === "Paid") {
    throw new AppError(409, "This booking has already been paid.");
  }

  const bookingIdStr = booking._id.toString();
  const transactionId = `TXN-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;
  const unitAmountInPoisha = Math.round(booking.totalAmount * 100);
  const stripe = getStripeClient();

  // Stripe-এ Hosted Checkout Session তৈরি (সার্ভারের আসল totalAmount ব্যবহার করে)
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "bdt",
          unit_amount: unitAmountInPoisha,
          product_data: {
            name: booking.packageSnapshot.name,
            description: `${booking.eventType} catering for ${booking.guestCount} guests`,
          },
        },
      },
    ],
    metadata: {
      bookingId: bookingIdStr,
      transactionId,
      customerId: booking.customerId.toString(),
      managerId: booking.managerId.toString(),
    },
    success_url: `${env.CLIENT_URL}/dashboard/customer/bookings/${bookingIdStr}/pay/success?session_id={CHECKOUT_SESSION_ID}&transaction_id=${transactionId}`,
    cancel_url: `${env.CLIENT_URL}/dashboard/customer/bookings/${bookingIdStr}/pay`,
  });

  if (!session.url) {
    throw new AppError(502, "Failed to create Stripe checkout session.");
  }

  // Stripe সেশন সফলভাবে তৈরি হওয়ার পরই ডাটাবেসে Pending পেমেন্ট রেকর্ড সংরক্ষণ করা হয়
  await Payment.create({
    bookingId: booking._id,
    customerId: booking.customerId,
    managerId: booking.managerId,
    transactionId,
    amount: booking.totalAmount,
    method: "stripe",
    status: "Pending",
    gatewayResponse: {
      sessionId: session.id,
      currency: "bdt",
      amountTotal: unitAmountInPoisha,
    },
  });

  // বুকিংয়ের paymentStatus "Pending" হিসেবে চিহ্নিত করা হয় (ক্যানসেল করলে পরে আবার চেষ্টা করা যাবে)
  booking.paymentStatus = "Pending";
  await booking.save();

  return {
    paymentUrl: session.url,
    sessionId: session.id,
    transactionId,
  };
}

/**
 * Stripe সেশন সরাসরি সার্ভার থেকে যাচাই করে পেমেন্ট ও বুকিং "Paid" হিসেবে আপডেট করে।
 */
async function verifyPayment(
  actorUserId: string,
  payload: VerifyPaymentInput,
): Promise<IPopulatedPayment> {
  const stripe = getStripeClient();
  const session = await stripe.checkout.sessions.retrieve(payload.sessionId);

  const transactionId =
    payload.transactionId ?? session.metadata?.transactionId;

  if (!transactionId) {
    throw new AppError(400, "Transaction reference not found in session.");
  }

  const payment = await Payment.findOne({ transactionId });

  if (!payment) {
    throw new AppError(404, "Payment record not found.");
  }

  // শুধু পেমেন্টের মালিক নিজেই তার পেমেন্ট যাচাই করতে পারবে
  if (!payment.customerId.equals(actorUserId)) {
    throw new AppError(403, "You can only verify your own payment.");
  }

  // আগে থেকেই Paid হয়ে থাকলে ডুপ্লিকেট ভেরিফিকেশন আটকে দেওয়া
  if (payment.status === "Paid") {
    throw new AppError(409, "Payment has already been verified.");
  }

  // অন্য বুকিংয়ের Stripe sessionId দিয়ে ভুল পেমেন্ট Paid হওয়া আটকাতে সংরক্ষিত sessionId মিলিয়ে নেওয়া হচ্ছে
  const storedSessionId =
    typeof payment.gatewayResponse?.sessionId === "string"
      ? payment.gatewayResponse.sessionId
      : null;

  if (!storedSessionId || storedSessionId !== session.id) {
    throw new AppError(400, "Stripe session does not match this payment record.");
  }

  if (
    session.metadata?.transactionId &&
    session.metadata.transactionId !== payment.transactionId
  ) {
    throw new AppError(400, "Stripe session transaction does not match.");
  }

  // সেশনের bookingId মেটাডাটা আসল রেকর্ডের সাথে মিলছে কি না তা যাচাই
  if (session.metadata?.bookingId !== payment.bookingId.toString()) {
    throw new AppError(400, "Stripe session does not match this booking.");
  }

  // Stripe-এ পেমেন্ট আসলেই সম্পন্ন হয়েছে কি না তা যাচাই
  if (session.payment_status !== "paid") {
    payment.status = "Failed";
    await payment.save();
    throw new AppError(400, "Payment has not been completed in Stripe.");
  }

  // পরিশোধিত টাকার পরিমাণ সার্ভারের আসল টাকার সাথে মিলছে কি না তা যাচাই
  const expectedAmountInPoisha = Math.round(payment.amount * 100);
  if (session.amount_total !== expectedAmountInPoisha) {
    throw new AppError(400, "Paid amount does not match booking total.");
  }

  // রেস-কন্ডিশন ও ডুপ্লিকেট আপডেট এড়াতে অ্যাটমিকভাবে status !== "Paid" শর্তে আপডেট
  const updatedPayment = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: "Paid" } },
    {
      $set: {
        status: "Paid",
        paidAt: new Date(),
        gatewayResponse: {
          sessionId: session.id,
          paymentStatus: session.payment_status,
          amountTotal: session.amount_total,
          currency: session.currency,
          paymentIntent:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : null,
        },
      },
    },
    { returnDocument: "after" },
  );

  if (!updatedPayment) {
    throw new AppError(409, "Payment has already been verified.");
  }

  // সার্ভার যাচাই সফল হওয়ার পরই বুকিংয়ের paymentStatus "Paid" করা হয়
  await Booking.findByIdAndUpdate(
    payment.bookingId,
    { $set: { paymentStatus: "Paid" } },
    { returnDocument: "after" },
  );

  return findPopulatedPaymentById(updatedPayment._id.toString());
}

/**
 * কাস্টমারের নিজের পেমেন্ট লিস্ট।
 */
async function getCustomerPayments(
  customerId: string,
  query: CustomerPaymentsQueryInput,
): Promise<PaginatedPaymentsResult> {
  const filter: Record<string, unknown> = {
    customerId: new Types.ObjectId(customerId),
  };

  if (query.status) {
    filter.status = query.status;
  }

  return listPayments(filter, query.page, query.limit);
}

/**
 * ম্যানেজারের প্রাপ্ত/পেন্ডিং পেমেন্ট লিস্ট।
 */
async function getManagerPayments(
  managerId: string,
  query: ManagerPaymentsQueryInput,
): Promise<PaginatedPaymentsResult> {
  const filter: Record<string, unknown> = {
    managerId: new Types.ObjectId(managerId),
  };

  if (query.status) {
    filter.status = query.status;
  }

  return listPayments(filter, query.page, query.limit);
}

/**
 * অ্যাডমিনের জন্য প্ল্যাটফর্মের সব লেনদেনের তালিকা।
 */
async function getAllPaymentsForAdmin(
  query: AdminPaymentsQueryInput,
): Promise<PaginatedPaymentsResult> {
  const filter: Record<string, unknown> = {};

  if (query.status) {
    filter.status = query.status;
  }

  return listPayments(filter, query.page, query.limit);
}

/**
 * আইডি অনুযায়ী একটি পপুলেটেড পেমেন্ট খুঁজে আনে (ইন্টারনাল হেল্পার)।
 */
async function findPopulatedPaymentById(
  id: string,
): Promise<IPopulatedPayment> {
  const payment = await Payment.findById(id)
    .populate<{
      bookingId: PopulatedPaymentBooking;
    }>("bookingId", BOOKING_SUMMARY_FIELDS)
    .populate<{
      customerId: PopulatedPaymentCustomer;
    }>("customerId", CUSTOMER_SUMMARY_FIELDS)
    .populate<{
      managerId: PopulatedPaymentManager;
    }>("managerId", MANAGER_SUMMARY_FIELDS)
    .lean<IPopulatedPayment | null>();

  if (!payment) {
    throw new AppError(404, "Payment not found.");
  }

  return payment;
}

/**
 * আইডি অনুযায়ী একটি নির্দিষ্ট পেমেন্টের বিস্তারিত তথ্য আনে (ownership যাচাইসহ)।
 */
async function getPaymentById(
  id: string,
  actor: AuthenticatedUser,
): Promise<IPopulatedPayment> {
  const payment = await findPopulatedPaymentById(id);

  const isOwnerCustomer = payment.customerId._id.toString() === actor.id;
  const isAssignedManager = payment.managerId._id.toString() === actor.id;

  if (actor.role !== "admin" && !isOwnerCustomer && !isAssignedManager) {
    throw new AppError(403, "You do not have permission to view this payment.");
  }

  return payment;
}

export const paymentService = {
  initiatePayment,
  verifyPayment,
  getCustomerPayments,
  getManagerPayments,
  getAllPaymentsForAdmin,
  getPaymentById,
};
