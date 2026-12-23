import { authClient } from "./auth-client"

/**
 * BetterAuth-এর মাধ্যমে লগইনকৃত ইউজারের সর্বশেষ JWT টোকেন সংগ্রহ করে।
 * ইউজার লগইন না থাকলে বা টোকেন পাওয়া না গেলে নিরাপদভাবে null রিটার্ন করে।
 */
export async function getAccessToken(): Promise<string | null> {
  try {
    const result = await authClient.token()

    if (result.error || !result.data?.token) {
      return null
    }

    return result.data.token
  } catch {
    return null
  }
}

/**
 * বিদ্যমান হেডারগুলোর সাথে Authorization: Bearer <token> হেডার যুক্ত করে রিটার্ন করে।
 * এতে Content-Type বা FormData-এর অটো-হেডার অক্ষুণ্ণ থাকে।
 */
export async function getAuthHeaders(
  extraHeaders?: HeadersInit,
): Promise<Headers> {
  const headers = new Headers(extraHeaders)
  const token = await getAccessToken()

  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  return headers
}

/**
 * প্রোটেক্টেড ব্যাকএন্ড API রিকোয়েস্টের জন্য অথেন্টিকেটেড fetch হেল্পার।
 * প্রতিটি রিকোয়েস্টে স্বয়ংক্রিয়ভাবে JWT Bearer টোকেন যুক্ত করে পাঠায়।
 */
export async function authFetch(
  input: string | URL | Request,
  init: RequestInit = {},
): Promise<Response> {
  const headers = await getAuthHeaders(init.headers)

  return fetch(input, {
    ...init,
    headers,
    credentials: init.credentials ?? "include",
  })
}
