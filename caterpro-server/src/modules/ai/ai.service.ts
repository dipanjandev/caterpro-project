import { Types } from "mongoose";
import { env } from "../../config/env.js";
import { getGeminiClient } from "../../lib/gemini.js";
import { type AuthenticatedUser } from "../../types/express.d.js";
import { AppError } from "../../utils/AppError.js";
import { Booking, type IBooking } from "../booking/booking.model.js";
import { type IPackage, Package } from "../package/package.model.js";
import { type IPayment, Payment } from "../payment/payment.model.js";
import { User } from "../user/user.model.js";
import { type ChatRequestInput } from "./ai.validation.js";

/**
 * populate হওয়া ক্যাটাগরির সংক্ষিপ্ত টাইপ।
 */
interface PopulatedCategorySummary {
  _id: Types.ObjectId;
  name: string;
}

type GroundedPackage = Omit<IPackage, "categoryId"> & {
  _id: Types.ObjectId;
  categoryId: PopulatedCategorySummary | null;
};

/**
 * লগইনকৃত ইউজারের নিজস্ব বুকিংয়ের সংক্ষিপ্ত ও নন-PII টাইপ।
 */
type UserBookingSummary = Pick<
  IBooking,
  | "eventType"
  | "eventDate"
  | "guestCount"
  | "totalAmount"
  | "bookingStatus"
  | "paymentStatus"
  | "createdAt"
> & {
  _id: Types.ObjectId;
  packageSnapshot: Pick<IBooking["packageSnapshot"], "name">;
};

/**
 * পেমেন্টের সাথে populate হওয়া নিজস্ব বুকিংয়ের সংক্ষিপ্ত টাইপ।
 */
interface PopulatedPaymentBookingSummary {
  _id: Types.ObjectId;
  eventType: string;
  packageSnapshot: {
    name: string;
  };
}

/**
 * লগইনকৃত ইউজারের নিজস্ব পেমেন্টের সংক্ষিপ্ত ও নন-PII টাইপ।
 * কোনো Stripe session/transaction ID বা gatewayResponse এখানে নেওয়া হয় না।
 */
type UserPaymentSummary = Pick<
  IPayment,
  "amount" | "status" | "method" | "paidAt" | "createdAt"
> & {
  _id: Types.ObjectId;
  bookingId: PopulatedPaymentBookingSummary | null;
};

const MAX_PERSONAL_BOOKINGS = 5;
const MAX_PERSONAL_PAYMENTS = 3;

/**
 * AI রেসপন্সের সাথে পাঠানো ক্লিকেবল রিকমেন্ডেড প্যাকেজের গঠন।
 * প্রতিটি মান সরাসরি MongoDB থেকে নেওয়া হয়, AI থেকে নয়।
 */
export interface RecommendedPackageCard {
  _id: string;
  name: string;
  categoryName: string;
  pricePerPerson: number;
  minGuestCount: number;
  image: string;
  isFeatured: boolean;
}

/**
 * AI চ্যাট সার্ভিসের রিটার্ন টাইপ।
 */
export interface AiChatResult {
  reply: string;
  recommendedPackages: RecommendedPackageCard[];
}

/**
 * তারিখকে AI ও ইউজারের পড়ার উপযোগী YYYY-MM-DD ফরম্যাটে রূপান্তর করে।
 */
function formatShortDate(value: Date | undefined): string {
  if (!value) {
    return "N/A";
  }

  return new Date(value).toISOString().slice(0, 10);
}

/**
 * Gemini-কে পাঠানোর জন্য MongoDB-এর আসল প্যাকেজ তালিকা টেক্সটে রূপান্তর করে।
 * এতে কোনো প্রাইভেট ইউজার বা ম্যানেজার তথ্য (email/phone) যুক্ত করা হয় না।
 */
function formatPackagesContext(packages: GroundedPackage[]): string {
  if (packages.length === 0) {
    return "Currently there are no available catering packages in the database.";
  }

  return packages
    .map((pkg, index) => {
      const categoryName = pkg.categoryId?.name ?? "General";
      const menuSummary =
        pkg.menuItems.length > 0
          ? pkg.menuItems
              .map((item) => `${item.name} (${item.foodCategory})`)
              .join(", ")
          : "No menu items listed";

      const shortDescription = pkg.description.slice(0, 220);

      return [
        `${index + 1}. Name: ${pkg.name}`,
        `   - Category: ${categoryName}`,
        `   - Price per person: ৳${pkg.pricePerPerson} BDT (fixed, no negotiation)`,
        `   - Minimum guests: ${pkg.minGuestCount}`,
        `   - Featured: ${pkg.isFeatured ? "Yes" : "No"}`,
        `   - Menu items: ${menuSummary}`,
        `   - Description: ${shortDescription}`,
      ].join("\n");
    })
    .join("\n\n");
}

