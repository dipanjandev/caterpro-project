import type { Metadata } from "next"
import { PackagePlus } from "lucide-react"

import { AddPackageForm } from "@/components/dashboard/AddPackageForm"

export const metadata: Metadata = {
  title: "Add Package — Manager Dashboard — CaterPro",
}

/**
 * ম্যানেজারের নতুন ক্যাটারিং প্যাকেজ যোগ করার পেজ (`/dashboard/manager/packages`)।
 * SEO এবং হালকা রেন্ডারিংয়ের জন্য পেজটিকে Server Component রাখা হয়েছে;
 * শুধু ইন্টারঅ্যাক্টিভ ফর্ম অংশটি `AddPackageForm` Client Component হিসেবে যুক্ত করা হয়েছে।
 */
export default function ManagerAddPackagePage() {
  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
          <PackagePlus className="size-5" strokeWidth={1.75} />
        </span>
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Add New Package
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a fixed-price catering package with embedded menu items.
          </p>
        </div>
      </header>

      <AddPackageForm />
    </section>
  )
}
