import { Types } from "mongoose";
import { AppError } from "../../utils/AppError.js";
import {
  BOOKING_STATUSES,
  Booking,
  type BookingStatus,
  type PaymentStatus,
} from "../booking/booking.model.js";
import { Category } from "../category/category.model.js";
import { Package } from "../package/package.model.js";
import { Payment } from "../payment/payment.model.js";
import { User } from "../user/user.model.js";
import {
  type AdminAnalyticsQueryInput,
  type CustomerAnalyticsQueryInput,
  type ManagerAnalyticsQueryInput,
} from "./analytics.validation.js";

// ড্যাশবোর্ডে চলমান/সক্রিয় ইভেন্ট হিসেবে গণ্য হওয়া বুকিং স্ট্যাটাস তালিকা
const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
];

// ম্যানেজারের অনুমোদিত চলমান ইভেন্ট স্ট্যাটাস (Pending বাদে)
const ONGOING_EVENT_STATUSES: BookingStatus[] = [
  "Confirmed",
  "Preparation",
  "In Progress",
];

// চার্টের মাসিক লেবেল তৈরির সংক্ষিপ্ত ইংরেজি মাসের নাম
const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * বুকিং স্ট্যাটাস অনুযায়ী চার্টে ব্যবহারের জন্য প্রতিটি স্ট্যাটাসের সংখ্যা।
 */
export interface BookingStatusCount {
  status: BookingStatus;
  count: number;
}

/**
 * মাসিক আয় ও বুকিংয়ের তালিকা আইটেম (শূন্য মানসহ প্রতিটি মাস অন্তর্ভুক্ত থাকে)।
 */
export interface MonthlyRevenuePoint {
  month: string;
  label: string;
  revenue: number;
  paidTransactions: number;
}

/**
 * অ্যাডমিন চার্টের মাসিক ট্রেন্ড পয়েন্ট (আয়, বুকিং ও সফল লেনদেন একসাথে)।
 */
export interface MonthlyTrendPoint extends MonthlyRevenuePoint {
  bookings: number;
}

/**
 * জনপ্রিয় প্যাকেজের সারসংক্ষেপ আইটেম।
 */
export interface PopularPackageItem {
  packageId: Types.ObjectId;
  name: string;
  image: string;
  bookingCount: number;
  totalGuests: number;
  totalValue: number;
}

/**
 * কাস্টমার ড্যাশবোর্ডের সাম্প্রতিক/আসন্ন বুকিংয়ের সংক্ষিপ্ত কার্ড আইটেম।
 */
export interface CustomerBookingPreview {
  _id: Types.ObjectId;
  packageName: string;
  packageImage?: string;
  eventType: string;
  eventDate: Date;
  location: string;
  guestCount: number;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  createdAt?: Date;
}

/**
 * ম্যানেজারের পেমেন্ট বাকি থাকা সম্পন্ন ইভেন্টের সংক্ষিপ্ত আইটেম।
 */
export interface AwaitingPaymentBookingItem {
  _id: Types.ObjectId;
  packageName: string;
  eventType: string;
  eventDate: Date;
  totalAmount: number;
  paymentStatus: PaymentStatus;
}

/**
 * GET /api/v1/analytics/customer রেসপন্স ডেটা টাইপ।
 */
export interface CustomerAnalyticsData {
  summary: {
    totalBookings: number;
    activeBookings: number;
    completedBookings: number;
    cancelledOrRejectedBookings: number;
    totalSpent: number;
    paidTransactions: number;
    awaitingPaymentCount: number;
    awaitingPaymentAmount: number;
  };
  statusDistribution: BookingStatusCount[];
  upcomingBookings: CustomerBookingPreview[];
  recentBookings: CustomerBookingPreview[];
}

/**
 * GET /api/v1/analytics/manager রেসপন্স ডেটা টাইপ।
 */
