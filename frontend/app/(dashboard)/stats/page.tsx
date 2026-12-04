import Link from "next/link"
import { Icon } from "@/components/icon"
import { GmailImportCard } from "@/components/shell/gmail-card"
import { WeekBars } from "@/components/shell/bits"
import {
  getChartsDataAction,
  getLibraryMetaAction,
  getMobileHomeAction,
  getStatsAction,
} from "@/utils/actions"
import { PIPELINE, last12Months, pct, plural, sinceLabel } from "@/utils/format"
import { JobStatus } from "@/utils/types"

export const dynamic = "force-dynamic"

export default async function StatsPage() {
  const [stats, charts, home, meta] = await Promise.all([
    getStatsAction(),
    getChartsDataAction(),
    getMobileHomeAction(),
    getLibraryMetaAction(),
  ])
  const total = PIPELINE.reduce((sum, status) => sum + (stats[status] ?? 0), 0)
  const since = sinceLabel(meta.earliest)
  const months = last12Months(charts)
  const monthMax = Math.max(...months.map((month) => month.count), 0)
  const peak = Math.max(3, Math.ceil(monthMax / 3) * 3)
  const heard = (stats[JobStatus.Assessment] ?? 0) + (stats[JobStatus.Interview] ?? 0) + (stats[JobStatus.Offer] ?? 0) + (stats[JobStatus.Rejected] ?? 0)
  const interviews = stats[JobStatus.Interview] ?? 0
  const offers = stats[JobStatus.Offer] ?? 0
  const sources = [
    ["gmail", "mail", meta.sources.gmail],
    ["manual", "pencil", meta.sources.manual],
    ["agent", "spark", meta.sources.agent],
  ] as const

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="pg">Stats</h1>
          <p className="lead">
            {total === 0 ? "No applications yet" : since ? `${plural(total, "application")} since ${since}` : plural(total, "application")}
          </p>
        </div>
      </div>
      <div className="card status-strip">
        {PIPELINE.map((status) => (
          <Link key={status} href={`/jobs?jobStatus=${status}`}>
            <div className="name">
              <span className="dot" style={{ background: `var(--s-${status}-dot)`, margin: 0 }} />
              {status}
            </div>
            <div className="n num">{stats[status] ?? 0}</div>
            <div className="hint num" style={{ marginTop: 6 }}>
              {pct(stats[status] ?? 0, total)}
            </div>
          </Link>
        ))}
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="card-h">
            <h2>Monthly applications</h2>
            <span className="sub desk-only">Last 12 months</span>
            <span className="sub phone-only">Last 6 months</span>
          </div>
          <div className="month-box">
            <div className="y-axis num" aria-hidden="true">
              <span>{peak}</span>
              <span>{Math.round((peak * 2) / 3)}</span>
              <span>{Math.round(peak / 3)}</span>
              <span>0</span>
            </div>
            <div className="bars">
              <div className="grid-lines">
                <i />
                <i />
                <i />
                <i style={{ borderTopStyle: "solid" }} />
              </div>
              {months.map((month) => (
                <div className={`b${month.current ? " cur" : ""}`} key={month.label}>
                  <em className="num">{month.count}</em>
                  <i style={{ height: `${(month.count / peak) * 220}px` }} />
                  <span>{month.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="stack">
          <div className="card" style={{ padding: "14px 16px" }}>
            <h2 style={{ marginBottom: 14 }}>Where jobs come from</h2>
            {sources.map(([name, icon, count]) => (
              <div className="src-row" key={name}>
                <div className="top">
                  <span className="src" style={{ color: "var(--text)" }}>
                    <Icon name={icon} size={14} />
                    {name}
                  </span>
                  <span className="num" style={{ color: "var(--text-2)" }}>
                    {count} <span style={{ color: "var(--text-3)" }}>· {total ? Math.round((count / total) * 100) : 0}%</span>
                  </span>
                </div>
                <div className="share">
                  <i className={name === "gmail" ? "gold" : ""} style={{ width: total ? `${(count / total) * 100}%` : "0%" }} />
                </div>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: "14px 16px", flex: 1 }}>
            <h2 style={{ marginBottom: 6 }}>Response</h2>
            <p className="hint" style={{ marginBottom: 8 }}>
              Worked out from current statuses
            </p>
            <Response label="Heard back" part={heard} total={total} lead />
            <Response label="Reached interview" part={interviews} total={total} />
            <Response label="Offers" part={offers} total={total} />
          </div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="card-h">
            <h2>Applications by week</h2>
            <span className="sub">Last 6 weeks</span>
          </div>
          <div className="week-box">
            <WeekBars weeks={home.weeks} height={150} />
          </div>
        </div>
        <GmailImportCard jobsFromGmail={meta.sources.gmail} variant="stats" />
      </div>
    </div>
  )
}

function Response({ label, part, total, lead = false }: { label: string; part: number; total: number; lead?: boolean }) {
  return (
    <div className="response-row">
      <span style={{ color: "var(--text-2)" }}>
        {label}
        <span className="hint num" style={{ marginLeft: 8 }}>
          {part} of {total}
        </span>
      </span>
      <b className={`num${lead ? " first" : ""}`}>{pct(part, total)}</b>
    </div>
  )
}
