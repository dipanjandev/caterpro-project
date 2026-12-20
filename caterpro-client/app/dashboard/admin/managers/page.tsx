import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Managers — Admin Dashboard — CaterPro",
}

/**
 * অ্যাডমিন ড্যাশবোর্ডের Managers প্লেসহোল্ডার পেজ।
 */
export default function AdminManagersPage() {
  return (
    <h1 className="font-heading text-2xl font-semibold text-foreground">
      Managers
    </h1>
  )
}