export interface ManagerAnalyticsData {
  summary: {
    totalRevenue: number;
    paidTransactions: number;
    totalBookings: number;
    pendingRequests: number;
    activeEvents: number;
    completedEvents: number;
    awaitingPaymentCount: number;
    awaitingPaymentAmount: number;
    totalPackages: number;
    activePackages: number;
    archivedPackages: number;
    featuredPackages: number;
  };
  statusDistribution: BookingStatusCount[];
  monthlyRevenue: MonthlyRevenuePoint[];
  popularPackages: PopularPackageItem[];
  awaitingPaymentBookings: AwaitingPaymentBookingItem[];
}

/**
 * GET /api/v1/analytics/admin রেসপন্স ডেটা টাইপ।
 */
export interface AdminAnalyticsData {
  summary: {
    totalRevenue: number;
    paidTransactions: number;
    totalBookings: number;
    pendingBookings: number;
    activeBookings: number;
    completedBookings: number;
    flaggedBookings: number;
    awaitingPaymentCount: number;
    awaitingPaymentAmount: number;
    totalCustomers: number;
    activeCustomers: number;
    totalManagers: number;
    activeManagers: number;
    totalAdmins: number;
    totalPackages: number;
    activePackages: number;
    archivedPackages: number;
    featuredPackages: number;
    totalCategories: number;
    activeCategories: number;
  };
  statusDistribution: BookingStatusCount[];
  monthlyTrends: MonthlyTrendPoint[];
  topPackages: PopularPackageItem[];
}

// MongoDB Aggregation রেজাল্টের ইন্টারনাল টাইপসমূহ
interface MonthBucket {
  month: string;
  label: string;
}

interface StatusAggregateRow {
  _id: BookingStatus;
  count: number;
}

interface MonthlyRevenueAggregateRow {
  _id: string;
  revenue: number;
  paidTransactions: number;
}

interface MonthlyCountAggregateRow {
  _id: string;
  count: number;
}

interface PaymentTotalsRow {
  totalRevenue: number;
  paidTransactions: number;
}

interface PackageCountsRow {
  totalPackages: number;
  activePackages: number;
  archivedPackages: number;
  featuredPackages: number;
}

interface UserRoleAggregateRow {
  _id: "customer" | "manager" | "admin";
  total: number;
  active: number;
}

interface BookingDocLean {
  _id: Types.ObjectId;
  packageSnapshot: {
    name: string;
    image?: string;
  };
  eventType: string;
  eventDate: Date;
  location: string;
  guestCount: number;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  createdAt?: Date;
}

/**
 * গত N মাসের UTC মাস-তালিকা (পুরোনো থেকে বর্তমান) ও শুরুর তারিখ তৈরি করে।
 * কোনো মাসে ডেটা না থাকলেও চার্টে 0 দেখাতে এই তালিকা ব্যবহৃত হয়।
 */
function buildMonthBuckets(months: number): {
  startDate: Date;
  buckets: MonthBucket[];
} {
  const now = new Date();
  const buckets: MonthBucket[] = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1, 0, 0, 0, 0),
    );
    const year = date.getUTCFullYear();
    const monthIndex = date.getUTCMonth();
    const monthNumber = String(monthIndex + 1).padStart(2, "0");

    buckets.push({
      month: `${year}-${monthNumber}`,
      label: `${SHORT_MONTH_NAMES[monthIndex]} ${year}`,
    });
  }

  const startDate = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth() - (months - 1),
      1,
      0,
      0,
      0,
      0,
    ),
  );

  return { startDate, buckets };
}

/**
 * Aggregation থেকে পাওয়া স্ট্যাটাস কাউন্টগুলোকে সব অনুমোদিত বুকিং স্ট্যাটাসে
 * (0 ডিফল্টসহ) সাজিয়ে রিটার্ন করে।
 */
function buildStatusDistribution(
  rows: StatusAggregateRow[],
): BookingStatusCount[] {
  const countMap = new Map<BookingStatus, number>();
  for (const row of rows) {
    countMap.set(row._id, row.count);
  }

  return BOOKING_STATUSES.map((status) => ({
    status,
    count: countMap.get(status) ?? 0,
  }));
}

/**
 * বুকিংয়ের লিন ডকুমেন্টকে কাস্টমার ড্যাশবোর্ডের প্রিভিউ কাঠামোয় রূপান্তর করে।
 */
