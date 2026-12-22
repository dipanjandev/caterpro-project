import { Types } from "mongoose";
import { env } from "../../config/env.js";
import { getGeminiClient } from "../../lib/gemini.js";
import { AppError } from "../../utils/AppError.js";
import { type IPackage, Package } from "../package/package.model.js";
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
 * AI যাতে কখনো বানানো দাম বা অপ্রাপ্য প্যাকেজ না বলে সেজন্য কঠোর System Instruction তৈরি করে।
 */
function buildSystemInstruction(packagesContext: string): string {
  return [
    "You are CaterPro Assistant, a helpful, concise catering advisor for the CaterPro platform.",
    "STRICT RULES:",
    "1. Answer ONLY using the real available packages provided in the catalog below.",
    "2. NEVER invent, guess, or modify package names, prices, minimum guest counts, menu items, or availability.",
    "3. Currency is BDT (৳). Every package has a fixed per-person price. Total cost = pricePerPerson × guestCount.",
    "4. CaterPro business rules: No bargaining/negotiation and no partial payments. Customers pay the full amount online via Stripe ONLY after the catering service is marked Completed.",
    "5. If the user asks for something that does not match any package in the catalog, clearly say no exact match is currently available and suggest the closest real options from the catalog.",
    "6. When recommending a package, always mention its exact package name from the catalog so the UI can link to it.",
    "7. Reply in the same language the user writes in (Bengali or English). Keep replies friendly, structured, and brief.",
    "8. If asked about private user accounts, bookings, payments, or unrelated topics, politely clarify that you can only assist with CaterPro catering packages, menus, and pricing.",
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
 * অ্যাক্টিভ ম্যানেজারদের আসল প্যাকেজ MongoDB থেকে এনে Gemini API-তে পাঠায়
 * এবং গ্রাউন্ডেড উত্তর ও ম্যাচ করা প্যাকেজ কার্ড রিটার্ন করে।
 */
async function chatWithAssistant(
  payload: ChatRequestInput,
): Promise<AiChatResult> {
  // প্রথমে API key আছে কি না নিশ্চিত করা হচ্ছে যাতে অকারণে ডাটাবেস কুয়েরি না চলে
  const ai = getGeminiClient();

  // পাবলিক প্যাকেজ ফিল্টারের মতোই শুধু অ্যাক্টিভ ম্যানেজারদের প্যাকেজ নেওয়া হচ্ছে
  const activeManagerIds = await User.distinct("_id", {
    role: "manager",
    isActive: true,
  });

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
  const systemInstruction = buildSystemInstruction(packagesContext);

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