/**
 * শুধু লগইনকৃত ইউজারের নিজস্ব বুকিং ও সর্বশেষ পেমেন্টের নন-PII সারাংশ তৈরি করে।
 * এখানে কোনো email, phone, ঠিকানা, Stripe transaction ID বা অন্য ইউজারের তথ্য থাকে না।
 */
function formatPersonalContext(
  user: AuthenticatedUser,
  bookings: UserBookingSummary[],
  payments: UserPaymentSummary[],
): string {
  const bookingLines =
    bookings.length === 0
      ? ["   No bookings found for this account yet."]
      : bookings.map((booking, index) => {
          const packageName = booking.packageSnapshot?.name ?? "Catering Package";
          return [
            `   ${index + 1}. Package: ${packageName}`,
            `      - Event type: ${booking.eventType}`,
            `      - Event date: ${formatShortDate(booking.eventDate)}`,
            `      - Guests: ${booking.guestCount}`,
            `      - Total amount: ৳${booking.totalAmount} BDT`,
            `      - Booking status: ${booking.bookingStatus}`,
            `      - Payment status: ${booking.paymentStatus}`,
            `      - Requested on: ${formatShortDate(booking.createdAt)}`,
          ].join("\n");
        });

  const paymentLines =
    payments.length === 0
      ? ["   No payment records found for this account yet."]
      : payments.map((payment, index) => {
          const packageName =
            payment.bookingId?.packageSnapshot?.name ?? "Catering Package";
          const eventType = payment.bookingId?.eventType ?? "Event";
          const dateLabel = payment.paidAt
            ? `Paid on: ${formatShortDate(payment.paidAt)}`
            : `Recorded on: ${formatShortDate(payment.createdAt)}`;

          return [
            `   ${index + 1}. Package: ${packageName} (${eventType})`,
            `      - Amount: ৳${payment.amount} BDT`,
            `      - Method: ${payment.method}`,
            `      - Status: ${payment.status}`,
            `      - ${dateLabel}`,
          ].join("\n");
        });

  return [
    `Signed-in user: ${user.name} (role: ${user.role})`,
    `Recent personal bookings (latest ${MAX_PERSONAL_BOOKINGS}, newest first):`,
    ...bookingLines,
    "",
    `Recent personal payments (latest ${MAX_PERSONAL_PAYMENTS}, newest first):`,
    ...paymentLines,
  ].join("\n");
}

/**
 * AI যাতে কখনো বানানো দাম, ভুল স্ট্যাটাস বা অন্য কারো প্রাইভেট তথ্য না বলে
 * সেজন্য কঠোর System Instruction তৈরি করে।
 */
function buildSystemInstruction(
  packagesContext: string,
  personalContext: string,
): string {
  return [
    "You are CaterPro Assistant, a helpful, concise catering advisor for the CaterPro platform.",
    "STRICT RULES:",
    "1. Answer package questions ONLY using the real available packages provided in the catalog below.",
    "2. NEVER invent, guess, or modify package names, prices, minimum guest counts, menu items, availability, booking statuses, or payment records.",
    "3. Currency is BDT (৳). Every package has a fixed per-person price. Total cost = pricePerPerson × guestCount.",
    "4. CaterPro business rules: No bargaining/negotiation and no partial payments. Customers pay the full amount online via Stripe ONLY after the catering service is marked Completed.",
    "5. Booking lifecycle: Pending (waiting for manager review) -> Confirmed (accepted by manager) -> Preparation -> In Progress -> Completed (ready for full Stripe payment). A booking may also be Rejected or Cancelled.",
    "6. PERSONAL ACCOUNT DATA: You have ONLY the currently signed-in user's own recent bookings and payments below. You may answer their questions about whether the manager accepted their booking, their booking progress, and their last payment status strictly from that section.",
    "7. STRICT PRIVACY: NEVER reveal, infer, or claim access to any other user's, customer's, manager's, or admin's personal information, bookings, payments, emails, phone numbers, transaction IDs, or platform-wide admin analytics. If asked for anyone else's data or admin data, politely refuse and state that you can only share their own booking/payment status and CaterPro catering packages.",
    "8. If the user asks for a package that does not match any item in the catalog, clearly say no exact match is currently available and suggest the closest real options.",
    "9. When recommending a package, always mention its exact package name from the catalog so the UI can link to it.",
    "10. Reply in the same language the user writes in (Bengali or English). Keep replies friendly, structured, and brief.",
    "11. For topics completely unrelated to CaterPro packages, bookings, or payments, politely explain what you can help with.",
    "",
    "SIGNED-IN USER'S PERSONAL DATA (Strictly scoped to this user only, live from MongoDB):",
    personalContext,
    "",
    "AVAILABLE PACKAGES CATALOG (Live from MongoDB):",
    packagesContext,
  ].join("\n");
}