function mapBookingPreview(booking: BookingDocLean): CustomerBookingPreview {
  return {
    _id: booking._id,
    packageName: booking.packageSnapshot.name,
    packageImage: booking.packageSnapshot.image,
    eventType: booking.eventType,
    eventDate: booking.eventDate,
    location: booking.location,
    guestCount: booking.guestCount,
    totalAmount: booking.totalAmount,
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus,
    createdAt: booking.createdAt,
  };
}

/**
 * কাস্টমার ড্যাশবোর্ডের অ্যানালিটিক্স তৈরি করে:
 * MongoDB Aggregation দিয়ে বুকিং সংখ্যা, স্ট্যাটাস ভাগ, সফল খরচ ও পেমেন্ট বাকি হিসাব করে।
 */
async function getCustomerAnalytics(
  query: CustomerAnalyticsQueryInput,
): Promise<CustomerAnalyticsData> {
  const customerObjectId = new Types.ObjectId(query.customerId);

  const customerExists = await User.exists({ _id: customerObjectId });
  if (!customerExists) {
    throw new AppError(404, "Customer not found.");
  }

  const [bookingFacets, paymentTotals, upcomingDocs, recentDocs] =
    await Promise.all([
      Booking.aggregate<{
        summary: Array<{
          totalBookings: number;
          activeBookings: number;
          completedBookings: number;
          cancelledOrRejectedBookings: number;
          awaitingPaymentCount: number;
          awaitingPaymentAmount: number;
        }>;
        statusCounts: StatusAggregateRow[];
      }>([
        { $match: { customerId: customerObjectId } },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalBookings: { $sum: 1 },
                  activeBookings: {
                    $sum: {
                      $cond: [
                        { $in: ["$bookingStatus", ACTIVE_BOOKING_STATUSES] },
                        1,
                        0,
                      ],
                    },
                  },
                  completedBookings: {
                    $sum: {
                      $cond: [{ $eq: ["$bookingStatus", "Completed"] }, 1, 0],
                    },
                  },
                  cancelledOrRejectedBookings: {
                    $sum: {
                      $cond: [
                        { $in: ["$bookingStatus", ["Cancelled", "Rejected"]] },
                        1,
                        0,
                      ],
                    },
                  },
                  awaitingPaymentCount: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $eq: ["$bookingStatus", "Completed"] },
                            { $ne: ["$paymentStatus", "Paid"] },
                          ],
                        },
                        1,
                        0,
                      ],
                    },
                  },
                  awaitingPaymentAmount: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $eq: ["$bookingStatus", "Completed"] },
                            { $ne: ["$paymentStatus", "Paid"] },
                          ],
                        },
                        "$totalAmount",
                        0,
                      ],
                    },
                  },
                },
              },
            ],
            statusCounts: [
              { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
            ],
          },
        },
      ]),
      Payment.aggregate<PaymentTotalsRow>([
        { $match: { customerId: customerObjectId, status: "Paid" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$amount" },
            paidTransactions: { $sum: 1 },
          },
        },
      ]),
      Booking.find({
        customerId: customerObjectId,
        bookingStatus: { $in: ACTIVE_BOOKING_STATUSES },
      })
        .select(
          "packageSnapshot.name packageSnapshot.image eventType eventDate location guestCount totalAmount bookingStatus paymentStatus createdAt",
        )
        .sort({ eventDate: 1 })
        .limit(5)
        .lean<BookingDocLean[]>(),
      Booking.find({ customerId: customerObjectId })
        .select(
          "packageSnapshot.name packageSnapshot.image eventType eventDate location guestCount totalAmount bookingStatus paymentStatus createdAt",
        )
        .sort({ createdAt: -1 })
        .limit(5)
        .lean<BookingDocLean[]>(),
    ]);

  const bookingSummary = bookingFacets[0]?.summary[0];
  const paymentSummary = paymentTotals[0];

  return {
    summary: {
      totalBookings: bookingSummary?.totalBookings ?? 0,
      activeBookings: bookingSummary?.activeBookings ?? 0,
      completedBookings: bookingSummary?.completedBookings ?? 0,
      cancelledOrRejectedBookings:
        bookingSummary?.cancelledOrRejectedBookings ?? 0,
      totalSpent: paymentSummary?.totalRevenue ?? 0,
      paidTransactions: paymentSummary?.paidTransactions ?? 0,
      awaitingPaymentCount: bookingSummary?.awaitingPaymentCount ?? 0,
      awaitingPaymentAmount: bookingSummary?.awaitingPaymentAmount ?? 0,
    },
    statusDistribution: buildStatusDistribution(
      bookingFacets[0]?.statusCounts ?? [],
    ),
    upcomingBookings: upcomingDocs.map(mapBookingPreview),
    recentBookings: recentDocs.map(mapBookingPreview),
  };
}

