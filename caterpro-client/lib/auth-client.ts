import { jwtClient } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

/**
 * CaterPro ফ্রন্টএন্ডের BetterAuth ক্লায়েন্ট।
 * এখানে আলাদা করে ব্যাকএন্ডের `baseURL` না দেওয়ায় সব Auth রিকোয়েস্ট (`/api/auth/*`)
 * ফ্রন্টএন্ডের নিজস্ব ডোমেইনে (same-origin) যায় এবং `next.config.ts`-এর `rewrites`
 * সেগুলো ব্যাকএন্ডে ফরোয়ার্ড করে। এতে লগইন কুকি first-party হিসেবে কাজ করে
 * (Chrome Incognito ও Safari-তেও থার্ড-পার্টি কুকি ব্লক হয় না)।
 */
export const authClient = createAuthClient({
  plugins: [jwtClient()],
})