/**
 * AI উত্তরে যেসব আসল প্যাকেজের নাম এসেছে, সেগুলো MongoDB তালিকা থেকে তুলে আনে (সর্বোচ্চ ৪টি)।
 * এতে ফ্রন্টএন্ডে সবসময় ডাটাবেসের আসল দাম ও লিংক দেখানো নিশ্চিত হয়।
 */
function extractRecommendedPackages(
  reply: string,
  packages: GroundedPackage[],
): RecommendedPackageCard[] {
  const normalizedReply = reply.toLowerCase();
  const matched: RecommendedPackageCard[] = [];

  for (const pkg of packages) {
    const normalizedName = pkg.name.trim().toLowerCase();
    if (!normalizedName || !normalizedReply.includes(normalizedName)) {
      continue;
    }

    matched.push({
      _id: pkg._id.toString(),
      name: pkg.name,
      categoryName: pkg.categoryId?.name ?? "General",
      pricePerPerson: pkg.pricePerPerson,
      minGuestCount: pkg.minGuestCount,
      image: pkg.image,
      isFeatured: pkg.isFeatured,
    });

    if (matched.length >= 4) {
      break;
    }
  }

  return matched;
}

/**
 * POST /api/v1/ai/chat সার্ভিস:
 * অ্যাক্টিভ ম্যানেজারদের আসল প্যাকেজ এবং শুধু লগইনকৃত ইউজারের নিজস্ব
 * বুকিং/পেমেন্ট সারাংশ MongoDB থেকে এনে Gemini API-তে পাঠায়।
 */
async function chatWithAssistant(
  payload: ChatRequestInput,
  authenticatedUser: AuthenticatedUser,
): Promise<AiChatResult> {
  // প্রথমে API key আছে কি না নিশ্চিত করা হচ্ছে যাতে অকারণে ডাটাবেস কুয়েরি না চলে
  const ai = getGeminiClient();

  const userObjectId = new Types.ObjectId(authenticatedUser.id);

  // পাবলিক প্যাকেজ, ইউজারের নিজস্ব বুকিং ও নিজস্ব পেমেন্ট একসাথে আনা হচ্ছে
  // প্রতিটি ব্যক্তিগত কুয়েরি কঠোরভাবে customerId: req.user.id দিয়ে সীমাবদ্ধ
  const [activeManagerIds, userBookings, userPayments] = await Promise.all([
    User.distinct("_id", {
      role: "manager",
      isActive: true,
    }),
    Booking.find({ customerId: userObjectId })
      .select(
        "packageSnapshot.name eventType eventDate guestCount totalAmount bookingStatus paymentStatus createdAt",
      )
      .sort({ createdAt: -1 })
      .limit(MAX_PERSONAL_BOOKINGS)
      .lean<UserBookingSummary[]>(),
    Payment.find({ customerId: userObjectId })
      .select("bookingId amount status method paidAt createdAt")
      .populate<{ bookingId: PopulatedPaymentBookingSummary | null }>(
        "bookingId",
        "packageSnapshot.name eventType",
      )
      .sort({ paidAt: -1, createdAt: -1 })
      .limit(MAX_PERSONAL_PAYMENTS)
      .lean<UserPaymentSummary[]>(),
  ]);

  const packages: GroundedPackage[] =
    activeManagerIds.length === 0
      ? []
      : await Package.find({
          managerId: { $in: activeManagerIds },
          isAvailable: true,
          isArchived: false,
        })
          .populate<{ categoryId: PopulatedCategorySummary | null }>(
            "categoryId",
            "name",
          )
          .sort({ isFeatured: -1, createdAt: -1 })
          .lean<GroundedPackage[]>();

  const packagesContext = formatPackagesContext(packages);
  const personalContext = formatPersonalContext(
    authenticatedUser,
    userBookings,
    userPayments,
  );
  const systemInstruction = buildSystemInstruction(
    packagesContext,
    personalContext,
  );

  // আগের চ্যাট হিস্ট্রি ও বর্তমান মেসেজ Gemini ফরম্যাটে সাজানো হচ্ছে
  const contents = [
    ...payload.history.map((item) => ({
      role: item.role,
      parts: [{ text: item.text }],
    })),
    {
      role: "user" as const,
      parts: [{ text: payload.message }],
    },
  ];

  try {
    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents,
      config: {
        systemInstruction,
        temperature: 0.3,
      },
    });

    const reply = response.text?.trim();

    if (!reply) {
      throw new AppError(
        502,
        "CaterPro Assistant could not generate a response. Please try again.",
      );
    }

    const recommendedPackages = extractRecommendedPackages(reply, packages);

    return {
      reply,
      recommendedPackages,
    };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }

    const errorMessage =
      error instanceof Error ? error.message : "Unknown Gemini API error";
    console.error("Gemini API error:", errorMessage);

    throw new AppError(
      502,
      "CaterPro Assistant is temporarily unavailable. Please try again shortly.",
    );
  }
}

export const aiService = {
  chatWithAssistant,
};
