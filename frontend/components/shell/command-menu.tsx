"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { Icon, IconName, Kbd } from "@/components/icon"
import { getAllJobsAction } from "@/utils/actions"
import { JobStatus } from "@/utils/types"
import { Pill, Tile } from "./bits"
import { useShell } from "./shell-context"

type Item = {
  id: string
  group: "Actions" | "Go to" | "Jobs"
  label: string
  hint?: string
  keys?: string[]
  icon?: IconName
  job?: { company: string; status: string; id: string }
  run: () => void
}

export function CommandMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const shell = useShell()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const [debounced, setDebounced] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery("")
    setDebounced("")
    setActive(0)
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), 150)
    return () => window.clearTimeout(timer)
  }, [query])

  const actionsOnly = query.trim().startsWith(">")
  const search = actionsOnly ? "" : debounced.trim()
  const jobs = useQuery({
    queryKey: ["command-jobs", search],
    queryFn: () => getAllJobsAction({ search, limit: search ? 8 : 3 }),
    enabled: open && !actionsOnly,
  })

  const items = useMemo(() => {
    const go = (href: string) => () => {
      router.push(href)
      onClose()
    }
    const themeLabel = resolvedTheme === "light" ? "Light" : "Dark"
    const list: Item[] = [
      {
        id: "add",
        group: "Actions",
        label: "Add job",
        keys: ["C"],
        icon: "plus",
        run: () => {
          onClose()
          shell.openAdd()
        },
      },
      {
        id: "sync",
        group: "Actions",
        label: shell.gmail.connected ? "Sync Gmail now" : "Connect Gmail",
        keys: shell.gmail.connected ? ["⌘", "⇧", "S"] : undefined,
        icon: "refresh",
        run: () => {
          onClose()
          shell.sync()
        },
      },
      {
        id: "theme",
        group: "Actions",
        label: "Switch theme",
        hint: themeLabel,
        icon: resolvedTheme === "light" ? "sun" : "moon",
        run: () => {
          setTheme(resolvedTheme === "light" ? "dark" : "light")
          onClose()
        },
      },
      { id: "overview", group: "Go to", label: "Overview", keys: ["G", "O"], icon: "dash", run: go("/overview") },
      { id: "jobs", group: "Go to", label: "Jobs", keys: ["G", "J"], icon: "list", run: go("/jobs") },
      { id: "stats", group: "Go to", label: "Stats", keys: ["G", "S"], icon: "chart", run: go("/stats") },
      {
        id: "interview",
        group: "Go to",
        label: "Jobs · Interview",
        hint: String(shell.stats[JobStatus.Interview] ?? 0),
        icon: "slider",
        run: go("/jobs?jobStatus=interview"),
      },
    ]
    const needle = query.trim().replace(/^>\s*/, "").toLowerCase()
    let filtered = actionsOnly ? list.filter((item) => item.group === "Actions") : list
    if (needle) {
      filtered = filtered.filter((item) => item.label.toLowerCase().includes(needle))
    }
    if (!actionsOnly) {
      const rows = jobs.data?.jobs ?? []
      for (const job of rows) {
        const blob = `${job.position} ${job.company}`.toLowerCase()
        if (needle && !blob.includes(needle) && search) {
          // server already filtered; keep the row
        }
        filtered.push({
          id: job.id,
          group: "Jobs",
          label: job.position,
          hint: job.company,
          job: { id: job.id, company: job.company, status: job.status },
          run: go(`/jobs/${job.id}`),
        })
      }
    }
    return filtered
  }, [actionsOnly, jobs.data?.jobs, onClose, query, resolvedTheme, router, search, setTheme, shell])

  useEffect(() => {
    setActive(0)
  }, [query, jobs.data?.jobs])

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === "ArrowDown") {
        event.preventDefault()
        setActive((index) => Math.min(items.length - 1, index + 1))
      } else if (event.key === "ArrowUp") {
        event.preventDefault()
        setActive((index) => Math.max(0, index - 1))
      } else if (event.key === "Enter") {
        event.preventDefault()
        items[active]?.run()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [active, items, onClose, open])

  if (!open) return null
  const safeActive = Math.min(active, Math.max(0, items.length - 1))
  let lastGroup = ""

  return (
    <>
      <button className="scrim" type="button" aria-label="Close command menu" onClick={onClose} />
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command menu">
        <div className="pal-input">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search jobs or run a command…"
            aria-label="Search jobs or run a command"
            aria-activedescendant={items[safeActive] ? `cmd-${items[safeActive].id}` : undefined}
            aria-controls="cmd-list"
          />
          <Kbd>esc</Kbd>
        </div>
        <div className="menu cmd-list" id="cmd-list" role="listbox">
          {items.length === 0 ? <div className="hint" style={{ padding: "12px 10px" }}>No matches</div> : null}
          {items.map((item, index) => {
            const header = item.group !== lastGroup ? item.group === "Jobs" && !search ? "Recent jobs" : item.group : null
            lastGroup = item.group
            return (
              <div key={item.id}>
                {header ? <div className="pal-h">{header}</div> : null}
                <button
                  id={`cmd-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={index === safeActive}
                  className={`mi${index === safeActive ? " on" : ""}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={item.run}
                >
                  {item.job ? (
                    <Tile company={item.job.company} gold={item.job.status === "interview"} size="sm" />
                  ) : item.icon ? (
                    <Icon name={item.icon} />
                  ) : null}
                  <span className="grow" style={item.job ? { color: "var(--text)", fontWeight: 500 } : undefined}>
                    {item.label}
                  </span>
                  {item.hint ? <span className="hint">{item.hint}</span> : null}
                  {item.job ? <Pill status={item.job.status} /> : null}
                  {item.keys ? (
                    <span style={{ display: "flex", gap: 4 }}>
                      {item.keys.map((key) => (
                        <Kbd key={key}>{key}</Kbd>
                      ))}
                    </span>
                  ) : null}
                </button>
              </div>
            )
          })}
        </div>
        <div className="pal-foot">
          <span className="hint-row">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> navigate
          </span>
          <span className="hint-row">
            <Kbd>↵</Kbd> select
          </span>
          <span className="hint-row" style={{ marginLeft: "auto" }}>
            Type <Kbd>&gt;</Kbd> for actions
          </span>
        </div>
      </div>
    </>
  )
}
