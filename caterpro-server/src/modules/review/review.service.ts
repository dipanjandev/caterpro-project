import { Types } from "mongoose";
import { type PaginationMeta } from "../../types/api.types.js";
import { AppError } from "../../utils/AppError.js";
import { Booking } from "../booking/booking.model.js";
import { Package } from "../package/package.model.js";
import { type IReview, Review } from "./review.model.js";
import {
  type CreateReviewInput,
  type PackageReviewsQueryInput,
  type TestimonialsQueryInput,
} from "./review.validation.js";

// পাবলিক রিভিউ ও টেস্টিমোনিয়ালে ব্যক্তিগত ইমেইল/ফোন বাদ দিয়ে শুধু নিরাপদ ফিল্ড প্রকাশ করা হয়
const PUBLIC_CUSTOMER_FIELDS = "name image";
const PUBLIC_PACKAGE_FIELDS = "name";
const PUBLIC_BOOKING_FIELDS = "eventType";

/**
 * পাবলিক রিভিউ রেসপন্সে পপুলেট হওয়া কাস্টমারের সংক্ষিপ্ত ও নিরাপদ টাইপ।
 */
export interface PopulatedReviewCustomer {
  _id: Types.ObjectId;
  name: string;
  image?: string;
}

/**
 * টেস্টিমোনিয়ালে পপুলেট হওয়া প্যাকেজের সংক্ষিপ্ত টাইপ।
 */
export interface PopulatedReviewPackage {
  _id: Types.ObjectId;
  name: string;
}

/**
 * টেস্টিমোনিয়ালে পপুলেট হওয়া বুকিংয়ের সংক্ষিপ্ত টাইপ।
 */
export interface PopulatedReviewBooking {
  _id: Types.ObjectId;
  eventType: string;
}

/**
 * কাস্টমার তথ্যসহ পপুলেট করা রিভিউ টাইপ (প্যাকেজ রিভিউ তালিকার জন্য)।
 */
export interface IPopulatedReview extends Omit<IReview, "customerId"> {
  _id: Types.ObjectId;
  customerId: PopulatedReviewCustomer;
}

/**
 * হোম পেজ টেস্টিমোনিয়ালের পপুলেট করা টাইপ (কাস্টমার, প্যাকেজ ও ইভেন্ট টাইপসহ)।
 */
export interface IPopulatedTestimonial extends Omit<
  IReview,
  "customerId" | "packageId" | "bookingId"
> {
  _id: Types.ObjectId;
  customerId: PopulatedReviewCustomer;
  packageId: PopulatedReviewPackage;
  bookingId: PopulatedReviewBooking;
}

/**
 * প্যাকেজ রিভিউয়ের গড় রেটিং ও মোট সংখ্যার সারসংক্ষেপ টাইপ।
 */
export interface PackageReviewSummary {
  averageRating: number;
  totalReviews: number;
}

/**
 * GET /api/v1/reviews/package/:packageId রেসপন্সের মূল ডেটা টাইপ।
 */
export interface PackageReviewsData {
  reviews: IPopulatedReview[];
  summary: PackageReviewSummary;
}

interface PackageReviewsServiceResult extends PackageReviewsData {
  meta: PaginationMeta;
}

interface RatingAggregateRow {
  _id: null;
  averageRating: number;
  totalReviews: number;
}

/**
 * MongoDB duplicate key (কোড 11000) এরর কি না তা টাইপ-সেফভাবে যাচাই করে।
 */
function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

/**
 * নতুন কাস্টমার রিভিউ তৈরি করে:
 * ১) বুকিং বিদ্যমান কি না ও কাস্টমারের নিজের কি না যাচাই করে,
 * ২) বুকিং স্ট্যাটাস "Completed" না হলে রিভিউ জমা দিতে বাধা দেয়,
 * ৩) প্রতি বুকিংয়ে সর্বোচ্চ ১টি রিভিউ নিশ্চিত করে,
 * ৪) ক্লায়েন্ট থেকে packageId না নিয়ে সরাসরি বুকিং রেকর্ড থেকে নেয়।
 */
