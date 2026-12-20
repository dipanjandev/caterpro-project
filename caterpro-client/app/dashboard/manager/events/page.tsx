import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Event Progress — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজার ড্যাশবোর্ডের Event Progress প্লেসহোল্ডার পেজ।
 */
export default function ManagerEventsPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Event Progress
    </h1>
  )
}
