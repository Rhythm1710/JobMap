import { companyInitials } from "@/utils/mobileHome"
import { Icon, IconName } from "@/components/icon"

export function Tile({
  company,
  gold = false,
  size,
}: {
  company: string
  gold?: boolean
  size?: "sm" | "lg"
}) {
  return <div className={`tile${gold ? " gold" : ""}${size ? ` ${size}` : ""}`}>{companyInitials(company)}</div>
}

export function Pill({ status }: { status: string }) {
  return (
    <span
      className="pill"
      style={{ color: `var(--s-${status})`, background: `var(--s-${status}-bg)` }}
    >
      <i style={{ background: `var(--s-${status}-dot)` }} />
      {status}
    </span>
  )
}

export function SourceLabel({ source }: { source: string }) {
  const name: IconName = source === "gmail" ? "mail" : source === "agent" ? "spark" : "pencil"
  return (
    <span className="src">
      <Icon name={name} size={14} />
      {source}
    </span>
  )
}

export function Sparkline({ points }: { points: number[] }) {
  const width = 84
  const height = 28
  const series = points.length > 0 ? points : [0]
  const max = Math.max(...series)
  const min = Math.min(...series)
  const span = max - min || 1
  const coords = series.map((point, index) => {
    const x = series.length === 1 ? width / 2 : (index * (width - 2)) / (series.length - 1) + 1
    const y = height - 2 - ((point - min) / span) * (height - 6)
    return [x, y] as const
  })
  const path = coords.map((point, index) => `${index ? "L" : "M"}${point[0].toFixed(1)} ${point[1].toFixed(1)}`).join(" ")
  const last = coords[coords.length - 1] ?? [width - 2, height / 2]
  return (
    <svg className="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={path} fill="none" stroke="var(--text-3)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill="var(--gold)" />
    </svg>
  )
}

export function WeekBars({
  weeks,
  height = 130,
}: {
  weeks: Array<{ label: string; count: number; current: boolean }>
  height?: number
}) {
  const max = Math.max(1, ...weeks.map((week) => week.count))
  return (
    <div className="bars" style={{ height }}>
      {weeks.map((week) => (
        <div className={`b${week.current ? " cur" : ""}`} key={week.label}>
          <em className="num">{week.count}</em>
          <i style={{ height: `${(week.count / max) * (height - 52)}px` }} />
          <span>{week.label}</span>
        </div>
      ))}
    </div>
  )
}

export function PipelineBar({
  counts,
  total,
  fadeWithdrawn = false,
}: {
  counts: Record<string, number>
  total: number
  fadeWithdrawn?: boolean
}) {
  const order = ["applied", "assessment", "interview", "offer", "rejected", "ghosted", "withdrawn"]
  if (total <= 0) {
    return (
      <div className="seg" aria-hidden="true">
        <i style={{ flex: 1, background: "var(--surface-3)" }} />
      </div>
    )
  }
  return (
    <div className="seg" aria-hidden="true">
      {order.map((status) =>
        counts[status] ? (
          <i
            key={status}
            style={{
              flex: counts[status],
              background: `var(--s-${status}-dot)`,
              opacity: fadeWithdrawn && status === "withdrawn" ? 0.6 : 1,
            }}
          />
        ) : null
      )}
    </div>
  )
}

export function PipelineLegend({ counts }: { counts: Record<string, number> }) {
  const order = ["applied", "assessment", "interview", "offer", "rejected", "ghosted", "withdrawn"]
  return (
    <div className="legend">
      {order.map((status) => (
        <div key={status}>
          <span>
            <i style={{ background: `var(--s-${status}-dot)` }} />
            {status}
          </span>
          <b className="num">{counts[status] ?? 0}</b>
        </div>
      ))}
    </div>
  )
}
