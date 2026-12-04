import dayjs from "dayjs"
import { JobMode, JobStatus } from "./types"

export const PIPELINE: JobStatus[] = [
  JobStatus.Applied,
  JobStatus.Assessment,
  JobStatus.Interview,
  JobStatus.Offer,
  JobStatus.Rejected,
  JobStatus.Ghosted,
  JobStatus.Withdrawn,
]

export const LINEAR_STAGES: JobStatus[] = [
  JobStatus.Applied,
  JobStatus.Assessment,
  JobStatus.Interview,
  JobStatus.Offer,
]

export const TERMINAL_STAGES: JobStatus[] = [
  JobStatus.Rejected,
  JobStatus.Ghosted,
  JobStatus.Withdrawn,
]

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export function pct(part: number, total: number): string {
  if (!total) return "0%"
  const text = ((part / total) * 100).toFixed(1).replace(/\.0$/, "")
  return `${text}%`
}

export function userInitials(name: string | null | undefined, email: string | null | undefined): string {
  const trimmed = name?.trim()
  if (trimmed) {
    const parts = trimmed.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
    return trimmed.slice(0, 2).toUpperCase()
  }
  const local = email?.split("@")[0]?.trim()
  if (local) return local.slice(0, 2).toUpperCase()
  return "?"
}

export function userFirstName(name: string | null | undefined, email: string | null | undefined): string {
  const trimmed = name?.trim()
  if (trimmed) return trimmed.split(/\s+/)[0] || "there"
  const local = email?.split("@")[0]?.trim()
  if (local) return local
  return "there"
}

export function dayPart(date: Date): "morning" | "afternoon" | "evening" {
  const hour = date.getHours()
  if (hour < 12) return "morning"
  if (hour < 17) return "afternoon"
  return "evening"
}

export function longDay(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
}

export function shortDate(value: Date | string | null | undefined): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

export function dateInputValue(value: Date | string | null | undefined): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toISOString().slice(0, 10)
}

export function recordStamp(value: Date | string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  const day = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
  return `${day}, ${time}`
}

export function syncedLabel(value: string | null | undefined): string {
  if (!value) return "Never synced"
  const then = new Date(value).getTime()
  if (Number.isNaN(then)) return "Never synced"
  const seconds = Math.round((Date.now() - then) / 1000)
  if (seconds < 45) return "Synced just now"
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `Synced ${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `Synced ${hours} hour${hours === 1 ? "" : "s"} ago`
  const days = Math.round(hours / 24)
  if (days < 14) return `Synced ${days} day${days === 1 ? "" : "s"} ago`
  return `Synced ${shortDate(value)}`
}

export function sinceLabel(value: string | null | undefined, now = new Date()): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString("en-GB", { month: "long" })
  }
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" })
}

export function modeLabel(mode: string): string {
  if (mode === JobMode.FullTime) return "Full-time"
  if (mode === JobMode.PartTime) return "Part-time"
  if (mode === JobMode.Internship) return "Internship"
  return mode
}

export function sourceLabel(source: string): string {
  if (source === "gmail") return "Gmail import"
  if (source === "agent") return "Agent"
  return "Added by you"
}

export function axisMax(count: number): number {
  if (count <= 4) return 4
  return Math.ceil(count / 5) * 5
}

export function last12Months(rows: Array<{ date: string; count: number }>, now = new Date()) {
  const map = new Map(rows.map((row) => [row.date, row.count]))
  const current = dayjs(now)
  return Array.from({ length: 12 }, (_, index) => {
    const month = current.subtract(11 - index, "month")
    const label = month.format("MMM YY")
    return {
      label,
      count: map.get(label) ?? 0,
      current: index === 11,
    }
  })
}
