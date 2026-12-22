"use client"

import { useState, type ChangeEvent, type SubmitEvent } from "react"
import { CheckCircle2, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// সাধারণ ইমেইল ফরম্যাট যাচাই করার প্যাটার্ন
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// একক-ফাইল লোকাল UI টাইপ (GEMINI.md অনুযায়ী কম্পোনেন্টের ভেতরেই রাখা হয়েছে)
interface ContactFormState {
  name: string
  email: string
  subject: string
  message: string
}

type ContactFormErrors = Partial<Record<keyof ContactFormState, string>>

const INITIAL_FORM_STATE: ContactFormState = {
  name: "",
  email: "",
  subject: "",
  message: "",
}

/**
 * Contact পেজের ইন্টারঅ্যাক্টিভ মেসেজ ফর্ম (Client Component)।
 * পুরো `/contact` পেজকে Server Component রেখে শুধু এই ফর্মটি আলাদা করা হয়েছে।
 * React 19-এর নিয়ম অনুযায়ী deprecated FormEvent-এর বদলে SubmitEvent ব্যবহার করা হয়েছে।
 */
export function ContactForm() {
  const [formData, setFormData] = useState<ContactFormState>(INITIAL_FORM_STATE)
  const [errors, setErrors] = useState<ContactFormErrors>({})
  const [submittedName, setSubmittedName] = useState<string | null>(null)

  /**
   * ইনপুট পরিবর্তনের সাথে সাথে সেই ফিল্ডের আগের এরর পরিষ্কার করে।
   */
  const handleFieldChange =
    (field: keyof ContactFormState) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value
      setFormData((prev) => ({ ...prev, [field]: value }))
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }))
      }
      if (submittedName) {
        setSubmittedName(null)
      }
    }

  /**
   * সব প্রয়োজনীয় ফিল্ড ক্লায়েন্ট-সাইডে যাচাই করে এরর ম্যাপ রিটার্ন করে।
   */
  const validateForm = (data: ContactFormState): ContactFormErrors => {
    const nextErrors: ContactFormErrors = {}

    if (data.name.trim().length < 2) {
      nextErrors.name = "Please enter your full name."
    }

    if (!EMAIL_PATTERN.test(data.email.trim())) {
      nextErrors.email = "Please enter a valid email address."
    }

    if (data.subject.trim().length < 3) {
      nextErrors.subject = "Please enter a short subject."
    }

    if (data.message.trim().length < 10) {
      nextErrors.message = "Please write at least 10 characters in your message."
    }

    return nextErrors
  }

  /**
   * ফর্ম সাবমিট হলে ভ্যালিডেশন শেষে তাৎক্ষণিক নিশ্চিতকরণ বার্তা দেখায়।
   */
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const validationErrors = validateForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setSubmittedName(formData.name.trim())
    setFormData(INITIAL_FORM_STATE)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {submittedName && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <p>
            Thank you, <span className="font-semibold">{submittedName}</span>!
            Your message has been captured. For immediate assistance, please
            reach us by phone or email directly.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">Full Name</Label>
          <Input
            id="contact-name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleFieldChange("name")}
            placeholder="Your full name"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            className="h-10 rounded-lg bg-background"
          />
          {errors.name && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contact-email">Email Address</Label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleFieldChange("email")}
            placeholder="you@example.com"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            className="h-10 rounded-lg bg-background"
          />
          {errors.email && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-subject">Subject</Label>
        <Input
          id="contact-subject"
          name="subject"
          type="text"
          value={formData.subject}
          onChange={handleFieldChange("subject")}
          placeholder="Event inquiry or partner request"
          aria-invalid={Boolean(errors.subject)}
          className="h-10 rounded-lg bg-background"
        />
        {errors.subject && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {errors.subject}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-message">Message</Label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          value={formData.message}
          onChange={handleFieldChange("message")}
          placeholder="Tell us about your event date, guest count, or question..."
          aria-invalid={Boolean(errors.message)}
          className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
        />
        {errors.message && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {errors.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          Partner inquiries &amp; general support are both welcome.
        </p>
        <Button
          type="submit"
          className="h-10 gap-2 rounded-lg px-6 text-sm font-medium shadow-sm hover:bg-primary-hover"
        >
          <Send className="size-4" aria-hidden="true" />
          Send Message
        </Button>
      </div>
    </form>
  )
}
