import { type UserRole } from "../modules/user/user.model.js";

/**
 * যাচাইকৃত লগইনকৃত ইউজারের তথ্য, যা verifyAuth মিডলওয়্যার req.user-এ যুক্ত করে।
 */
export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

// Express Request টাইপে ঐচ্ছিক user প্রপার্টি যুক্ত করা হলো (strict টাইপ-সেফটির জন্য)
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
