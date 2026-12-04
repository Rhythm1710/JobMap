"use client"

import { createContext, useContext } from "react"
import { GmailStatus, JobStatus } from "@/utils/types"

export type ShellUser = {
  name: string | null
  email: string | null
}

export type ListAction = "prev" | "next" | "open"

export type ShellContextValue = {
  user: ShellUser
  gmail: GmailStatus
  stats: Record<JobStatus, number>
  total: number
  syncing: boolean
  sync: () => void
  openAdd: () => void
  openCommand: () => void
  openShortcuts: () => void
  openGmail: () => void
  detailTitle: string | null
  setDetailTitle: (title: string | null) => void
  registerList: (handler: ((action: ListAction) => void) | null) => void
}

export const ShellContext = createContext<ShellContextValue | null>(null)

export function useShell(): ShellContextValue {
  const value = useContext(ShellContext)
  if (!value) {
    throw new Error("Shell context is missing")
  }
  return value
}
