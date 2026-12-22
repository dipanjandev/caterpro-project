/**
 * AI চ্যাট মেসেজের প্রেরক ভূমিকা:
 * `user` হলো ব্যবহারকারী এবং `model` হলো CaterPro Assistant।
 */
export type AiChatRole = "user" | "model"

/**
 * ব্যাকএন্ডে কনটেক্সট হিসেবে পাঠানো আগের চ্যাট মেসেজের গঠন।
 */
export interface AiHistoryItem {
  role: AiChatRole
  text: string
}

/**
 * AI উত্তরের সাথে MongoDB থেকে আসা ক্লিকেবল রিকমেন্ডেড প্যাকেজের গঠন।
 */
export interface AiRecommendedPackage {
  _id: string
  name: string
  categoryName: string
  pricePerPerson: number
  minGuestCount: number
  image: string
  isFeatured: boolean
}

/**
 * `POST /api/v1/ai/chat` রিকোয়েস্ট বডির টাইপ।
 */
export interface AiChatRequestPayload {
  message: string
  history: AiHistoryItem[]
}

/**
 * `POST /api/v1/ai/chat` রেসপন্সের `data` অংশের টাইপ।
 */
export interface AiChatResponseData {
  reply: string
  recommendedPackages: AiRecommendedPackage[]
}
