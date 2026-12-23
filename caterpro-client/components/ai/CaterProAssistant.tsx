"use client"

import {
  type ReactNode,
  type SubmitEvent,
  useEffect,
  useRef,
  useState,
} from "react"
import Image from "next/image"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import {
  AlertCircle,
  ArrowUpRight,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react"

import { formatBdtAmount } from "@/components/bookings/BookingStatusBadge"
import { Button } from "@/components/ui/button"
import { authFetch } from "@/lib/api-auth"
import { cn } from "@/lib/utils"
import type {
  AiChatRequestPayload,
  AiChatResponseData,
  AiHistoryItem,
  AiRecommendedPackage,
} from "@/types/ai.types"
import type { ApiResponse } from "@/types/api.types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
).replace(/\/$/, "")

const MAX_MESSAGE_LENGTH = 1000
const MAX_HISTORY_ITEMS = 10

/**
 * চ্যাট UI-এর ভেতরে প্রদর্শিত প্রতিটি মেসেজের লোকাল টাইপ।
 */
interface ChatMessage {
  id: string
  role: "user" | "model"
  text: string
  recommendedPackages?: AiRecommendedPackage[]
}

/**
 * খালি চ্যাট স্ক্রিনে দ্রুত প্রশ্ন পাঠানোর সাজেশন চিপ তালিকা।
 */
const QUICK_PROMPTS: string[] = [
  "আমার বুকিংয়ের বর্তমান স্ট্যাটাস কী?",
  "আমার শেষ পেমেন্টের তথ্য দেখাও",
  "১০০ জনের বিয়ের জন্য ৬০০ টাকার নিচে প্যাকেজ দেখাও",
]

/**
 * JSON রেসপন্স নিরাপদভাবে পার্স করে, যাতে নন-JSON এররে UI ক্র্যাশ না করে।
 */
async function safeParseJson<T>(
  response: Response
): Promise<ApiResponse<T> | null> {
  try {
    return (await response.json()) as ApiResponse<T>
  } catch {
    return null
  }
}

/**
 * প্রতিটি চ্যাট মেসেজের জন্য ইউনিক লোকাল আইডি তৈরি করে।
 */
function createMessageId(prefix: "user" | "model"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * রিকমেন্ডেড প্যাকেজ কার্ডের ছবির URLটি নিরাপদ কি না যাচাই করে।
 */
function hasValidImageUrl(url: string): boolean {
  const trimmed = url.trim()
  return trimmed.startsWith("https://") || trimmed.startsWith("http://")
}

/**
 * ইনলাইন মার্কডাউন (`**bold**`, `*italic*`, `` `code` ``) নিরাপদ React নোডে রূপান্তর করে।
 * XSS ঝুঁকি এড়াতে এখানে কোনো `dangerouslySetInnerHTML` ব্যবহার করা হয়নি।
 */
function renderInlineFormatted(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g
  const parts = text.split(pattern)

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      )
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>
      )
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded bg-stone-100 px-1 py-0.5 text-[12px] text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      )
    }

    return part
  })
}

/**
 * AI উত্তরের মার্কডাউন টেক্সটকে (হেডিং, বুলেট লিস্ট, নম্বর লিস্ট, প্যারাগ্রাফ)
 * প্রফেশনাল ও সহজে পাঠযোগ্য UI ব্লকে সাজিয়ে দেখায়।
 */
