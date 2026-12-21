import { AppError } from "../../utils/AppError.js";
import { type IUser, User } from "./user.model.js";

// প্রোফাইল API রেসপন্সে শুধু নিরাপদ ফিল্ডগুলো ফেরত দেওয়ার জন্য প্রোজেকশন
const PUBLIC_USER_PROFILE_FIELDS =
  "_id name email emailVerified image role phone address isActive businessName businessDescription businessImage createdAt updatedAt";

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

// ইউজার মডিউলের বিজনেস লজিক একসাথে এক্সপোর্ট করা হলো
export const userService = {
  getMyProfile,
};
