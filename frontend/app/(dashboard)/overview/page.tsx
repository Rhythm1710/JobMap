import Link from "next/link"
import { Icon } from "@/components/icon"
import { GmailImportCard } from "@/components/shell/gmail-card"
import { Pill, PipelineBar, PipelineLegend, Sparkline, Tile, WeekBars } from "@/components/shell/bits"
import { auth } from "@/auth"
import {
  getAllJobsAction,
  getLibraryMetaAction,
  getMobileHomeAction,
  getStatsAction,
} from "@/utils/actions"
import { dayPart, longDay, plural, pct, shortDate, userFirstName, PIPELINE } from "@/utils/format"
import { JobStatus } from "@/utils/types"

export const dynamic = "force-dynamic"

export default async function OverviewPage() {
  const session = await auth()
  const [stats, home, latest, meta] = await Promise.all([
    getStatsAction(),
    getMobileHomeAction(),
    getAllJobsAction({ limit: 3 }),
    getLibraryMetaAction(),
  ])
  const total = PIPELINE.reduce((sum, status) => sum + (stats[status] ?? 0), 0)
  const inPlay = (stats[JobStatus.Applied] ?? 0) + (stats[JobStatus.Assessment] ?? 0) + (stats[JobStatus.Interview] ?? 0)
  const interviews = stats[JobStatus.Interview] ?? 0
  const offers = stats[JobStatus.Offer] ?? 0
  const thisWeek = home.weeks.find((week) => week.current)?.count ?? 0
  const now = new Date()
  const name = userFirstName(session?.user?.name, session?.user?.email)
  const openCount = home.upcoming.length

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="pg">
            Good {dayPart(now)}, {name}
          </h1>
          <p className="lead desk-only">
            {longDay(now)} · {plural(interviews, "interview")} in play{offers > 0 ? `, ${plural(offers, "offer")} to review` : ""}
          </p>
          <p className="hint phone-only" style={{ marginTop: 3, fontSize: 13 }}>
            {plural(interviews, "interview")} in play{offers > 0 ? ` · ${plural(offers, "offer")} to review` : ""}
          </p>
        </div>
      </div>
      <div className="kpis">
        <div className="card kpi">
          <Sparkline points={home.weeks.map((week) => week.count)} />
          <div className="l">Applications</div>
          <div className="v num">{total}</div>
          <div className="s">
            <b>+{thisWeek}</b> this week
          </div>
        </div>
        <div className="card kpi">
          <div className="track" aria-hidden="true">
            <i style={{ width: total ? `${Math.min(100, (inPlay / total) * 100)}%` : "0%" }} />
          </div>
          <div className="l">In play</div>
          <div className="v num">{inPlay}</div>
          <div className="s">
            <span className="desk-only">Applied, assessment, interview</span>
            <span className="phone-only">Applied to interview</span>
          </div>
        </div>
        <div className="card kpi">
          <div className="track" aria-hidden="true">
            <i style={{ width: total ? `${Math.min(100, (interviews / total) * 100)}%` : "0%" }} />
          </div>
          <div className="l">Interviews</div>
          <div className="v num">{interviews}</div>
          <div className="s">{pct(interviews, total)} of applications</div>
        </div>
        <div className="card kpi">
          <div className="track" aria-hidden="true">
            <i style={{ width: total ? `${Math.min(100, (offers / total) * 100)}%` : "0%" }} />
          </div>
          <div className="l">Offers</div>
          <div className="v num">{offers}</div>
          <div className="s">{pct(offers, total)} of applications</div>
        </div>
      </div>
      <div className="card pipe">
        <div className="pipe-h">
          <h2 style={{ fontSize: 13, fontWeight: 550 }}>Pipeline</h2>
          <span className="hint">{plural(total, "application")}</span>
        </div>
        <div style={{ marginTop: 14 }}>
          <PipelineBar counts={stats} total={total} fadeWithdrawn />
          <PipelineLegend counts={stats} />
        </div>
      </div>
      <div className="overview-grid">
        <div className="stack desk-only">
          <div className="card">
            <div className="card-h">
              <h2>Applications by week</h2>
              <span className="sub">Last 6 weeks</span>
            </div>
            <div className="week-box">
              <WeekBars weeks={home.weeks} height={130} />
            </div>
          </div>
          <div className="card">
            <div className="card-h" style={{ paddingBottom: 10 }}>
              <h2>Latest applications</h2>
              <Link href="/jobs" className="linkish">
                View all
              </Link>
            </div>
            {latest.jobs.length === 0 ? (
              <p className="hint" style={{ padding: "12px 16px 16px" }}>
                No applications yet.
              </p>
            ) : (
              latest.jobs.map((job) => (
                <Link key={job.id} href={`/jobs/${job.id}`} className="row-i row-link">
                  <Tile company={job.company} gold={job.status === "interview"} size="sm" />
                  <div className="tx">
                    <b>{job.position}</b>
                    <span>
                      {job.company} · {job.location}
                    </span>
                  </div>
                  <Pill status={job.status} />
                  <span className="hint num" style={{ width: 52, textAlign: "right" }}>
                    {shortDate(job.appliedAt || job.createdAt)}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <div className="card-h">
              <h2>Coming up</h2>
              <span className="sub">{openCount} open</span>
            </div>
            {home.upcoming.length === 0 ? (
              <p className="hint" style={{ padding: "12px 16px 16px" }}>
                Nothing in assessment, interview, or offer.
              </p>
            ) : (
              home.upcoming.map((item) => (
                <Link key={item.id} href={`/jobs/${item.id}`} className="row-i row-link">
                  <div className={`tile${item.gold ? " gold" : ""}`}>{item.initials}</div>
                  <div className="tx">
                    <b>{item.title}</b>
                    <span>{item.body}</span>
                  </div>
                  <span className="desk-only">
                    <Pill status={item.status} />
                  </span>
                  <span className="phone-only" style={{ color: "var(--text-4)" }}>
                    <Icon name="right" />
                  </span>
                </Link>
              ))
            )}
          </div>
          <div className="desk-only">
            <GmailImportCard jobsFromGmail={meta.sources.gmail} variant="overview" />
          </div>
        </div>
      </div>
    </div>
  )
}
