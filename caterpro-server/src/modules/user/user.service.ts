import { type PaginationMeta } from "../../types/api.types.js";
import { AppError } from "../../utils/AppError.js";
import { type IUser, User, type UserRole } from "./user.model.js";
import {
  type CreateManagerInput,
  type GetUsersQueryInput,
  type UpdateMeInput,
} from "./user.validation.js";

// প্রোফাইল API রেসপন্সে শুধু নিরাপদ ফিল্ডগুলো ফেরত দেওয়ার জন্য প্রোজেকশন
const PUBLIC_USER_PROFILE_FIELDS =
  "_id name email emailVerified image role phone address isActive businessName businessDescription businessImage createdAt updatedAt";

// শুধু ম্যানেজার রোলের জন্য অনুমোদিত বিজনেস প্রোফাইল ফিল্ডসমূহ
const MANAGER_BUSINESS_FIELDS = [
  "businessName",
  "businessDescription",
  "businessImage",
] as const;

interface UserListResult {
  users: IUser[];
  meta: PaginationMeta;
}

/**
 * সার্চ টেক্সটে থাকা বিশেষ রেজেক্স অক্ষরগুলো এস্কেপ করে,
 * যাতে নিরাপদভাবে case-insensitive সার্চ চালানো যায় এবং regex error না হয়।
 */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের জন্য সব ইউজারের ফিল্টার্ড ও পেজিনেটেড তালিকা নিয়ে আসে।
 * রোল (customer/manager/admin), অ্যাক্টিভ স্ট্যাটাস ও সার্চ সমর্থন করে।
 */
