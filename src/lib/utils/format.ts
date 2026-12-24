import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatRelativeTime(isoDate?: string | Date | null): string {
  if (!isoDate) return ""
  const date = typeof isoDate === "string" ? new Date(isoDate) : isoDate
  if (Number.isNaN(date.getTime())) return ""

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSeconds < 0) return formatShortDate(date)
  if (diffSeconds < 45) return "Just now"
  if (diffSeconds < 60) return "1m ago"

  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes}m ago`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d ago`

  return formatShortDate(date)
}

export function formatShortDate(isoDate?: string | Date | null): string {
  if (!isoDate) return ""
  const date = typeof isoDate === "string" ? new Date(isoDate) : isoDate
  if (Number.isNaN(date.getTime())) return ""

  const now = new Date()
  const sameYear = date.getFullYear() === now.getFullYear()
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  })
}

export function formatFullDate(isoDate?: string | Date | null): string {
  if (!isoDate) return ""
  const date = typeof isoDate === "string" ? new Date(isoDate) : isoDate
  if (Number.isNaN(date.getTime())) return ""

  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

export function formatEventDateParts(isoDate?: string | Date | null): {
  month: string
  day: string
  weekday: string
} {
  if (!isoDate) return { month: "—", day: "—", weekday: "" }
  const date = typeof isoDate === "string" ? new Date(isoDate) : isoDate
  if (Number.isNaN(date.getTime())) return { month: "—", day: "—", weekday: "" }

  return {
    month: date.toLocaleDateString("en-IN", { month: "short" }).toUpperCase(),
    day: String(date.getDate()),
    weekday: date.toLocaleDateString("en-IN", { weekday: "short" }),
  }
}

export function getTimeRemaining(isoDate?: string | Date | null): {
  expired: boolean
  label: string
} {
  if (!isoDate) return { expired: false, label: "Open" }
  const target = typeof isoDate === "string" ? new Date(isoDate) : isoDate
  if (Number.isNaN(target.getTime())) return { expired: false, label: "Open" }

  const diffMs = target.getTime() - Date.now()
  if (diffMs <= 0) return { expired: true, label: "Ended" }

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays >= 1) return { expired: false, label: `${diffDays}d left` }
  if (diffHours >= 1) return { expired: false, label: `${diffHours}h left` }
  const diffMins = Math.max(1, Math.floor(diffMs / (1000 * 60)))
  return { expired: false, label: `${diffMins}m left` }
}

export function getInitials(name?: string | null): string {
  if (!name) return "?"
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function isVideoUrl(url: string): boolean {
  const clean = url.split("?")[0].toLowerCase()
  return (
    clean.includes("/video/upload/") ||
    /\.(mp4|mov|avi|mkv|webm|m4v)$/.test(clean)
  )
}

export function isSafeHttpUrl(url?: string | null): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    )
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

export function formatNumber(n?: number | null): string {
  if (typeof n !== "number" || Number.isNaN(n)) return "0"
  return new Intl.NumberFormat("en-IN").format(n)
}
