"use client"

import { ReactNode, Suspense, useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import { Icon, Kbd } from "@/components/icon"
import { useToast } from "@/components/ui/use-toast"
import { signOutToHome } from "@/utils/authActions"
import { PIPELINE, syncedLabel, userFirstName, userInitials } from "@/utils/format"
import { resolveListOrGo } from "@/utils/shortcuts"
import { disconnectGmailAction, syncGmailAction } from "@/utils/gmail"
import { GmailStatus, JobStatus } from "@/utils/types"
import { AddJobForm } from "./add-job-form"
import { CommandMenu } from "./command-menu"
import { ListAction, ShellContext, ShellUser } from "./shell-context"

const NOTICES: Record<string, string> = {
  connected: "Gmail connected. Run Sync now to import applications.",
  denied: "Gmail access was not granted.",
  cookie: "Gmail connect could not be verified because this browser did not start it. Use Connect Gmail again in this browser.",
  mismatch: "Gmail connect did not match this browser session. Use Connect Gmail again in this browser.",
  error: "Gmail connect failed. Check the ingestion service and the OAuth redirect URI.",
}

function screenOf(pathname: string): "add" | "detail" | "jobs" | "stats" | "overview" {
  if (pathname === "/add-job") return "add"
  if (pathname.startsWith("/jobs/") && pathname !== "/jobs") return "detail"
  if (pathname === "/jobs") return "jobs"
  if (pathname === "/stats") return "stats"
  return "overview"
}

export default function AppShell({
  user,
  gmail,
  stats,
  children,
}: {
  user: ShellUser
  gmail: GmailStatus
  stats: Record<JobStatus, number>
  children: ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { toast } = useToast()
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [gmailOpen, setGmailOpen] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [detailTitle, setDetailTitle] = useState<string | null>(null)
  const [menuPos, setMenuPos] = useState({ top: 58, right: 12 })
  const listRef = useRef<((action: ListAction) => void) | null>(null)
  const syncingRef = useRef(false)
  const avatarRef = useRef<HTMLButtonElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const screen = screenOf(pathname)
  const total = PIPELINE.reduce((sum, status) => sum + (stats[status] ?? 0), 0)
  const initials = userInitials(user.name, user.email)
  useEffect(() => setMounted(true), [])

  const sync = useCallback(() => {
    if (!gmail.connected) {
      window.location.assign("/api/gmail/connect")
      return
    }
    if (syncingRef.current) return
    syncingRef.current = true
    setSyncing(true)
    void (async () => {
      const result = await syncGmailAction()
      syncingRef.current = false
      setSyncing(false)
      if (!result.ok) {
        toast({ description: result.error || "Gmail sync failed" })
      } else {
        toast({
          description: `Synced. ${result.created ?? 0} new, ${result.updated ?? 0} updated.`,
        })
      }
      router.refresh()
    })()
  }, [gmail.connected, router, toast])

  const openAdd = useCallback(() => {
    if (window.matchMedia("(max-width: 767px)").matches) {
      router.push("/add-job")
      return
    }
    setAddOpen(true)
  }, [router])

  const registerList = useCallback((handler: ((action: ListAction) => void) | null) => {
    listRef.current = handler
  }, [])

  useEffect(() => {
    setProfileOpen(false)
    setAddOpen(false)
    setCommandOpen(false)
  }, [pathname])

  useEffect(() => {
    let chord = false
    let timer = 0
    function typingTarget(target: EventTarget | null): boolean {
      const element = target as HTMLElement | null
      if (!element) return false
      const tag = element.tagName
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || element.isContentEditable
    }
    function onKey(event: KeyboardEvent) {
      const meta = event.metaKey || event.ctrlKey
      if (meta && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setCommandOpen((open) => !open)
        setProfileOpen(false)
        return
      }
      if (event.key === "Escape") {
        setCommandOpen(false)
        setProfileOpen(false)
        setShortcutsOpen(false)
        setGmailOpen(false)
        setAddOpen(false)
        return
      }
      if (commandOpen || addOpen || shortcutsOpen || gmailOpen || typingTarget(event.target)) return
      if (meta && event.shiftKey && event.key.toLowerCase() === "s") {
        event.preventDefault()
        sync()
        return
      }
      if (event.key === "?" && !meta) {
        event.preventDefault()
        setShortcutsOpen(true)
        return
      }
      if ((event.key === "c" || event.key === "C") && !meta && !event.altKey) {
        event.preventDefault()
        openAdd()
        return
      }
      if (event.key === "/" && pathname === "/jobs") {
        event.preventDefault()
        window.dispatchEvent(new Event("jobmap-focus-search"))
        return
      }
      const listOrGo = resolveListOrGo({ key: event.key, meta, pathname, chord })
      if (listOrGo.type === "arm") {
        chord = true
        window.clearTimeout(timer)
        timer = window.setTimeout(() => {
          chord = false
        }, 800)
        return
      }
      if (listOrGo.type === "go") {
        chord = false
        router.push(listOrGo.href)
        return
      }
      if (listOrGo.type === "drop") {
        chord = false
        return
      }
      if (listOrGo.type === "move") {
        event.preventDefault()
        listRef.current?.(listOrGo.direction)
        return
      }
      if (listOrGo.type === "open" && event.target === document.body) {
        listRef.current?.("open")
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [addOpen, commandOpen, gmailOpen, openAdd, pathname, router, shortcutsOpen, sync])

  useEffect(() => {
    if (!profileOpen) return
    function onDown(event: MouseEvent) {
      const target = event.target as Node
      if (profileRef.current?.contains(target) || avatarRef.current?.contains(target)) return
      setProfileOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [profileOpen])

  function toggleProfile(button: HTMLButtonElement | null) {
    const rect = button?.getBoundingClientRect()
    if (rect) {
      setMenuPos({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) })
    }
    setProfileOpen((open) => !open)
  }

  const phoneTitle =
    screen === "detail" ? detailTitle || "Job" : screen === "jobs" ? "Jobs" : screen === "stats" ? "Stats" : screen === "add" ? "Add job" : "Overview"
  const jobsOn = screen === "jobs" || screen === "detail" || screen === "add"

  return (
    <ShellContext.Provider
      value={{
        user,
        gmail,
        stats,
        total,
        syncing,
        sync,
        openAdd,
        openCommand: () => setCommandOpen(true),
        openShortcuts: () => setShortcutsOpen(true),
        openGmail: () => setGmailOpen(true),
        detailTitle,
        setDetailTitle,
        registerList,
      }}
    >
      <div className="app" data-screen={screen}>
        <aside className="side">
          <Link href="/overview" className="brand" aria-label="JobMap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="brand-word" src="/brand/logo.svg" alt="JobMap" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="brand-mark" src="/brand/mark.svg" alt="" />
          </Link>
          <nav className="nav" aria-label="Primary">
            <Link
              href="/overview"
              className={screen === "overview" ? "on" : ""}
              aria-current={screen === "overview" ? "page" : undefined}
              title="Overview"
              aria-label="Overview"
            >
              <Icon name="dash" />
              <span className="grow">Overview</span>
            </Link>
            <Link
              href="/jobs"
              className={jobsOn ? "on" : ""}
              aria-current={jobsOn ? "page" : undefined}
              title="Jobs"
              aria-label="Jobs"
            >
              <Icon name="list" />
              <span className="grow">Jobs</span>
              <span className="cnt num">{total}</span>
            </Link>
            <Link
              href="/stats"
              className={screen === "stats" ? "on" : ""}
              aria-current={screen === "stats" ? "page" : undefined}
              title="Stats"
              aria-label="Stats"
            >
              <Icon name="chart" />
              <span className="grow">Stats</span>
            </Link>
            <div className="nav-label">Pipeline</div>
            <Suspense fallback={<PipelineList stats={stats} statusFilter={null} />}>
              <PipelineLinks stats={stats} />
            </Suspense>
          </nav>
          <div className="side-foot">
            <button
              className="gcard"
              type="button"
              title={gmail.connected ? "Gmail connected" : "Gmail not connected"}
              aria-label={gmail.connected ? "Gmail connected" : "Gmail not connected"}
              onClick={() => (gmail.connected ? sync() : window.location.assign("/api/gmail/connect"))}
            >
              <div className="r1">
                <span className={`live${gmail.connected ? "" : " off"}${gmail.lastSyncStatus === "error" ? " bad" : ""}`} />
                <span className="copy">{gmail.connected ? "Gmail connected" : "Gmail not connected"}</span>
              </div>
              <div className="r2 copy">{gmail.connected ? gmail.email || "Connected" : "Import mail from your inbox"}</div>
              <div className="r3">
                <span className="copy">{gmail.connected ? syncedLabel(gmail.lastSyncedAt) : "Never synced"}</span>
                {gmail.connected ? (
                  <span className="copy" style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--text-2)", fontWeight: 500 }}>
                    {syncing ? <span className="spin" /> : <Icon name="refresh" size={13} />}
                    {syncing ? "Syncing" : "Sync"}
                  </span>
                ) : (
                  <span className="copy" style={{ color: "var(--gold-hi)", fontWeight: 500 }}>
                    Connect
                  </span>
                )}
              </div>
            </button>
          </div>
        </aside>
        <div className="main">
          <header className="top">
            <div className="crumb">
              {screen === "detail" ? (
                <>
                  <Link href="/jobs" className="muted">
                    Jobs
                  </Link>
                  <span className="sep">/</span>
                  <span>{detailTitle || "Job"}</span>
                </>
              ) : (
                <>
                  <Icon name={screen === "stats" ? "chart" : screen === "jobs" || screen === "add" ? "list" : "dash"} />
                  <span>{screen === "stats" ? "Stats" : screen === "jobs" || screen === "add" ? "Jobs" : "Overview"}</span>
                  {screen === "jobs" ? <span className="pill-n num">{total}</span> : null}
                </>
              )}
            </div>
            <button className="cmd" type="button" onClick={() => setCommandOpen(true)}>
              <Icon name="search" size={15} />
              <span className="t">Search jobs or run a command…</span>
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </button>
            <div className="top-r">
              <button
                className="btn ico ghost"
                type="button"
                aria-label="Theme"
                onClick={() => setTheme(resolvedTheme === "light" ? "dark" : "light")}
              >
                <Icon name="moon" />
              </button>
              {screen === "detail" ? null : (
                <button className="btn gold" type="button" onClick={openAdd}>
                  <Icon name="plus" size={15} strokeWidth={2.2} />
                  Add job
                </button>
              )}
              <button
                ref={avatarRef}
                className="avatar"
                type="button"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label="Account menu"
                onClick={(event) => toggleProfile(event.currentTarget)}
              >
                {initials}
              </button>
            </div>
          </header>
          <header className="p-top">
            {screen === "detail" ? (
              <Link href="/jobs" className="btn ghost" aria-label="Back to jobs" style={{ padding: "0 4px" }}>
                <Icon name="left" size={18} />
              </Link>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="mark" src="/brand/mark.svg" alt="" />
            )}
            <h1>{phoneTitle}</h1>
            <button className="btn ico ghost" type="button" aria-label="Search" onClick={() => setCommandOpen(true)}>
              <Icon name="search" size={19} />
            </button>
            <button
              className="avatar"
              type="button"
              aria-label="Account menu"
              aria-expanded={profileOpen}
              onClick={(event) => toggleProfile(event.currentTarget)}
            >
              {initials}
            </button>
          </header>
          <div className="content">
            <Suspense fallback={null}>
              <GmailNotice />
            </Suspense>
            {children}
          </div>
          <nav className="p-tabs" aria-label="Primary">
            <Link href="/overview" className={screen === "overview" ? "on" : ""}>
              <Icon name="dash" size={22} />
              <span>Overview</span>
            </Link>
            <Link href="/jobs" className={screen === "jobs" || screen === "detail" ? "on" : ""}>
              <Icon name="list" size={22} />
              <span>Jobs</span>
            </Link>
            <button className="add" type="button" aria-label="Add job" onClick={openAdd}>
              <i>
                <Icon name="plus" size={22} strokeWidth={2.4} />
              </i>
            </button>
            <Link href="/stats" className={screen === "stats" ? "on" : ""}>
              <Icon name="chart" size={22} />
              <span>Stats</span>
            </Link>
            <button type="button" className={`tab${profileOpen ? " on" : ""}`} onClick={(event) => toggleProfile(event.currentTarget)}>
              <Icon name="user" size={22} />
              <span>Profile</span>
            </button>
          </nav>
          {profileOpen ? (
            <div
              ref={profileRef}
              className="menu profile"
              role="menu"
              style={{ top: menuPos.top, right: menuPos.right }}
            >
              <div className="profile-h">
                <div className="avatar" style={{ boxShadow: "none" }}>
                  {initials}
                </div>
                <div className="who">
                  <b>{user.name || userFirstName(user.name, user.email)}</b>
                  <span className="hint">{user.email || "Signed in"}</span>
                </div>
              </div>
              <hr />
              <div className="sec-label">Theme</div>
              <ThemeRow name="Light" icon="sun" current={mounted && theme === "light"} onSelect={() => setTheme("light")} />
              <ThemeRow name="Dark" icon="moon" current={mounted && theme === "dark"} onSelect={() => setTheme("dark")} />
              <ThemeRow name="System" icon="monitor" current={mounted && theme === "system"} onSelect={() => setTheme("system")} />
              <hr />
              <button className="mi" type="button" role="menuitem" onClick={() => { setProfileOpen(false); setGmailOpen(true) }}>
                <Icon name="mail" />
                <span className="grow">Gmail connection</span>
                <span className={`live${gmail.connected ? "" : " off"}`} />
              </button>
              <button className="mi" type="button" role="menuitem" onClick={() => { setProfileOpen(false); setShortcutsOpen(true) }}>
                <Icon name="keyboard" />
                <span className="grow">Keyboard shortcuts</span>
                <Kbd>?</Kbd>
              </button>
              <form action={signOutToHome}>
                <button className="mi danger" type="submit" role="menuitem">
                  <Icon name="logout" />
                  <span className="grow">Sign out</span>
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </div>
      <CommandMenu open={commandOpen} onClose={() => setCommandOpen(false)} />
      {addOpen ? (
        <>
          <button className="scrim" type="button" aria-label="Close add job" onClick={() => setAddOpen(false)} />
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-job-title">
            <div className="modal-h">
              <div>
                <h2 id="add-job-title">Add job</h2>
                <p className="hint" style={{ marginTop: 3 }}>
                  Track a role you applied to. Gmail import adds the rest.
                </p>
              </div>
              <button className="btn ghost ico" type="button" aria-label="Close" onClick={() => setAddOpen(false)}>
                <Icon name="x" />
              </button>
            </div>
            <AddJobForm onCancel={() => setAddOpen(false)} />
          </div>
        </>
      ) : null}
      {shortcutsOpen ? <ShortcutsDialog onClose={() => setShortcutsOpen(false)} /> : null}
      {gmailOpen ? (
        <GmailDialog
          gmail={gmail}
          syncing={syncing}
          onSync={sync}
          onClose={() => setGmailOpen(false)}
          onDisconnect={async () => {
            const result = await disconnectGmailAction()
            if (!result.ok) {
              toast({ description: result.error || "Could not disconnect Gmail" })
              return
            }
            toast({ description: "Gmail disconnected" })
            setGmailOpen(false)
            router.refresh()
          }}
        />
      ) : null}
    </ShellContext.Provider>
  )
}

function ThemeRow({
  name,
  icon,
  current,
  onSelect,
}: {
  name: string
  icon: "sun" | "moon" | "monitor"
  current: boolean
  onSelect: () => void
}) {
  return (
    <button className="mi" type="button" role="menuitemradio" aria-checked={current} onClick={onSelect}>
      <Icon name={icon} />
      <span className="grow">{name}</span>
      {current ? <Icon name="check" size={14} strokeWidth={2.2} /> : null}
    </button>
  )
}

function PipelineLinks({ stats }: { stats: Record<JobStatus, number> }) {
  const params = useSearchParams()
  return <PipelineList stats={stats} statusFilter={params.get("jobStatus")} />
}

function PipelineList({
  stats,
  statusFilter,
}: {
  stats: Record<JobStatus, number>
  statusFilter: string | null
}) {
  return (
    <>
      {PIPELINE.map((status) => (
        <Link
          key={status}
          href={`/jobs?jobStatus=${status}`}
          className={statusFilter === status ? "on" : ""}
          aria-current={statusFilter === status ? "page" : undefined}
          title={status}
        >
          <span className="dot" style={{ background: `var(--s-${status}-dot)` }} />
          <span className="grow pipe-label" style={{ textTransform: "capitalize" }}>
            {status}
          </span>
          <span className="cnt num">{stats[status] ?? 0}</span>
        </Link>
      ))}
    </>
  )
}

function GmailNotice() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const code = params.get("gmail") || ""
  const message = NOTICES[code]
  if (!message) return null
  const bad = code !== "connected"
  return (
    <div className={`banner${bad ? " bad" : ""}`} role="status">
      <span>{message}</span>
      <button
        className="btn ghost sm"
        type="button"
        onClick={() => {
          const next = new URLSearchParams(params.toString())
          next.delete("gmail")
          const query = next.toString()
          router.replace(query ? `${pathname}?${query}` : pathname)
        }}
      >
        Dismiss
      </button>
    </div>
  )
}

function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const rows: Array<[string, string]> = [
    ["⌘ K", "Command menu"],
    ["C", "Add job"],
    ["⌘ ⇧ S", "Sync Gmail"],
    ["G then O / J / S", "Go to Overview, Jobs, or Stats"],
    ["/", "Focus job search"],
    ["J / K", "Move in the jobs list"],
    ["Enter", "Open the selected job"],
    ["Esc", "Close"],
    ["⌘ Enter", "Save the open form"],
    ["?", "This list"],
  ]
  return (
    <>
      <button className="scrim" type="button" aria-label="Close shortcuts" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title" style={{ width: "min(420px, calc(100vw - 24px))" }}>
        <div className="modal-h">
          <h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button className="btn ghost ico" type="button" aria-label="Close" onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <div className="confirm-body">
          {rows.map((row) => (
            <div className="rec-row" key={row[0]}>
              <span>{row[1]}</span>
              <b className="mono">{row[0]}</b>
            </div>
          ))}
          <p className="hint" style={{ marginTop: 12 }}>
            Single-letter shortcuts wait until you leave a text field.
          </p>
        </div>
      </div>
    </>
  )
}

function GmailDialog({
  gmail,
  syncing,
  onSync,
  onClose,
  onDisconnect,
}: {
  gmail: GmailStatus
  syncing: boolean
  onSync: () => void
  onClose: () => void
  onDisconnect: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  return (
    <>
      <button className="scrim" type="button" aria-label="Close Gmail" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="gmail-title" style={{ width: "min(440px, calc(100vw - 24px))" }}>
        <div className="modal-h">
          <div>
            <h2 id="gmail-title">Gmail connection</h2>
            <p className="hint" style={{ marginTop: 3 }}>
              {gmail.connected ? gmail.email || "Connected" : "Import is a separate step from sign-in."}
            </p>
          </div>
          <button className="btn ghost ico" type="button" aria-label="Close" onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <div className="confirm-body">
          <p className="hint">{gmail.connected ? syncedLabel(gmail.lastSyncedAt) : "Never synced"}</p>
          {gmail.lastSyncStatus === "error" && gmail.lastSyncError ? (
            <p className="hint-err" style={{ marginTop: 8 }}>
              <Icon name="alert" size={13} />
              {gmail.lastSyncError}
            </p>
          ) : null}
          {gmail.connected && !gmail.backfillComplete ? (
            <p className="hint" style={{ marginTop: 8 }}>
              Older mail is still importing. Sync again to continue.
            </p>
          ) : null}
        </div>
        <div className="confirm-actions">
          {gmail.connected ? (
            <>
              <button
                className="btn danger"
                type="button"
                disabled={pending || syncing}
                onClick={() => {
                  setPending(true)
                  void onDisconnect().finally(() => setPending(false))
                }}
              >
                {pending ? "Disconnecting" : "Disconnect"}
              </button>
              <button className="btn gold" type="button" disabled={syncing} onClick={onSync}>
                {syncing ? "Syncing" : "Sync now"}
              </button>
            </>
          ) : (
            <a className="btn gold" href="/api/gmail/connect">
              Connect Gmail
            </a>
          )}
        </div>
      </div>
    </>
  )
}
