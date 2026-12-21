import type { UserRole } from "@/types/auth.types"

/**
 * GET /api/v1/users/me থেকে পাওয়া ইউজার প্রোফাইলের শেয়ার্ড টাইপ।
 * ব্যাকএন্ডের src/modules/user/user.model.ts-এর IUser কাঠামোর সাথে মিলিয়ে রাখা হয়েছে।
 */
export interface UserProfile {
  _id: string
  name: string
  email: string
  emailVerified: boolean
  image?: string
  role: UserRole
  phone?: string
  address?: string
  isActive: boolean
  businessName?: string
  businessDescription?: string
  businessImage?: string
  createdAt?: string
  updatedAt?: string
}