/**
 * ম্যানেজার ড্যাশবোর্ডের অ্যানালিটিক্স তৈরি করে:
 * মোট আয়, মাসিক আয়ের চার্ট, বুকিং স্ট্যাটাস বিতরণ, জনপ্রিয় প্যাকেজ এবং
 * পেমেন্ট বাকি থাকা সম্পন্ন ইভেন্টগুলোর তালিকা Aggregation দিয়ে বের করে।
 */
async function getManagerAnalytics(
  query: ManagerAnalyticsQueryInput,
): Promise<ManagerAnalyticsData> {
  const managerObjectId = new Types.ObjectId(query.managerId);

  const managerExists = await User.exists({ _id: managerObjectId });
  if (!managerExists) {
    throw new AppError(404, "Manager not found.");
  }

  const { startDate, buckets } = buildMonthBuckets(query.months);

  const [bookingFacets, paymentFacets, packageCounts] = await Promise.all([
    Booking.aggregate<{
      summary: Array<{
        totalBookings: number;
        pendingRequests: number;
        activeEvents: number;
        completedEvents: number;
        awaitingPaymentCount: number;
        awaitingPaymentAmount: number;
      }>;
      statusCounts: StatusAggregateRow[];
      popularPackages: PopularPackageItem[];
      awaitingPaymentBookings: AwaitingPaymentBookingItem[];
    }>([
      { $match: { managerId: managerObjectId } },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalBookings: { $sum: 1 },
                pendingRequests: {
                  $sum: {
                    $cond: [{ $eq: ["$bookingStatus", "Pending"] }, 1, 0],
                  },
                },
                activeEvents: {
                  $sum: {
                    $cond: [
                      { $in: ["$bookingStatus", ONGOING_EVENT_STATUSES] },
                      1,
                      0,
                    ],
                  },
                },
                completedEvents: {
                  $sum: {
                    $cond: [{ $eq: ["$bookingStatus", "Completed"] }, 1, 0],
                  },
                },
                awaitingPaymentCount: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ["$bookingStatus", "Completed"] },
                          { $ne: ["$paymentStatus", "Paid"] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                awaitingPaymentAmount: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ["$bookingStatus", "Completed"] },
                          { $ne: ["$paymentStatus", "Paid"] },
                        ],
                      },
                      "$totalAmount",
                      0,
                    ],
                  },
                },
              },
            },
          ],
          statusCounts: [
            { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
          ],
          popularPackages: [
            {
              $match: {
                bookingStatus: { $nin: ["Cancelled", "Rejected"] },
              },
            },
            {
              $group: {
                _id: "$packageId",
                name: { $first: "$packageSnapshot.name" },
                image: { $first: { $ifNull: ["$packageSnapshot.image", ""] } },
                bookingCount: { $sum: 1 },
                totalGuests: { $sum: "$guestCount" },
                totalValue: { $sum: "$totalAmount" },
              },
            },
            { $sort: { bookingCount: -1, totalValue: -1 } },
            { $limit: 5 },
            {
              $project: {
                _id: 0,
                packageId: "$_id",
                name: 1,
                image: 1,
                bookingCount: 1,
                totalGuests: 1,
                totalValue: 1,
              },
            },
          ],
          awaitingPaymentBookings: [
            {
              $match: {
                bookingStatus: "Completed",
                paymentStatus: { $ne: "Paid" },
              },
            },
            { $sort: { updatedAt: -1 } },
            { $limit: 5 },
            {
              $project: {
                _id: 1,
                packageName: "$packageSnapshot.name",
                eventType: 1,
                eventDate: 1,
                totalAmount: 1,
                paymentStatus: 1,
              },
            },
          ],
        },
      },
    ]),
    Payment.aggregate<{
      totals: PaymentTotalsRow[];
      monthlyRevenue: MonthlyRevenueAggregateRow[];
    }>([
      { $match: { managerId: managerObjectId, status: "Paid" } },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                totalRevenue: { $sum: "$amount" },
                paidTransactions: { $sum: 1 },
              },
            },
          ],
          monthlyRevenue: [
            // paidAt না থাকলে fallback হিসেবে createdAt ব্যবহার করা হচ্ছে
            {
              $addFields: {
                effectiveDate: { $ifNull: ["$paidAt", "$createdAt"] },
              },
            },
            { $match: { effectiveDate: { $gte: startDate } } },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: "%Y-%m",
                    date: "$effectiveDate",
                    timezone: "UTC",
                  },
                },
                revenue: { $sum: "$amount" },
                paidTransactions: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]),
    Package.aggregate<PackageCountsRow>([
      { $match: { managerId: managerObjectId } },
      {
        $group: {
          _id: null,
          totalPackages: { $sum: 1 },
          activePackages: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$isArchived", false] },
                    { $eq: ["$isAvailable", true] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          archivedPackages: {
            $sum: { $cond: [{ $eq: ["$isArchived", true] }, 1, 0] },
          },
          featuredPackages: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$isArchived", false] },
                    { $eq: ["$isFeatured", true] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const bookingSummary = bookingFacets[0]?.summary[0];
  const paymentSummary = paymentFacets[0]?.totals[0];
  const packageSummary = packageCounts[0];

  const monthlyMap = new Map<string, MonthlyRevenueAggregateRow>();
  for (const row of paymentFacets[0]?.monthlyRevenue ?? []) {
    monthlyMap.set(row._id, row);
  }

  const monthlyRevenue: MonthlyRevenuePoint[] = buckets.map((bucket) => {
    const match = monthlyMap.get(bucket.month);
    return {
      month: bucket.month,
      label: bucket.label,
      revenue: match?.revenue ?? 0,
      paidTransactions: match?.paidTransactions ?? 0,
    };
  });

  return {
    summary: {
      totalRevenue: paymentSummary?.totalRevenue ?? 0,
      paidTransactions: paymentSummary?.paidTransactions ?? 0,
      totalBookings: bookingSummary?.totalBookings ?? 0,
      pendingRequests: bookingSummary?.pendingRequests ?? 0,
      activeEvents: bookingSummary?.activeEvents ?? 0,
      completedEvents: bookingSummary?.completedEvents ?? 0,
      awaitingPaymentCount: bookingSummary?.awaitingPaymentCount ?? 0,
      awaitingPaymentAmount: bookingSummary?.awaitingPaymentAmount ?? 0,
      totalPackages: packageSummary?.totalPackages ?? 0,
      activePackages: packageSummary?.activePackages ?? 0,
      archivedPackages: packageSummary?.archivedPackages ?? 0,
      featuredPackages: packageSummary?.featuredPackages ?? 0,
    },
    statusDistribution: buildStatusDistribution(
      bookingFacets[0]?.statusCounts ?? [],
    ),
    monthlyRevenue,
    popularPackages: bookingFacets[0]?.popularPackages ?? [],
    awaitingPaymentBookings: bookingFacets[0]?.awaitingPaymentBookings ?? [],
  };
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের প্ল্যাটফর্ম-ওয়াইড অ্যানালিটিক্স তৈরি করে:
 * ইউজার, প্যাকেজ, ক্যাটাগরি, বুকিং, মডারেশন ফ্ল্যাগ এবং মাসিক আয়/বুকিং ট্রেন্ড
 * সবগুলো MongoDB Aggregation দিয়ে হিসাব করে।
 */
async function getAdminAnalytics(
  query: AdminAnalyticsQueryInput,
): Promise<AdminAnalyticsData> {
  const { startDate, buckets } = buildMonthBuckets(query.months);

  const [userRows, packageCounts, categoryCounts, bookingFacets, paymentFacets] =
    await Promise.all([
      User.aggregate<UserRoleAggregateRow>([
        {
          $group: {
            _id: "$role",
            total: { $sum: 1 },
            active: {
              $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] },
            },
          },
        },
      ]),
      Package.aggregate<PackageCountsRow>([
        {
          $group: {
            _id: null,
            totalPackages: { $sum: 1 },
            activePackages: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$isArchived", false] },
                      { $eq: ["$isAvailable", true] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            archivedPackages: {
              $sum: { $cond: [{ $eq: ["$isArchived", true] }, 1, 0] },
            },
            featuredPackages: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$isArchived", false] },
                      { $eq: ["$isFeatured", true] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      Category.aggregate<{
        totalCategories: number;
        activeCategories: number;
      }>([
        {
          $group: {
            _id: null,
            totalCategories: { $sum: 1 },
            activeCategories: {
              $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] },
            },
          },
        },
      ]),
      Booking.aggregate<{
        summary: Array<{
          totalBookings: number;
          pendingBookings: number;
          activeBookings: number;
          completedBookings: number;
          flaggedBookings: number;
          awaitingPaymentCount: number;
          awaitingPaymentAmount: number;
        }>;
        statusCounts: StatusAggregateRow[];
        monthlyBookings: MonthlyCountAggregateRow[];
        topPackages: PopularPackageItem[];
      }>([
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalBookings: { $sum: 1 },
                  pendingBookings: {
                    $sum: {
                      $cond: [{ $eq: ["$bookingStatus", "Pending"] }, 1, 0],
                    },
                  },
                  activeBookings: {
                    $sum: {
                      $cond: [
                        { $in: ["$bookingStatus", ONGOING_EVENT_STATUSES] },
                        1,
                        0,
                      ],
                    },
                  },
                  completedBookings: {
                    $sum: {
                      $cond: [{ $eq: ["$bookingStatus", "Completed"] }, 1, 0],
                    },
                  },
                  flaggedBookings: {
                    $sum: { $cond: [{ $eq: ["$isFlagged", true] }, 1, 0] },
                  },
                  awaitingPaymentCount: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $eq: ["$bookingStatus", "Completed"] },
                            { $ne: ["$paymentStatus", "Paid"] },
                          ],
                        },
                        1,
                        0,
                      ],
                    },
                  },
                  awaitingPaymentAmount: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $eq: ["$bookingStatus", "Completed"] },
                            { $ne: ["$paymentStatus", "Paid"] },
                          ],
                        },
                        "$totalAmount",
                        0,
                      ],
                    },
                  },
                },
              },
            ],
            statusCounts: [
              { $group: { _id: "$bookingStatus", count: { $sum: 1 } } },
            ],
            monthlyBookings: [
              { $match: { createdAt: { $gte: startDate } } },
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: "%Y-%m",
                      date: "$createdAt",
                      timezone: "UTC",
                    },
                  },
                  count: { $sum: 1 },
                },
              },
            ],
            topPackages: [
              {
                $match: {
                  bookingStatus: { $nin: ["Cancelled", "Rejected"] },
                },
              },
              {
                $group: {
                  _id: "$packageId",
                  name: { $first: "$packageSnapshot.name" },
                  image: {
                    $first: { $ifNull: ["$packageSnapshot.image", ""] },
                  },
                  bookingCount: { $sum: 1 },
                  totalGuests: { $sum: "$guestCount" },
                  totalValue: { $sum: "$totalAmount" },
                },
              },
              { $sort: { bookingCount: -1, totalValue: -1 } },
              { $limit: 5 },
              {
                $project: {
                  _id: 0,
                  packageId: "$_id",
                  name: 1,
                  image: 1,
                  bookingCount: 1,
                  totalGuests: 1,
                  totalValue: 1,
                },
              },
            ],
          },
        },
      ]),
      Payment.aggregate<{
        totals: PaymentTotalsRow[];
        monthlyRevenue: MonthlyRevenueAggregateRow[];
      }>([
        { $match: { status: "Paid" } },
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: null,
                  totalRevenue: { $sum: "$amount" },
                  paidTransactions: { $sum: 1 },
                },
              },
            ],
            monthlyRevenue: [
              {
                $addFields: {
                  effectiveDate: { $ifNull: ["$paidAt", "$createdAt"] },
                },
              },
              { $match: { effectiveDate: { $gte: startDate } } },
              {
                $group: {
                  _id: {
                    $dateToString: {
                      format: "%Y-%m",
                      date: "$effectiveDate",
                      timezone: "UTC",
                    },
                  },
                  revenue: { $sum: "$amount" },
                  paidTransactions: { $sum: 1 },
                },
              },
            ],
          },
        },
      ]),
    ]);

  const userMap = new Map<string, UserRoleAggregateRow>();
  for (const row of userRows) {
    userMap.set(row._id, row);
  }

  const bookingSummary = bookingFacets[0]?.summary[0];
  const paymentSummary = paymentFacets[0]?.totals[0];
  const packageSummary = packageCounts[0];
  const categorySummary = categoryCounts[0];

  const monthlyRevenueMap = new Map<string, MonthlyRevenueAggregateRow>();
  for (const row of paymentFacets[0]?.monthlyRevenue ?? []) {
    monthlyRevenueMap.set(row._id, row);
  }

  const monthlyBookingsMap = new Map<string, number>();
  for (const row of bookingFacets[0]?.monthlyBookings ?? []) {
    monthlyBookingsMap.set(row._id, row.count);
  }

  const monthlyTrends: MonthlyTrendPoint[] = buckets.map((bucket) => {
    const rev = monthlyRevenueMap.get(bucket.month);
    return {
      month: bucket.month,
      label: bucket.label,
      revenue: rev?.revenue ?? 0,
      paidTransactions: rev?.paidTransactions ?? 0,
      bookings: monthlyBookingsMap.get(bucket.month) ?? 0,
    };
  });

  return {
    summary: {
      totalRevenue: paymentSummary?.totalRevenue ?? 0,
      paidTransactions: paymentSummary?.paidTransactions ?? 0,
      totalBookings: bookingSummary?.totalBookings ?? 0,
      pendingBookings: bookingSummary?.pendingBookings ?? 0,
      activeBookings: bookingSummary?.activeBookings ?? 0,
      completedBookings: bookingSummary?.completedBookings ?? 0,
      flaggedBookings: bookingSummary?.flaggedBookings ?? 0,
      awaitingPaymentCount: bookingSummary?.awaitingPaymentCount ?? 0,
      awaitingPaymentAmount: bookingSummary?.awaitingPaymentAmount ?? 0,
      totalCustomers: userMap.get("customer")?.total ?? 0,
      activeCustomers: userMap.get("customer")?.active ?? 0,
      totalManagers: userMap.get("manager")?.total ?? 0,
      activeManagers: userMap.get("manager")?.active ?? 0,
      totalAdmins: userMap.get("admin")?.total ?? 0,
      totalPackages: packageSummary?.totalPackages ?? 0,
      activePackages: packageSummary?.activePackages ?? 0,
      archivedPackages: packageSummary?.archivedPackages ?? 0,
      featuredPackages: packageSummary?.featuredPackages ?? 0,
      totalCategories: categorySummary?.totalCategories ?? 0,
      activeCategories: categorySummary?.activeCategories ?? 0,
    },
    statusDistribution: buildStatusDistribution(
      bookingFacets[0]?.statusCounts ?? [],
    ),
    monthlyTrends,
    topPackages: bookingFacets[0]?.topPackages ?? [],
  };
}

// ড্যাশবোর্ড অ্যানালিটিক্স সংক্রান্ত সব সার্ভিস ফাংশন একসাথে এক্সপোর্ট করা হলো
export const analyticsService = {
  getCustomerAnalytics,
  getManagerAnalytics,
  getAdminAnalytics,
};
