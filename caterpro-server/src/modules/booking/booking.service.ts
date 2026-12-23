import { Types } from "mongoose";
import { type PaginationMeta } from "../../types/api.types.js";
import { type AuthenticatedUser } from "../../types/express.d.js";
import { AppError } from "../../utils/AppError.js";
import { Package } from "../package/package.model.js";
import { User } from "../user/user.model.js";
import {
  Booking,
  type BookingStatus,
  type IBooking,
  type IBookingMenuItemSnapshot,
  type ManagerProgressStatus,
} from "./booking.model.js";
import {
  type AdminBookingsQueryInput,
  type BookingDecisionInput,
  type CreateBookingInput,
  type CustomerBookingsQueryInput,
  type ManagerBookingsQueryInput,
  type ModerateBookingInput,
  type UpdateBookingStatusInput,
} from "./booking.validation.js";

// ইভেন্ট অগ্রগতির অনুমোদিত এক-ধাপ সামনের রূপান্তর ম্যাপ (পেছনে যাওয়া বা ধাপ এড়িয়ে যাওয়া রোধ করে)
const NEXT_PROGRESS_STATUS: Record<
  BookingStatus,
  ManagerProgressStatus | null
> = {
  Pending: null,
  Confirmed: "Preparation",
  Preparation: "In Progress",
  "In Progress": "Completed",
  Completed: null,
  Rejected: null,
  Cancelled: null,
};

// পপুলেটেড কাস্টমার ও ম্যানেজার প্রোফাইলের নিরাপদ ফিল্ড তালিকা
const CUSTOMER_SUMMARY_FIELDS = "name email phone image";
const MANAGER_SUMMARY_FIELDS = "name email phone image businessName";

/**
 * পপুলেটেড কাস্টমার সারসংক্ষেপ টাইপ (বুকিং রেসপন্সে ব্যবহৃত)।
 */
export interface PopulatedCustomerSummary {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  image?: string;
}

/**
 * পপুলেটেড ম্যানেজার সারসংক্ষেপ টাইপ (বুকিং রেসপন্সে ব্যবহৃত)।
 */
export interface PopulatedManagerSummary {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  image?: string;
  businessName?: string;
}

/**
 * API থেকে রিটার্ন হওয়া পপুলেটেড বুকিং ডকুমেন্টের টাইপ।
 */
export type IPopulatedBooking = Omit<IBooking, "customerId" | "managerId"> & {
  customerId: PopulatedCustomerSummary;
  managerId: PopulatedManagerSummary;
};

/**
 * পেজিনেটেড বুকিং তালিকা সার্ভিসের রিটার্ন টাইপ।
 */
export interface BookingListResult {
  bookings: IPopulatedBooking[];
  meta: PaginationMeta;
}

/**
 * সার্চ টেক্সটের বিশেষ রেজেক্স অক্ষরগুলো এস্কেপ করে,
 * যাতে নিরাপদভাবে case-insensitive সার্চ চালানো যায় এবং ReDoS ঝুঁকি না থাকে।
 */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * কাস্টমার, ম্যানেজার ও অ্যাডমিন বুকিং তালিকার জন্য কমন MongoDB ফিল্টার তৈরি করে।
 */
function buildBookingFilter(
  query: AdminBookingsQueryInput,
): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  if (query.customerId) {
    filter.customerId = new Types.ObjectId(query.customerId);
  }

  if (query.managerId) {
    filter.managerId = new Types.ObjectId(query.managerId);
  }

  if (query.packageId) {
    filter.packageId = new Types.ObjectId(query.packageId);
  }

  if (query.bookingStatus) {
    filter.bookingStatus = query.bookingStatus;
  }

  if (query.paymentStatus) {
    filter.paymentStatus = query.paymentStatus;
  }

  if (query.isFlagged !== undefined) {
    filter.isFlagged = query.isFlagged === "true";
  }

  if (query.search) {
    const safePattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { "packageSnapshot.name": safePattern },
      { eventType: safePattern },
      { location: safePattern },
    ];
  }

  return filter;
}

/**
 * প্রদত্ত ফিল্টার অনুযায়ী পেজিনেটেড ও পপুলেটেড বুকিং তালিকা সংগ্রহ করে।
 */
