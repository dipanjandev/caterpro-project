import { Button } from "@/components/ui/button"

/**
 * ডিজাইন থিম (Playfair Display, Inter ও Light Mode কালার প্যালেট) যাচাইয়ের
 * জন্য সাময়িক হোম পেজ। মূল হোম পেজ তৈরির সময় এটি আপডেট করা হবে।
 */
export default function Page() {
  return (
    <div className="flex min-h-[calc(100svh-4rem)] items-center justify-center p-6">
      <section className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
        <p className="text-xs font-medium tracking-wider text-gold uppercase">
          Theme Setup Complete
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-foreground">
          CaterPro
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Light Mode palette, Playfair Display headings, Inter body text, and
          Deep Maroon primary actions are ready.
        </p>
        <div className="mt-5 flex items-center gap-3">
          <Button className="hover:bg-primary-hover">Explore Packages</Button>
          <Button variant="outline">Sign In</Button>
        </div>
      </section>
    </div>
  )
}
