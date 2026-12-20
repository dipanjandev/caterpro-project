import * as React from "react"

const MOBILE_BREAKPOINT = 768
const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

/**
 * ব্রাউজারের মিডিয়া কোয়েরিতে সাবস্ক্রাইব করে, যাতে স্ক্রিনের সাইজ বদলালে
 * React অটোমেটিকভাবে আপডেট পেতে পারে।
 */
function subscribeToMediaQuery(onStoreChange: () => void) {
  const mql = window.matchMedia(MOBILE_QUERY)
  mql.addEventListener("change", onStoreChange)
  return () => mql.removeEventListener("change", onStoreChange)
}

/**
 * ক্লায়েন্টে বর্তমান ভিউপোর্ট মোবাইল ব্রেকপয়েন্টের নিচে কি না তা রিটার্ন করে।
 */
function getIsMobileSnapshot() {
  return window.matchMedia(MOBILE_QUERY).matches
}

/**
 * SSR ও হাইড্রেশনের সময় নিরাপদ ডিফল্ট মান (ডেস্কটপ) রিটার্ন করে।
 */
function getServerSnapshot() {
  return false
}

/**
 * বর্তমান ভিউপোর্ট মোবাইল সাইজ (< 768px) কি না তা শনাক্ত করে।
 * `useEffect`-এ সরাসরি `setState` এড়াতে আধুনিক `useSyncExternalStore` ব্যবহার করা হয়েছে।
 */
export function useIsMobile() {
  return React.useSyncExternalStore(
    subscribeToMediaQuery,
    getIsMobileSnapshot,
    getServerSnapshot
  )
}