async function executePaginatedBookingQuery(
  filter: Record<string, unknown>,
  page: number,
  limit: number,
): Promise<BookingListResult> {
  const skip = (page - 1) * limit;

  // লিস্ট ও মোট সংখ্যা সমান্তরালে আনা হচ্ছে যাতে রেসপন্স সময় কম থাকে
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate<{ customerId: PopulatedCustomerSummary }>(
        "customerId",
        CUSTOMER_SUMMARY_FIELDS,
      )
      .populate<{ managerId: PopulatedManagerSummary }>(
        "managerId",
        MANAGER_SUMMARY_FIELDS,
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean<IPopulatedBooking[]>(),
    Booking.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    bookings,
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

/**
 * আইডি অনুযায়ী একটি পপুলেটেড বুকিং খুঁজে আনে; না পাওয়া গেলে 404 এরর থ্রো করে।
 */
async function findPopulatedBookingById(
  id: string,
): Promise<IPopulatedBooking> {
  const booking = await Booking.findById(id)
    .populate<{ customerId: PopulatedCustomerSummary }>(
      "customerId",
      CUSTOMER_SUMMARY_FIELDS,
    )
    .populate<{ managerId: PopulatedManagerSummary }>(
      "managerId",
      MANAGER_SUMMARY_FIELDS,
    )
    .lean<IPopulatedBooking | null>();

  if (!booking) {
    throw new AppError(404, "Booking not found.");
  }

  return booking;
}

/**
 * নতুন ক্যাটারিং বুকিং তৈরি করে:
 * ইউজারের অ্যাক্টিভ স্ট্যাটাস, প্যাকেজ ও ম্যানেজারের সক্রিয়তা, সেলফ-বুকিং ব্লক,
 * ন্যূনতম অতিথি সংখ্যা যাচাই করে সার্ভার-সাইডে totalAmount ও frozen packageSnapshot তৈরি করে।
 */
async function createBooking(
  customerId: string,
  payload: CreateBookingInput,
): Promise<IPopulatedBooking> {
  const customer = await User.findById(customerId)
    .select("_id role isActive")
    .lean();

  if (!customer) {
    throw new AppError(404, "Customer account not found.");
  }

  if (!customer.isActive) {
    throw new AppError(
      403,
      "Your account is inactive and cannot place new bookings.",
    );
  }

  // customer এবং manager উভয়েই অন্যের প্যাকেজ বুক করতে পারবে, তবে admin অ্যাকাউন্ট থেকে বুকিং হবে না
  if (customer.role !== "customer" && customer.role !== "manager") {
    throw new AppError(
      403,
      "Only customer or manager accounts can place bookings.",
    );
  }

  const packageDoc = await Package.findOne({
    _id: new Types.ObjectId(payload.packageId),
    isArchived: false,
    isAvailable: true,
  }).lean();

  if (!packageDoc) {
    throw new AppError(
      404,
      "Selected package does not exist or is currently unavailable.",
    );
  }

  // ইনঅ্যাক্টিভ বা নন-ম্যানেজার ইউজারের প্যাকেজে নতুন বুকিং ব্লক করা হচ্ছে
  const isManagerActive = await User.exists({
    _id: packageDoc.managerId,
    role: "manager",
    isActive: true,
  });

  if (!isManagerActive) {
    throw new AppError(
      404,
      "Selected package does not exist or is currently unavailable.",
    );
  }

  // একজন ম্যানেজার যেন নিজের প্যাকেজে নিজেই বুকিং করতে না পারে
  if (packageDoc.managerId.toString() === customerId) {
    throw new AppError(400, "You cannot book your own catering package.");
  }

  if (payload.guestCount < packageDoc.minGuestCount) {
    throw new AppError(
      400,
      `Guest count must be at least ${packageDoc.minGuestCount} for this package.`,
    );
  }

  // মূল প্যাকেজ পরে বদলালেও বুকিংয়ের ইতিহাস ঠিক রাখার জন্য মেনুসহ স্থির স্ন্যাপশট তৈরি
  const menuItemsSnapshot: IBookingMenuItemSnapshot[] =
    packageDoc.menuItems.map((item) => {
      const snapshotItem: IBookingMenuItemSnapshot = {
        name: item.name,
        foodCategory: item.foodCategory,
      };
      if (item.description !== undefined) {
        snapshotItem.description = item.description;
      }
      if (item.image !== undefined) {
        snapshotItem.image = item.image;
      }
      return snapshotItem;
    });

  // চূড়ান্ত মূল্য সবসময় ডাটাবেসের pricePerPerson থেকে সার্ভারে হিসাব করা হয়
  const totalAmount = packageDoc.pricePerPerson * payload.guestCount;

  const createdBooking = await Booking.create({
    customerId: new Types.ObjectId(customerId),
    managerId: packageDoc.managerId,
    packageId: packageDoc._id,
    packageSnapshot: {
      name: packageDoc.name,
      pricePerPerson: packageDoc.pricePerPerson,
      image: packageDoc.image,
      menuItems: menuItemsSnapshot,
    },
    eventType: payload.eventType,
    eventDate: payload.eventDate,
    location: payload.location,
    guestCount: payload.guestCount,
    ...(payload.specialInstructions !== undefined
      ? { specialInstructions: payload.specialInstructions }
      : {}),
    totalAmount,
    // নতুন বুকিং সবসময় Pending ও Unpaid অবস্থায় তৈরি হবে
    bookingStatus: "Pending",
    paymentStatus: "Unpaid",
    isFlagged: false,
  });

  return findPopulatedBookingById(createdBooking._id.toString());
}

/**
 * কাস্টমার বা ম্যানেজারের নিজের করা বুকিংগুলোর পেজিনেটেড তালিকা নিয়ে আসে।
 */
async function getCustomerBookings(
  customerId: string,
  query: CustomerBookingsQueryInput,
): Promise<BookingListResult> {
  const filter = buildBookingFilter({ ...query, customerId });
  return executePaginatedBookingQuery(filter, query.page, query.limit);
}

/**
 * নির্দিষ্ট ম্যানেজারের কাছে আসা বুকিং অনুরোধ ও ইভেন্টগুলোর পেজিনেটেড তালিকা নিয়ে আসে।
 */
async function getManagerBookings(
  managerId: string,
  query: ManagerBookingsQueryInput,
): Promise<BookingListResult> {
  const filter = buildBookingFilter({ ...query, managerId });
  return executePaginatedBookingQuery(filter, query.page, query.limit);
}

/**
 * অ্যাডমিন মডারেশনের জন্য প্ল্যাটফর্মের সব বুকিংয়ের ফিল্টার্ড ও পেজিনেটেড তালিকা নিয়ে আসে।
 */
async function getAllBookingsForAdmin(
  query: AdminBookingsQueryInput,
): Promise<BookingListResult> {
  const filter = buildBookingFilter(query);
  return executePaginatedBookingQuery(filter, query.page, query.limit);
}

/**
 * আইডি অনুযায়ী একটি নির্দিষ্ট বুকিংয়ের বিস্তারিত তথ্য (স্ন্যাপশটসহ) রিটার্ন করে।
 */
async function getBookingById(
  id: string,
  actor: AuthenticatedUser,
): Promise<IPopulatedBooking> {
  const booking = await findPopulatedBookingById(id);

  // শুধু সংশ্লিষ্ট কাস্টমার, নির্ধারিত ম্যানেজার বা অ্যাডমিন এই বুকিং দেখতে পারবে
  const isOwnerCustomer = booking.customerId._id.toString() === actor.id;
  const isAssignedManager = booking.managerId._id.toString() === actor.id;

  if (actor.role !== "admin" && !isOwnerCustomer && !isAssignedManager) {
    throw new AppError(403, "You do not have permission to view this booking.");
  }

  return booking;
}

/**
 * কাস্টমার বা বুকিংদাতা ম্যানেজার শুধুমাত্র Pending অবস্থায় থাকা বুকিং বাতিল করতে পারে।
 * রেস কন্ডিশন এড়াতে findOneAndUpdate শর্তে bookingStatus: "Pending" ব্যবহার করা হয়েছে।
 */
async function cancelBooking(
  id: string,
  actorUserId: string,
): Promise<IPopulatedBooking> {
  const existingBooking = await Booking.findById(id)
    .select("_id customerId bookingStatus")
    .lean();

  if (!existingBooking) {
    throw new AppError(404, "Booking not found.");
  }

  if (!existingBooking.customerId.equals(actorUserId)) {
    throw new AppError(403, "You can only cancel your own booking.");
  }

  if (existingBooking.bookingStatus !== "Pending") {
    throw new AppError(
      400,
      `Only pending bookings can be cancelled. Current status: ${existingBooking.bookingStatus}.`,
    );
  }

  const updated = await Booking.findOneAndUpdate(
    { _id: existingBooking._id, bookingStatus: "Pending" },
    { $set: { bookingStatus: "Cancelled" } },
    { returnDocument: "after", runValidators: true },
  )
    .select("_id")
    .lean();

  if (!updated) {
    throw new AppError(
      409,
      "Booking status changed before it could be cancelled. Please refresh and try again.",
    );
  }

  return findPopulatedBookingById(id);
}

/**
 * ম্যানেজার Pending অবস্থায় থাকা বুকিং গ্রহণ (Confirmed) অথবা প্রত্যাখ্যান (Rejected) করে।
 */
async function decideBooking(
  id: string,
  payload: BookingDecisionInput,
  actorUserId: string,
): Promise<IPopulatedBooking> {
  const existingBooking = await Booking.findById(id)
    .select("_id managerId bookingStatus")
    .lean();

  if (!existingBooking) {
    throw new AppError(404, "Booking not found.");
  }

  if (!existingBooking.managerId.equals(actorUserId)) {
    throw new AppError(
      403,
      "You can only accept or reject bookings assigned to you.",
    );
  }

  if (existingBooking.bookingStatus !== "Pending") {
    throw new AppError(
      400,
      `Only pending bookings can be accepted or rejected. Current status: ${existingBooking.bookingStatus}.`,
    );
  }

  const updated = await Booking.findOneAndUpdate(
    { _id: existingBooking._id, bookingStatus: "Pending" },
    { $set: { bookingStatus: payload.decision } },
    { returnDocument: "after", runValidators: true },
  )
    .select("_id")
    .lean();

  if (!updated) {
    throw new AppError(
      409,
      "Booking status changed before this decision could be applied. Please refresh and try again.",
    );
  }

  return findPopulatedBookingById(id);
}

/**
 * ম্যানেজার ইভেন্টের অগ্রগতি কঠোরভাবে এক ধাপ করে সামনে এগিয়ে নেয়:
 * Confirmed -> Preparation -> In Progress -> Completed।
 * paymentStatus কখনোই এই ফাংশন থেকে পরিবর্তন করা হয় না।
 */
async function updateBookingStatus(
  id: string,
  payload: UpdateBookingStatusInput,
  actorUserId: string,
): Promise<IPopulatedBooking> {
  const existingBooking = await Booking.findById(id)
    .select("_id managerId bookingStatus")
    .lean();

  if (!existingBooking) {
    throw new AppError(404, "Booking not found.");
  }

  if (!existingBooking.managerId.equals(actorUserId)) {
    throw new AppError(
      403,
      "You can only update progress for bookings assigned to you.",
    );
  }

  const expectedNextStatus = NEXT_PROGRESS_STATUS[existingBooking.bookingStatus];

  if (!expectedNextStatus) {
    throw new AppError(
      400,
      `Cannot advance booking status from ${existingBooking.bookingStatus}.`,
    );
  }

  if (payload.bookingStatus !== expectedNextStatus) {
    throw new AppError(
      400,
      `Invalid status transition from ${existingBooking.bookingStatus} to ${payload.bookingStatus}. Next allowed status is ${expectedNextStatus}.`,
    );
  }

  const updated = await Booking.findOneAndUpdate(
    { _id: existingBooking._id, bookingStatus: existingBooking.bookingStatus },
    { $set: { bookingStatus: payload.bookingStatus } },
    { returnDocument: "after", runValidators: true },
  )
    .select("_id")
    .lean();

  if (!updated) {
    throw new AppError(
      409,
      "Booking status changed before this update could be applied. Please refresh and try again.",
    );
  }

  return findPopulatedBookingById(id);
}

/**
 * অ্যাডমিন রিপোর্টেড বা সন্দেহজনক বুকিং ফ্ল্যাগ করতে, কারণ/নোট লিখতে
 * অথবা প্রয়োজনে অসম্পূর্ণ/অপরিশোধিত বুকিং বাতিল/প্রত্যাখ্যান করতে পারে।
 */
async function moderateBooking(
  id: string,
  payload: ModerateBookingInput,
): Promise<IPopulatedBooking> {
  const existingBooking = await Booking.findById(id)
    .select("_id bookingStatus paymentStatus")
    .lean();

  if (!existingBooking) {
    throw new AppError(404, "Booking not found.");
  }

  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, 1> = {};

  if (payload.isFlagged !== undefined) {
    setFields.isFlagged = payload.isFlagged;
  }

  if (payload.flagReason !== undefined) {
    if (payload.flagReason === "") {
      unsetFields.flagReason = 1;
    } else {
      setFields.flagReason = payload.flagReason;
    }
  }

  if (payload.adminNote !== undefined) {
    if (payload.adminNote === "") {
      unsetFields.adminNote = 1;
    } else {
      setFields.adminNote = payload.adminNote;
    }
  }

  if (payload.bookingStatus !== undefined) {
    if (existingBooking.bookingStatus === "Completed") {
      throw new AppError(
        400,
        "Completed bookings cannot be cancelled or rejected via moderation.",
      );
    }

    if (existingBooking.paymentStatus === "Paid") {
      throw new AppError(
        400,
        "Paid bookings cannot be cancelled or rejected without a refund flow.",
      );
    }

    setFields.bookingStatus = payload.bookingStatus;
  }

  const updateQuery: {
    $set?: Record<string, unknown>;
    $unset?: Record<string, 1>;
  } = {};

  if (Object.keys(setFields).length > 0) {
    updateQuery.$set = setFields;
  }
  if (Object.keys(unsetFields).length > 0) {
    updateQuery.$unset = unsetFields;
  }

  if (Object.keys(updateQuery).length > 0) {
    await Booking.findByIdAndUpdate(id, updateQuery, {
      returnDocument: "after",
      runValidators: true,
    });
  }

  return findPopulatedBookingById(id);
}

// বুকিং মডিউলের বিজনেস লজিক একসাথে এক্সপোর্ট করা হলো
export const bookingService = {
  createBooking,
  getCustomerBookings,
  getManagerBookings,
  getAllBookingsForAdmin,
  getBookingById,
  cancelBooking,
  decideBooking,
  updateBookingStatus,
  moderateBooking,
};
