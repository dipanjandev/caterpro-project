import { jwtClient } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

/**
 * CaterPro ফ্রন্টএন্ডের BetterAuth ক্লায়েন্ট।
 * সব Login, Register, Logout ও Session রিকোয়েস্ট ব্যাকএন্ডে (caterpro-server) পাঠায়।
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000",
  plugins: [jwtClient()],
})
