"use client"

import { useState, type ChangeEvent, type SubmitEvent } from "react"
import { ArrowRight, CheckCircle2, Mail } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

// সাধারণ ইমেইল ফরম্যাট যাচাই করার হালকা রেজেক্স প্যাটার্ন
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * ফুটারের নিউজলেটার সাবস্ক্রিপশন ফর্ম (Client Component)।
 * পুরো Footer-কে Server Component হিসেবে রেখে শুধু এই ছোট ইন্টারঅ্যাক্টিভ ফর্মটি
 * আলাদা রাখা হয়েছে যাতে অপ্রয়োজনীয় জাভাস্ক্রিপ্ট লোড না হয়।
 * বর্তমানে এটি ক্লায়েন্ট-সাইড ভ্যালিডেশনসহ UI প্রিভিউ হিসেবে কাজ করে।
 */
export function NewsletterForm() {
  const [email, setEmail] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null)

  /**
   * ইউজার ইমেইল টাইপ করলে আগের এরর বা সফল মেসেজ পরিষ্কার করে।
   */
  const handleEmailChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value)
    if (errorMessage) setErrorMessage(null)
    if (subscribedEmail) setSubscribedEmail(null)
  }

  /**
   * সাবমিট ইভেন্টে ইমেইল যাচাই করে তাৎক্ষণিক ফিডব্যাক দেখায়।
   * React 19-এর নিয়ম অনুযায়ী deprecated FormEvent-এর বদলে SubmitEvent ব্যবহার করা হয়েছে।
   */
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setErrorMessage("Please enter your email address.")
      return
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address.")
      return
    }

    setErrorMessage(null)
    setSubscribedEmail(trimmedEmail)
    setEmail("")
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row"
      >
        <div className="relative flex-1">
          <Mail
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="email"
            name="newsletter-email"
            value={email}
            onChange={handleEmailChange}
            placeholder="you@example.com"
            autoComplete="email"
            aria-label="Email address for newsletter"
            aria-invalid={Boolean(errorMessage)}
            aria-describedby={
              errorMessage
                ? "newsletter-error"
                : subscribedEmail
                  ? "newsletter-success"
                  : undefined
            }
            className="h-10 rounded-lg bg-background pl-9 text-sm"
          />
        </div>
        <Button
          type="submit"
          className="h-10 shrink-0 gap-1.5 rounded-lg px-4 text-sm font-medium shadow-sm hover:bg-primary-hover"
        >
          Subscribe
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </form>

      {errorMessage ? (
        <p
          id="newsletter-error"
          role="alert"
          className="text-xs font-medium text-destructive"
        >
          {errorMessage}
        </p>
      ) : subscribedEmail ? (
        <p
          id="newsletter-success"
          role="status"
          className="flex items-start gap-1.5 text-xs font-medium text-emerald-700"
        >
          <CheckCircle2
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span>
            Thank you! <span className="font-semibold">{subscribedEmail}</span>{" "}
            has been noted for menu updates.
          </span>
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Seasonal menus &amp; curated event offers. No spam.
        </p>
      )}
    </div>
  )
}