async function getAllUsers(query: GetUsersQueryInput): Promise<UserListResult> {
  const filter: Record<string, unknown> = {};

  if (query.role) {
    filter.role = query.role;
  }

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === "true";
  }

  if (query.search) {
    const safePattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { name: safePattern },
      { email: safePattern },
      { phone: safePattern },
      { businessName: safePattern },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(PUBLIC_USER_PROFILE_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

/**
 * আইডি অনুযায়ী একজন ইউজারের প্রোফাইল তথ্য ডাটাবেস থেকে খুঁজে আনে।
 * ইউজার না পাওয়া গেলে স্পষ্ট 404 AppError থ্রো করে।
 */
async function getMyProfile(userId: string): Promise<IUser> {
  const user = await User.findById(userId)
    .select(PUBLIC_USER_PROFILE_FIELDS)
    .lean();

  if (!user) {
    throw new AppError(404, "User not found.");
  }

  return user;
}

/**
 * লগইন করা ইউজারের নিজের প্রোফাইল তথ্য আপডেট করে।
 * খালি স্ট্রিং ("") পাঠানো অপশনাল ফিল্ডগুলো $unset করে পরিষ্কারভাবে মুছে দেয়,
 * এবং নন-ম্যানেজার বা ইনঅ্যাক্টিভ ম্যানেজার যেন business* ফিল্ড আপডেট করতে না পারে তা যাচাই করে।
 */
async function updateMyProfile(
  userId: string,
  payload: UpdateMeInput,
): Promise<IUser> {
  const existingUser = await User.findById(userId)
    .select("_id role isActive")
    .lean();

  if (!existingUser) {
    throw new AppError(404, "User not found.");
  }

  const hasBusinessField = MANAGER_BUSINESS_FIELDS.some(
    (field) => payload[field] !== undefined,
  );

  if (existingUser.role !== "manager" && hasBusinessField) {
    throw new AppError(
      403,
      "Only catering managers can update business profile fields.",
    );
  }

  if (!existingUser.isActive && hasBusinessField) {
    throw new AppError(
      403,
      "Inactive manager accounts cannot update business profile fields.",
    );
  }

  const setFields: Partial<Record<keyof UpdateMeInput, string>> = {};
  const unsetFields: Partial<Record<keyof UpdateMeInput, 1>> = {};

  const entries = Object.entries(payload) as [
    keyof UpdateMeInput,
    string | undefined,
  ][];

  for (const [key, value] of entries) {
    if (value === undefined) {
      continue;
    }

    // নাম বাদে অন্যান্য অপশনাল ফিল্ডে "" পাঠালে ডাটাবেস থেকে ফিল্ডটি পরিষ্কারভাবে মুছে ফেলা হয়
    if (key !== "name" && value === "") {
      unsetFields[key] = 1;
    } else {
      setFields[key] = value;
    }
  }

  const updateQuery: {
    $set?: Partial<Record<keyof UpdateMeInput, string>>;
    $unset?: Partial<Record<keyof UpdateMeInput, 1>>;
  } = {};

  if (Object.keys(setFields).length > 0) {
    updateQuery.$set = setFields;
  }
  if (Object.keys(unsetFields).length > 0) {
    updateQuery.$unset = unsetFields;
  }

  const updatedUser = await User.findByIdAndUpdate(userId, updateQuery, {
    returnDocument: "after",
    runValidators: true,
  })
    .select(PUBLIC_USER_PROFILE_FIELDS)
    .lean();

  if (!updatedUser) {
    throw new AppError(404, "User not found.");
  }

  return updatedUser;
}

/**
 * অ্যাডমিনের মাধ্যমে নতুন একটি ক্যাটারিং ম্যানেজার অ্যাকাউন্ট তৈরি করে।
 * ইমেইল আগে থেকে থাকলে 409 Conflict দেয় এবং রোল ও অ্যাক্টিভ স্ট্যাটাস সার্ভার থেকেই manager/true নির্ধারণ করে।
 */
async function createManager(payload: CreateManagerInput): Promise<IUser> {
  const existingUser = await User.exists({ email: payload.email });

  if (existingUser) {
    throw new AppError(409, "A user with this email already exists.");
  }

  const managerData: {
    name: string;
    email: string;
    emailVerified: boolean;
    role: "manager";
    isActive: boolean;
    businessName: string;
    phone?: string;
    businessDescription?: string;
    businessImage?: string;
  } = {
    name: payload.name,
    email: payload.email,
    emailVerified: false,
    role: "manager",
    isActive: true,
    businessName: payload.businessName,
  };

  if (payload.phone) {
    managerData.phone = payload.phone;
  }
  if (payload.businessDescription) {
    managerData.businessDescription = payload.businessDescription;
  }
  if (payload.businessImage) {
    managerData.businessImage = payload.businessImage;
  }

  const created = await User.create(managerData);
  const manager = await User.findById(created._id)
    .select(PUBLIC_USER_PROFILE_FIELDS)
    .lean();

  if (!manager) {
    throw new AppError(500, "Failed to retrieve created manager account.");
  }

  return manager;
}

/**
 * অ্যাডমিনের মাধ্যমে একজন ইউজারের রোল (customer / manager / admin) আপডেট করে।
 * ইউজার না পাওয়া গেলে 404 AppError দেয় এবং আপডেট করা নিরাপদ প্রোফাইল ফেরত পাঠায়।
 */
async function updateUserRole(
  userId: string,
  role: UserRole,
  actorUserId: string,
): Promise<IUser> {
  if (userId === actorUserId && role !== "admin") {
    throw new AppError(
      403,
      "Administrators cannot remove their own admin role.",
    );
  }

  const existingUser = await User.findById(userId)
    .select(PUBLIC_USER_PROFILE_FIELDS)
    .lean();

  if (!existingUser) {
    throw new AppError(404, "User not found.");
  }

  if (existingUser.role === role) {
    return existingUser;
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: { role } },
    {
      returnDocument: "after",
      runValidators: true,
    },
  )
    .select(PUBLIC_USER_PROFILE_FIELDS)
    .lean();

  if (!updatedUser) {
    throw new AppError(404, "User not found.");
  }

  return updatedUser;
}

/**
 * অ্যাডমিনের মাধ্যমে একজন ইউজারের অ্যাক্টিভ স্ট্যাটাস (isActive: true/false) আপডেট করে।
 * ম্যানেজারের ক্ষেত্রে isActive: false হলে তার প্যাকেজগুলো পাবলিক সাইট থেকে স্বয়ংক্রিয়ভাবে
 * হাইড হয়ে যাবে, তবে প্যাকেজের নিজস্ব isAvailable মান অপরিবর্তিত থাকবে।
 */
async function updateUserStatus(
  userId: string,
  isActive: boolean,
  actorUserId: string,
): Promise<IUser> {
  if (userId === actorUserId && !isActive) {
    throw new AppError(
      403,
      "Administrators cannot deactivate their own account.",
    );
  }

  const existingUser = await User.findById(userId)
    .select(PUBLIC_USER_PROFILE_FIELDS)
    .lean();

  if (!existingUser) {
    throw new AppError(404, "User not found.");
  }

  if (existingUser.isActive === isActive) {
    return existingUser;
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: { isActive } },
    {
      returnDocument: "after",
      runValidators: true,
    },
  )
    .select(PUBLIC_USER_PROFILE_FIELDS)
    .lean();

  if (!updatedUser) {
    throw new AppError(404, "User not found.");
  }

  return updatedUser;
}

// ইউজার মডিউলের বিজনেস লজিক একসাথে এক্সপোর্ট করা হলো
export const userService = {
  createManager,
  getAllUsers,
  getMyProfile,
  updateMyProfile,
  updateUserRole,
  updateUserStatus,
};
