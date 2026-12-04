"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Icon, Kbd } from "@/components/icon"
import { jobsListPageQuery } from "@/utils/jobsPageQuery"
import { PIPELINE, modeLabel, shortDate } from "@/utils/format"
import { JobMode, JobSource, JobType, gmailThreadUrl } from "@/utils/types"
import { Pill, SourceLabel, Tile } from "@/components/shell/bits"
import { useShell } from "@/components/shell/shell-context"

const PAGE_SIZE = 10

function hrefFor(next: {
  search: string
  jobStatus: string
  jobSource: string
  jobMode: string
  page?: number
}): string {
  const params = new URLSearchParams()
  if (next.search) params.set("search", next.search)
  if (next.jobStatus && next.jobStatus !== "all") params.set("jobStatus", next.jobStatus)
  if (next.jobSource && next.jobSource !== "all") params.set("jobSource", next.jobSource)
  if (next.jobMode && next.jobMode !== "all") params.set("jobMode", next.jobMode)
  if ((next.page ?? 1) > 1) params.set("page", String(next.page))
  const query = params.toString()
  return query ? `/jobs?${query}` : "/jobs"
}

export function JobsScreen({
  jobs,
  count,
  page,
  totalPages,
  search,
  jobStatus,
  jobSource,
  jobMode,
}: {
  jobs: JobType[]
  count: number
  page: number
  totalPages: number
  search: string
  jobStatus: string
  jobSource: string
  jobMode: string
}) {
  const router = useRouter()
  const { total, stats, gmail, openAdd, sync, syncing, registerList } = useShell()
  const [text, setText] = useState(search)
  const [index, setIndex] = useState(0)
  const [menu, setMenu] = useState<"source" | "mode" | "phone" | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const state = useRef({ jobs, index })
  state.current = { jobs, index }
  const filteredEmpty = count === 0
  const firstRun =
    total === 0 && !search && jobStatus === "all" && jobSource === "all" && jobMode === "all"
  const activeFilters = Boolean(search) || jobStatus !== "all" || jobSource !== "all" || jobMode !== "all"

  useEffect(() => setText(search), [search])
  useEffect(() => setIndex(0), [search, jobStatus, jobSource, jobMode, page])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (text === search) return
      router.push(hrefFor({ search: text, jobStatus, jobSource, jobMode, page: 1 }))
    }, 250)
    return () => window.clearTimeout(timer)
  }, [text, search, jobStatus, jobSource, jobMode, router])

  useEffect(() => {
    function focus() {
      const field = document.querySelector<HTMLInputElement>(".phone-search input, .srch input")
      const visible = field && field.getClientRects().length > 0 ? field : inputRef.current
      visible?.focus()
    }
    window.addEventListener("jobmap-focus-search", focus)
    return () => window.removeEventListener("jobmap-focus-search", focus)
  }, [])

  useEffect(() => {
    registerList((action) => {
      const rows = state.current.jobs
      if (rows.length === 0) return
      if (action === "next") setIndex((value) => Math.min(rows.length - 1, value + 1))
      if (action === "prev") setIndex((value) => Math.max(0, value - 1))
      if (action === "open") {
        const job = rows[state.current.index]
        if (job) router.push(`/jobs/${job.id}`)
      }
    })
    return () => registerList(null)
  }, [registerList, router])

  if (firstRun) {
    return (
      <div className="empty">
        <EmptyMap />
        <h2>No applications yet</h2>
        <p className="lead" style={{ marginTop: 8, maxWidth: 460 }}>
          {gmail.connected
            ? "Sync Gmail to import confirmations, assessments, interviews, rejections and offers, or add a role yourself."
            : "Add a role yourself, or connect Gmail and JobMap will import confirmations, assessments, interviews, rejections and offers."}
        </p>
        <div className="actions">
          {gmail.connected ? (
            <button className="btn gold" type="button" onClick={sync} disabled={syncing} style={{ height: 36, padding: "0 16px" }}>
              {syncing ? <span className="spin" /> : <Icon name="refresh" size={15} />}
              {syncing ? "Syncing" : "Sync Gmail"}
            </button>
          ) : (
            <a className="btn gold" href="/api/gmail/connect" style={{ height: 36, padding: "0 16px" }}>
              <Icon name="mail" size={15} />
              Connect Gmail
            </a>
          )}
          <button className="btn" type="button" onClick={openAdd} style={{ height: 36, padding: "0 14px" }}>
            <Icon name="plus" size={15} />
            Add a job
            <Kbd>C</Kbd>
          </button>
        </div>
        <p className="hint hint-row" style={{ marginTop: 18, justifyContent: "center" }}>
          Tip: press <Kbd>⌘</Kbd>
          <Kbd>K</Kbd> anywhere to search or jump
        </p>
      </div>
    )
  }

  const start = count === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const end = Math.min(page * PAGE_SIZE, count)
  const reader = {
    get(name: string) {
      if (name === "search") return search
      if (name === "jobStatus") return jobStatus === "all" ? "" : jobStatus
      if (name === "jobSource") return jobSource === "all" ? "" : jobSource
      if (name === "jobMode") return jobMode === "all" ? "" : jobMode
      return null
    },
  }

  return (
    <div className="jobs-view">
      <h1 className="sr">Jobs</h1>
      <div className="desk-jobs desk-only">
        <div className="tabs" role="tablist" aria-label="Status">
          <Link className={`tab${jobStatus === "all" ? " on" : ""}`} href={hrefFor({ search, jobStatus: "all", jobSource, jobMode })}>
            All <span className="c num">{total}</span>
          </Link>
          {PIPELINE.map((status) => (
            <Link
              key={status}
              className={`tab${jobStatus === status ? " on" : ""}`}
              href={hrefFor({ search, jobStatus: status, jobSource, jobMode })}
            >
              <span className="dot" style={{ background: `var(--s-${status}-dot)`, margin: 0 }} />
              <span style={{ textTransform: "capitalize" }}>{status}</span>
              <span className="c num">{stats[status] ?? 0}</span>
            </Link>
          ))}
        </div>
        <div className="filters">
          <label className="srch">
            <Icon name="search" size={14} />
            <input
              ref={inputRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Search position or company"
              aria-label="Search position or company"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  router.push(hrefFor({ search: text, jobStatus, jobSource, jobMode, page: 1 }))
                }
              }}
            />
            <Kbd>/</Kbd>
          </label>
          <FilterChip
            label="Source"
            value={jobSource}
            open={menu === "source"}
            onToggle={() => setMenu(menu === "source" ? null : "source")}
            options={["all", ...Object.values(JobSource)]}
            onPick={(value) => {
              setMenu(null)
              router.push(hrefFor({ search, jobStatus, jobSource: value, jobMode, page: 1 }))
            }}
          />
          <FilterChip
            label="Mode"
            value={jobMode}
            open={menu === "mode"}
            onToggle={() => setMenu(menu === "mode" ? null : "mode")}
            options={["all", ...Object.values(JobMode)]}
            display={(value) => (value === "all" ? "All" : modeLabel(value))}
            onPick={(value) => {
              setMenu(null)
              router.push(hrefFor({ search, jobStatus, jobSource, jobMode: value, page: 1 }))
            }}
          />
          <span className="hint grow-hint">Sorted by applied date · newest first</span>
        </div>
        {filteredEmpty ? (
          <NoMatch
            onClear={() => router.push("/jobs")}
            filtered={activeFilters}
          />
        ) : (
          <div className="tbl-scroll">
            <div className="tbl">
              <div className="tr h">
                <div>Role</div>
                <div>Status</div>
                <div>Location</div>
                <div>Mode</div>
                <div>Source</div>
                <div>Applied</div>
                <div />
              </div>
              {jobs.map((job, row) => (
                <div
                  className={`tr${row === index ? " sel" : ""}`}
                  key={job.id}
                  onClick={(event) => {
                    const target = event.target as HTMLElement
                    if (target.closest("a, button")) return
                    router.push(`/jobs/${job.id}`)
                  }}
                  onMouseEnter={() => setIndex(row)}
                >
                  <div className="role">
                    <Tile company={job.company} gold={job.status === "interview"} />
                    <div style={{ minWidth: 0 }}>
                      <b>{job.position}</b>
                      <span>{job.company}</span>
                    </div>
                  </div>
                  <div>
                    <Pill status={job.status} />
                  </div>
                  <div className="cell">{job.location}</div>
                  <div className="cell mut">{modeLabel(job.mode)}</div>
                  <div>
                    <SourceLabel source={job.source} />
                  </div>
                  <div className="cell mut num">{shortDate(job.appliedAt || job.createdAt)}</div>
                  <div className="acts">
                    <RowLink kind="email" job={job} />
                    <RowLink kind="posting" job={job} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="phone-jobs phone-only">
        <div className="phone-search">
          <label className="in">
            <Icon name="search" size={17} />
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Search position or company"
              aria-label="Search position or company"
            />
          </label>
          <button
            className={`btn ico${jobSource !== "all" || jobMode !== "all" ? " gold" : ""}`}
            type="button"
            aria-label="Filters"
            aria-expanded={menu === "phone"}
            onClick={() => setMenu(menu === "phone" ? null : "phone")}
          >
            <Icon name="slider" size={18} />
          </button>
        </div>
        <div className="chips" role="tablist" aria-label="Status">
          <button
            className={`chp${jobStatus === "all" ? " on" : ""}`}
            type="button"
            onClick={() => router.push(hrefFor({ search: text, jobStatus: "all", jobSource, jobMode }))}
          >
            All <span className="c num">{total}</span>
          </button>
          {PIPELINE.map((status) => (
            <button
              key={status}
              className={`chp${jobStatus === status ? " on" : ""}`}
              type="button"
              onClick={() => router.push(hrefFor({ search: text, jobStatus: status, jobSource, jobMode }))}
            >
              <span className="dot" style={{ background: `var(--s-${status}-dot)`, margin: 0 }} />
              <span style={{ textTransform: "capitalize" }}>{status}</span>
              <span className="c num">{stats[status] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="jmeta">
          <span>
            {count} {count === 1 ? "job" : "jobs"}
          </span>
          <span>Newest first</span>
        </div>
        {filteredEmpty ? (
          <NoMatch filtered={activeFilters} onClear={() => router.push("/jobs")} />
        ) : (
          <div style={{ borderTop: "1px solid var(--line)" }}>
            {jobs.map((job, row) => (
              <Link key={job.id} href={`/jobs/${job.id}`} className={`jrow${row === index ? " sel" : ""}`}>
                <Tile company={job.company} gold={job.status === "interview"} />
                <div className="tx">
                  <b>{job.position}</b>
                  <span>
                    {job.company} · {job.location}
                  </span>
                </div>
                <div className="rt">
                  <Pill status={job.status} />
                  <span className="hint num" style={{ fontSize: 12 }}>
                    {shortDate(job.appliedAt || job.createdAt)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
        {menu === "phone" ? (
          <>
            <button className="scrim" type="button" aria-label="Close filters" onClick={() => setMenu(null)} />
            <div className="filter-sheet menu" role="dialog" aria-modal="true" aria-label="Filters">
              <div className="sheet-handle" aria-hidden="true" />
              <div className="pal-h">Source</div>
              {["all", ...Object.values(JobSource)].map((value) => (
                <button
                  key={value}
                  className={`mi${jobSource === value ? " on" : ""}`}
                  type="button"
                  onClick={() => {
                    setMenu(null)
                    router.push(hrefFor({ search: text, jobStatus, jobSource: value, jobMode, page: 1 }))
                  }}
                >
                  <span className="grow" style={{ textTransform: "capitalize" }}>
                    {value === "all" ? "All sources" : value}
                  </span>
                </button>
              ))}
              <div className="pal-h">Mode</div>
              {["all", ...Object.values(JobMode)].map((value) => (
                <button
                  key={value}
                  className={`mi${jobMode === value ? " on" : ""}`}
                  type="button"
                  onClick={() => {
                    setMenu(null)
                    router.push(hrefFor({ search: text, jobStatus, jobSource, jobMode: value, page: 1 }))
                  }}
                >
                  <span className="grow">{value === "all" ? "All modes" : modeLabel(value)}</span>
                </button>
              ))}
              <button className="btn sheet-done" type="button" onClick={() => setMenu(null)}>
                Done
              </button>
            </div>
          </>
        ) : null}
      </div>

      {count > 0 ? (
        <div className="pager">
          <span>
            Showing{" "}
            <b className="num" style={{ color: "var(--text-2)", fontWeight: 500 }}>
              {start}–{end}
            </b>{" "}
            of <span className="num">{count}</span>
          </span>
          <div className="pg-btns">
            <span className="desk-only hint-row" style={{ marginRight: 8 }}>
              <Kbd>J</Kbd>
              <Kbd>K</Kbd> move <Kbd>↵</Kbd> open
            </span>
            <Link
              className="btn sm ghost"
              href={page > 1 ? `/jobs?${jobsListPageQuery(reader, page - 1)}` : "#"}
              aria-disabled={page <= 1}
              style={page <= 1 ? { pointerEvents: "none", opacity: 0.45 } : undefined}
            >
              <Icon name="left" size={14} />
              Prev
            </Link>
            <span className="num">
              Page {Math.max(page, 1)} of {Math.max(totalPages, 1)}
            </span>
            <Link
              className="btn sm"
              href={page < totalPages ? `/jobs?${jobsListPageQuery(reader, page + 1)}` : "#"}
              aria-disabled={page >= totalPages}
              style={page >= totalPages ? { pointerEvents: "none", opacity: 0.45 } : undefined}
            >
              Next
              <Icon name="right" size={14} />
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function FilterChip({
  label,
  value,
  open,
  options,
  display,
  onToggle,
  onPick,
}: {
  label: string
  value: string
  open: boolean
  options: string[]
  display?: (value: string) => string
  onToggle: () => void
  onPick: (value: string) => void
}) {
  const set = value !== "all"
  const show = display ?? ((item: string) => (item === "all" ? "All" : item))
  return (
    <div className="chip-wrap">
      <button className={`chip${set ? " set" : ""}`} type="button" aria-expanded={open} onClick={onToggle}>
        {set ? null : <Icon name="plus" size={13} />}
        {label}
        {set ? <span className="v">{show(value)}</span> : null}
      </button>
      {open ? (
        <div className="menu chip-menu" role="menu">
          {options.map((option) => (
            <button key={option} className={`mi${option === value ? " on" : ""}`} type="button" onClick={() => onPick(option)}>
              <span className="grow" style={{ textTransform: option === "all" ? "none" : "capitalize" }}>
                {show(option)}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function RowLink({ kind, job }: { kind: "email" | "posting"; job: JobType }) {
  if (kind === "email" && job.gmailThreadId) {
    return (
      <a
        className="btn ghost ico"
        href={gmailThreadUrl(job.gmailThreadId)}
        target="_blank"
        rel="noreferrer"
        title="Open email"
        aria-label="Open email"
        onClick={(event) => event.stopPropagation()}
      >
        <Icon name="mail" size={15} />
      </a>
    )
  }
  if (kind === "posting" && job.jobUrl) {
    return (
      <a
        className="btn ghost ico"
        href={job.jobUrl}
        target="_blank"
        rel="noreferrer"
        title="Open posting"
        aria-label="Open posting"
        onClick={(event) => event.stopPropagation()}
      >
        <Icon name="ext" size={15} />
      </a>
    )
  }
  return (
    <button className="btn ghost ico" type="button" disabled aria-label={kind === "email" ? "Open email" : "Open posting"} title={kind === "email" ? "No email thread" : "No posting URL"}>
      <Icon name={kind === "email" ? "mail" : "ext"} size={15} />
    </button>
  )
}

function NoMatch({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div className="nomatch">
      <h2 style={{ fontSize: 18, fontWeight: 600 }}>{filtered ? "No jobs match" : "No jobs found"}</h2>
      <p className="hint" style={{ marginTop: 6 }}>
        {filtered ? "Try another status, source, or search." : "Add a job or sync Gmail to fill the list."}
      </p>
      {filtered ? (
        <button className="btn" type="button" style={{ marginTop: 14 }} onClick={onClear}>
          Clear filters
        </button>
      ) : null}
    </div>
  )
}

function EmptyMap() {
  const dots = Array.from({ length: 21 * 8 }, (_, index) => {
    const x = (index % 21) * 25 + 10
    const y = Math.floor(index / 21) * 25 + 8
    return <circle key={index} cx={x} cy={y} r="1.3" fill="var(--text-4)" />
  })
  return (
    <svg width="520" height="220" viewBox="0 0 520 220" aria-hidden="true" style={{ display: "block", margin: "0 auto -36px" }}>
      {dots}
      <path d="M120 140 C 170 60, 230 60, 260 110 S 350 160, 410 80" fill="none" stroke="var(--gold)" strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="3 5" />
      {[
        [120, 140],
        [260, 110],
        [410, 80],
      ].map((point, index) => (
        <g key={point.join("-")}>
          <circle cx={point[0]} cy={point[1]} r="9" fill="var(--gold)" fillOpacity="0.12" />
          <circle cx={point[0]} cy={point[1]} r="3.5" fill={index === 1 ? "var(--gold)" : "var(--text-3)"} />
        </g>
      ))}
    </svg>
  )
}