function AssistantMessageContent({ text }: { text: string }) {
  const lines = text.split(/\r?\n/)
  const blocks: ReactNode[] = []
  let bulletItems: string[] = []
  let numberedItems: Array<{ marker: string; content: string }> = []
  let blockIndex = 0

  const flushLists = () => {
    if (bulletItems.length > 0) {
      const items = bulletItems
      const key = `ul-${blockIndex++}`
      blocks.push(
        <ul key={key} className="space-y-1.5 pl-0.5">
          {items.map((item, idx) => (
            <li
              key={`${key}-${idx}`}
              className="flex items-start gap-2 text-[13px] leading-relaxed text-foreground/90"
            >
              <span
                className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/75"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                {renderInlineFormatted(item, `${key}-${idx}`)}
              </span>
            </li>
          ))}
        </ul>
      )
      bulletItems = []
    }

    if (numberedItems.length > 0) {
      const items = numberedItems
      const key = `ol-${blockIndex++}`
      blocks.push(
        <ol key={key} className="space-y-1.5 pl-0.5">
          {items.map((item, idx) => (
            <li
              key={`${key}-${idx}`}
              className="flex items-start gap-2 text-[13px] leading-relaxed text-foreground/90"
            >
              <span className="mt-0.5 shrink-0 text-xs font-semibold text-primary">
                {item.marker}.
              </span>
              <span className="min-w-0 flex-1">
                {renderInlineFormatted(item.content, `${key}-${idx}`)}
              </span>
            </li>
          ))}
        </ol>
      )
      numberedItems = []
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()

    if (!line) {
      flushLists()
      continue
    }

    // বুলেট লিস্ট আইটেম (`* item` অথবা `- item`)
    const bulletMatch = line.match(/^[*-]\s+(.*)$/)
    if (bulletMatch) {
      if (numberedItems.length > 0) {
        flushLists()
      }
      bulletItems.push(bulletMatch[1])
      continue
    }

    // নম্বরযুক্ত লিস্ট আইটেম (ইংরেজি বা বাংলা সংখ্যা: `1.` বা `১.`)
    const numberedMatch = line.match(/^([0-9০-৯]+)[.)]\s+(.*)$/)
    if (numberedMatch) {
      if (bulletItems.length > 0) {
        flushLists()
      }
      numberedItems.push({
        marker: numberedMatch[1],
        content: numberedMatch[2],
      })
      continue
    }

    flushLists()

    // মার্কডাউন হেডিং (`#`, `##`, `###`)
    const headingMatch = line.match(/^#{1,3}\s+(.*)$/)
    if (headingMatch) {
      const key = `h-${blockIndex++}`
      blocks.push(
        <h3
          key={key}
          className="border-b border-border/70 pt-1 pb-1 text-[13px] font-semibold text-primary"
        >
          {renderInlineFormatted(headingMatch[1], key)}
        </h3>
      )
      continue
    }

    // পুরো লাইনটি শুধুই বোল্ড হলে (`**১. রাজকীয়...**`) সেটিকে সেকশন হেডার হিসেবে দেখানো হচ্ছে
    const sectionHeaderMatch = line.match(/^\*\*([^*]+)\*\*:?$/)
    if (sectionHeaderMatch) {
      const key = `sec-${blockIndex++}`
      blocks.push(
        <h3
          key={key}
          className="border-b border-border/70 pt-1 pb-1 text-[13px] font-semibold text-primary"
        >
          {sectionHeaderMatch[1].replace(/:$/, "")}
        </h3>
      )
      continue
    }

    // সাধারণ প্যারাগ্রাফ
    const key = `p-${blockIndex++}`
    blocks.push(
      <p
        key={key}
        className="text-[13px] leading-relaxed text-foreground/95"
      >
        {renderInlineFormatted(line, key)}
      </p>
    )
  }

  flushLists()

  return <div className="space-y-2.5">{blocks}</div>
}

/**
 * ফ্লোটিং CaterPro Assistant চ্যাট উইজেট (শুধু ড্যাশবোর্ডে দেখানো হয়):
 * authFetch দিয়ে JWT টোকেনসহ `POST /api/v1/ai/chat` কল করে MongoDB-এর আসল
 * অ্যাক্টিভ প্যাকেজ এবং লগইনকৃত ইউজারের নিজস্ব বুকিং ও পেমেন্ট স্ট্যাটাস জানায়।
 */
export function CaterProAssistant() {
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState<string>("")
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [failedPayload, setFailedPayload] =
    useState<AiChatRequestPayload | null>(null)

  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // নতুন মেসেজ বা লোডিং স্টেট বদলালে স্বয়ংক্রিয়ভাবে নিচে স্ক্রল করা হচ্ছে
  useEffect(() => {
    if (!isOpen) {
      return
    }
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [isOpen, messages, isLoading, errorMessage])

  // চ্যাট প্যানেল খুললে ইনপুট ফিল্ডে ফোকাস দেওয়া হচ্ছে
  useEffect(() => {
    if (!isOpen) {
      return
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus()
    }, 180)
    return () => window.clearTimeout(timer)
  }, [isOpen])

  // Escape চাপলে প্যানেল বন্ধ করা হচ্ছে
  useEffect(() => {
    if (!isOpen) {
      return
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen])

  // কম্পোনেন্ট আনমাউন্ট হলে চলমান রিকোয়েস্ট বাতিল করা হচ্ছে
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  /**
   * ব্যাকএন্ডের `/api/v1/ai/chat` এন্ডপয়েন্টে মেসেজ ও সীমিত চ্যাট হিস্ট্রি পাঠায়।
   */
  async function requestAssistantReply(payload: AiChatRequestPayload) {
    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setIsLoading(true)
    setErrorMessage(null)
    setFailedPayload(null)

    try {
      const response = await authFetch(`${API_BASE_URL}/api/v1/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })

      const json = await safeParseJson<AiChatResponseData>(response)

      if (!response.ok || !json?.success || !json.data) {
        throw new Error(
          json?.message ??
            "Could not get a response from CaterPro Assistant. Please try again."
        )
      }

      if (controller.signal.aborted) {
        return
      }

      const assistantMessage: ChatMessage = {
        id: createMessageId("model"),
        role: "model",
        text: json.data.reply,
        recommendedPackages: json.data.recommendedPackages,
      }

      setMessages((previous) => [...previous, assistantMessage])
    } catch (error: unknown) {
      if (controller.signal.aborted) {
        return
      }

      const message =
        error instanceof Error
          ? error.message
          : "Network error while contacting CaterPro Assistant."

      setErrorMessage(message)
      setFailedPayload(payload)
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
      }
      if (!controller.signal.aborted) {
        setIsLoading(false)
      }
    }
  }

  /**
   * ইউজারের মেসেজ লিস্টে যুক্ত করে এবং সর্বশেষ ১০টি মেসেজ হিস্ট্রি হিসেবে ব্যাকএন্ডে পাঠায়।
   */
  async function sendMessage(rawText: string) {
    const trimmed = rawText.trim()
    if (!trimmed || isLoading) {
      return
    }

    const boundedText = trimmed.slice(0, MAX_MESSAGE_LENGTH)

    // ব্যাকএন্ডের Zod স্কিমা অনুযায়ী সর্বশেষ ১০টি মেসেজ হিস্ট্রি হিসেবে পাঠানো হচ্ছে
    const history: AiHistoryItem[] = messages
      .slice(-MAX_HISTORY_ITEMS)
      .map((item) => ({
        role: item.role,
        text: item.text.slice(0, 2000),
      }))

    const userMessage: ChatMessage = {
      id: createMessageId("user"),
      role: "user",
      text: boundedText,
    }

    setMessages((previous) => [...previous, userMessage])
    setInputValue("")

    await requestAssistantReply({
      message: boundedText,
      history,
    })
  }

  /**
   * ফর্ম সাবমিট হলে (React 19 SubmitEvent) মেসেজ পাঠায়।
   */
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(inputValue)
  }

  /**
   * ব্যর্থ হওয়া সর্বশেষ রিকোয়েস্টটি ডুপ্লিকেট বাবল না বানিয়েই পুনরায় পাঠায়।
   */
  function handleRetry() {
    if (!failedPayload || isLoading) {
      return
    }
    void requestAssistantReply(failedPayload)
  }

  /**
   * চলমান রিকোয়েস্ট বাতিল করে পুরো চ্যাট হিস্ট্রি পরিষ্কার করে।
   */
  function handleClearChat() {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    setMessages([])
    setInputValue("")
    setIsLoading(false)
    setErrorMessage(null)
    setFailedPayload(null)
    inputRef.current?.focus()
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {/* চ্যাট প্যানেল (স্মুথ ওপেন/ক্লোজ অ্যানিমেশনসহ) */}
      <AnimatePresence>
        {isOpen ? (
          <motion.section
            key="caterpro-assistant-panel"
            role="dialog"
            aria-label="CaterPro Assistant chat"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-[min(580px,calc(100vh-7rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-stone-900/15 sm:w-105"
          >
            {/* হেডার */}
            <header className="flex items-center justify-between border-b border-primary/15 bg-primary px-4 py-3 text-primary-foreground">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Sparkles className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-serif text-base leading-tight font-semibold">
                    CaterPro Assistant
                  </h2>
                  <p className="truncate text-[11px] text-primary-foreground/80">
                    Live packages, menus &amp; pricing
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {messages.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClearChat}
                    title="Clear conversation"
                    aria-label="Clear conversation"
                    className="inline-flex size-8 items-center justify-center rounded-lg text-primary-foreground/85 transition-colors hover:bg-white/15 hover:text-primary-foreground"
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Close assistant"
                  aria-label="Close assistant"
                  className="inline-flex size-8 items-center justify-center rounded-lg text-primary-foreground/85 transition-colors hover:bg-white/15 hover:text-primary-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* মেসেজ লিস্ট এরিয়া */}
            <div className="flex-1 space-y-4 overflow-y-auto bg-background px-4 py-4">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col justify-between gap-4">
                  <div className="space-y-2.5 rounded-xl border border-border bg-card p-4">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                      <Sparkles className="size-3" aria-hidden="true" />
                      AI Catering Advisor
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      আপনাকে কীভাবে সাহায্য করতে পারি?
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Ask about available packages, menus, pricing, or your own
                      booking progress and last payment status.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                      Quick questions
                    </p>
                    <div className="flex flex-col gap-2">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt)}
                          disabled={isLoading}
                          className="rounded-xl border border-border bg-card px-3 py-2 text-left text-xs text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-50"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((message) => {
                    const isUser = message.role === "user"
                    return (
                      <div
                        key={message.id}
                        className={cn(
                          "flex flex-col gap-2",
                          isUser ? "items-end" : "items-start"
                        )}
                      >
                        <div
                          className={cn(
                            "rounded-2xl px-3.5 py-2.5 shadow-xs",
                            isUser
                              ? "max-w-[85%] rounded-br-sm bg-primary text-sm leading-relaxed whitespace-pre-wrap text-primary-foreground"
                              : "max-w-[94%] rounded-bl-sm border border-border bg-card px-4 py-3 text-foreground"
                          )}
                        >
                          {isUser ? (
                            message.text
                          ) : (
                            <AssistantMessageContent text={message.text} />
                          )}
                        </div>

                        {/* AI উত্তরের সাথে MongoDB থেকে ম্যাচ হওয়া ক্লিকেবল প্যাকেজ কার্ড */}
                        {!isUser &&
                        message.recommendedPackages &&
                        message.recommendedPackages.length > 0 ? (
                          <div className="flex w-full max-w-[92%] flex-col gap-2">
                            {message.recommendedPackages.map((pkg) => (
                              <Link
                                key={pkg._id}
                                href={`/packages/${pkg._id}`}
                                className="group flex items-center gap-3 rounded-xl border border-border bg-card p-2 transition-all hover:border-primary/40 hover:shadow-sm"
                              >
                                <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-stone-100">
                                  {hasValidImageUrl(pkg.image) ? (
                                    <Image
                                      src={pkg.image}
                                      alt={pkg.name}
                                      fill
                                      sizes="48px"
                                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                  ) : (
                                    <UtensilsCrossed
                                      className="size-4 text-muted-foreground"
                                      aria-hidden="true"
                                    />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold text-foreground group-hover:text-primary">
                                    {pkg.name}
                                  </p>
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {pkg.categoryName}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                                    <span className="font-semibold text-primary">
                                      {formatBdtAmount(pkg.pricePerPerson)}
                                      /person
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 text-muted-foreground">
                                      <Users
                                        className="size-3"
                                        aria-hidden="true"
                                      />
                                      Min {pkg.minGuestCount}
                                    </span>
                                  </div>
                                </div>

                                <ArrowUpRight
                                  className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                                  aria-hidden="true"
                                />
                              </Link>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    )
                  })}

                  {/* লোডিং ইন্ডিকেটর */}
                  {isLoading ? (
                    <div className="flex items-start">
                      <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-border bg-card px-3.5 py-2.5 text-xs text-muted-foreground shadow-xs">
                        <Loader2
                          className="size-3.5 animate-spin text-primary"
                          aria-hidden="true"
                        />
                        Checking live packages...
                      </div>
                    </div>
                  ) : null}
                </>
              )}

              {/* ইনলাইন এরর ব্যানার ও Retry অপশন */}
              {errorMessage ? (
                <div
                  role="alert"
                  className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      className="mt-0.5 size-4 shrink-0 text-rose-600"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">{errorMessage}</p>
                  </div>
                  {failedPayload ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleRetry}
                        disabled={isLoading}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 ring-1 ring-rose-200 transition-colors hover:bg-rose-100 disabled:opacity-50"
                      >
                        <RotateCcw className="size-3" aria-hidden="true" />
                        Retry
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div ref={messagesEndRef} />
            </div>

            {/* মেসেজ ইনপুট ফর্ম */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-border bg-card p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  placeholder="Ask about packages, menus, price..."
                  maxLength={MAX_MESSAGE_LENGTH}
                  disabled={isLoading}
                  aria-label="Ask CaterPro Assistant"
                  className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none disabled:opacity-60"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={isLoading || inputValue.trim().length === 0}
                  aria-label="Send message"
                  className="size-10 shrink-0 rounded-xl"
                >
                  {isLoading ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Send className="size-4" aria-hidden="true" />
                  )}
                </Button>
              </div>
              <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
                Live packages &amp; your own account status from CaterPro DB.
              </p>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* ফ্লোটিং টগল বাটন */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        aria-label={
          isOpen ? "Close CaterPro Assistant" : "Open CaterPro Assistant"
        }
        className="inline-flex h-13 items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/30 transition-colors hover:bg-[#6B0F2B] focus:ring-2 focus:ring-primary/40 focus:ring-offset-2 focus:outline-none"
      >
        {isOpen ? (
          <>
            <X className="size-5" aria-hidden="true" />
            <span className="hidden sm:inline">Close</span>
          </>
        ) : (
          <>
            <MessageSquareText className="size-5" aria-hidden="true" />
            <span className="hidden sm:inline">Ask AI</span>
          </>
        )}
      </motion.button>
    </div>
  )
}