async function createReview(
  payload: CreateReviewInput,
): Promise<IPopulatedReview> {
  const booking = await Booking.findById(payload.bookingId);

  if (!booking) {
    throw new AppError(404, "Booking not found.");
  }

  // TODO: সিকিউরিটি ধাপে verifyAuth যুক্ত হলে payload.customerId-এর বদলে req.user.id দিয়ে ownership যাচাই হবে।
  if (!booking.customerId.equals(new Types.ObjectId(payload.customerId))) {
    throw new AppError(403, "You can only submit a review for your own booking.");
  }

  if (booking.bookingStatus !== "Completed") {
    throw new AppError(
      400,
      "You can only submit a review after the event is completed.",
    );
  }

  const existingReview = await Review.exists({ bookingId: booking._id });
  if (existingReview) {
    throw new AppError(409, "You have already reviewed this booking.");
  }

  let createdReviewId: Types.ObjectId;

  try {
    const createdReview = await Review.create({
      bookingId: booking._id,
      packageId: booking.packageId,
      customerId: booking.customerId,
      rating: payload.rating,
      comment: payload.comment,
    });
    createdReviewId = createdReview._id;
  } catch (error: unknown) {
    // একই সময়ে দুইটি রিকোয়েস্ট এলে unique index এররকে 409 Conflict-এ রূপান্তর করা হচ্ছে
    if (isMongoDuplicateKeyError(error)) {
      throw new AppError(409, "You have already reviewed this booking.");
    }
    throw error;
  }

  const populatedReview = await Review.findById(createdReviewId)
    .populate<{ customerId: PopulatedReviewCustomer }>(
      "customerId",
      PUBLIC_CUSTOMER_FIELDS,
    )
    .lean<IPopulatedReview | null>();

  if (!populatedReview) {
    throw new AppError(500, "Failed to load the submitted review.");
  }

  return populatedReview;
}

/**
 * একটি নির্দিষ্ট প্যাকেজের পাবলিক রিভিউ তালিকা, গড় রেটিং ও পেজিনেশন meta রিটার্ন করে।
 * আর্কাইভড প্যাকেজ হলেও তার ঐতিহাসিক রিভিউ দেখা যাবে।
 */
async function getPackageReviews(
  packageId: string,
  query: PackageReviewsQueryInput,
): Promise<PackageReviewsServiceResult> {
  const packageObjectId = new Types.ObjectId(packageId);

  const packageExists = await Package.exists({ _id: packageObjectId });
  if (!packageExists) {
    throw new AppError(404, "Package not found.");
  }

  const skip = (query.page - 1) * query.limit;

  // রিভিউ তালিকা, মোট সংখ্যা ও গড় রেটিং একসাথে আনা হচ্ছে যাতে রেসপন্স দ্রুত হয়
  const [reviews, total, aggregateRows] = await Promise.all([
    Review.find({ packageId: packageObjectId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate<{ customerId: PopulatedReviewCustomer }>(
        "customerId",
        PUBLIC_CUSTOMER_FIELDS,
      )
      .lean<IPopulatedReview[]>(),
    Review.countDocuments({ packageId: packageObjectId }),
    Review.aggregate<RatingAggregateRow>([
      { $match: { packageId: packageObjectId } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
  ]);

  const summaryRow = aggregateRows[0];
  const averageRating = summaryRow
    ? Number(summaryRow.averageRating.toFixed(1))
    : 0;
  const totalReviews = summaryRow ? summaryRow.totalReviews : 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    reviews,
    summary: {
      averageRating,
      totalReviews,
    },
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}

/**
 * হোম পেজের Testimonials সেকশনের জন্য ৪ ও ৫ স্টার রেটিংয়ের সাম্প্রতিক রিভিউ আনে।
 */
async function getTestimonials(
  query: TestimonialsQueryInput,
): Promise<IPopulatedTestimonial[]> {
  return Review.find({ rating: { $gte: 4 } })
    .sort({ rating: -1, createdAt: -1 })
    .limit(query.limit)
    .populate<{ customerId: PopulatedReviewCustomer }>(
      "customerId",
      PUBLIC_CUSTOMER_FIELDS,
    )
    .populate<{ packageId: PopulatedReviewPackage }>(
      "packageId",
      PUBLIC_PACKAGE_FIELDS,
    )
    .populate<{ bookingId: PopulatedReviewBooking }>(
      "bookingId",
      PUBLIC_BOOKING_FIELDS,
    )
    .lean<IPopulatedTestimonial[]>();
}

// রিভিউ ও টেস্টিমোনিয়াল সংক্রান্ত বিজনেস লজিক একসাথে এক্সপোর্ট করা হলো
export const reviewService = {
  createReview,
  getPackageReviews,
  getTestimonials,
};
