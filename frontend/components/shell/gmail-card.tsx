"use client"

import { Icon } from "@/components/icon"
import { pct, syncedLabel } from "@/utils/format"
import { useShell } from "./shell-context"

export function GmailImportCard({
  jobsFromGmail,
  variant,
}: {
  jobsFromGmail: number
  variant: "overview" | "stats"
}) {
  const { gmail, sync, syncing } = useShell()
  const connected = gmail.connected
  const backfill = connected && gmail.backfillComplete ? 100 : null

  return (
    <div className="card gmail-card" id="gmail">
      <div className="gmail-top">
        <h3>
          <Icon name="mail" size={15} />
          Gmail import
        </h3>
        {connected ? (
          <span className="pill connected">
            <i style={{ background: "var(--s-offer-dot)" }} />
            Connected
          </span>
        ) : (
          <span className="pill off">Not connected</span>
        )}
      </div>

      {connected ? (
        <>
          {variant === "overview" ? (
            <div className="gmail-nums">
              <div>
                <b className="num">{jobsFromGmail}</b>
                <div className="hint">jobs from Gmail</div>
              </div>
              <div>
                <b className="num" style={{ fontSize: 16, letterSpacing: "-0.02em" }}>
                  {gmail.email || "Connected"}
                </b>
                <div className="hint">inbox</div>
              </div>
            </div>
          ) : (
            <>
              <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: "var(--text-2)" }}>Older mail</span>
                <span className="num" style={{ color: "var(--text-2)" }}>
                  {backfill === null ? "Still importing" : "100% imported"}
                </span>
              </div>
              <div className="share" aria-hidden="true">
                <i className="gold" style={{ width: backfill === null ? "35%" : "100%" }} />
              </div>
              {backfill === null ? (
                <p className="hint" style={{ marginTop: 10 }}>
                  Older mail is still importing. Sync again to continue.
                </p>
              ) : (
                <p className="hint" style={{ marginTop: 10 }}>
                  {jobsFromGmail} jobs imported from Gmail.
                </p>
              )}
            </>
          )}
          {gmail.lastSyncStatus === "error" && gmail.lastSyncError ? (
            <p className="hint-err" style={{ marginTop: 10 }}>
              <Icon name="alert" size={13} />
              {gmail.lastSyncError}
            </p>
          ) : null}
          <div className="gmail-foot">
            <span className="hint">{syncedLabel(gmail.lastSyncedAt)}</span>
            <button className="btn sm" type="button" onClick={sync} disabled={syncing}>
              {syncing ? <span className="spin" /> : <Icon name="refresh" size={13} />}
              {syncing ? "Syncing" : "Sync now"}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="hint" style={{ marginTop: 10 }}>
            Import mail from your inbox. Gmail connect is separate from sign-in.
          </p>
          <div className="gmail-foot">
            <span className="hint">Never synced</span>
            <a className="btn sm gold" href="/api/gmail/connect">
              Connect
            </a>
          </div>
        </>
      )}
    </div>
  )
}

export function pctWidth(count: number, total: number): string {
  if (!total || !count) return "0%"
  return pct(count, total)
}
