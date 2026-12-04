"use client"

import { KeyboardEvent, ReactNode, useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { Icon, Kbd } from "@/components/icon"
import { useToast } from "@/components/ui/use-toast"
import { useShell } from "@/components/shell/shell-context"
import { Pill, SourceLabel, Tile } from "@/components/shell/bits"
import { deleteJobAction, updateJobAction } from "@/utils/actions"
import {
  LINEAR_STAGES,
  TERMINAL_STAGES,
  dateInputValue,
  modeLabel,
  recordStamp,
  sourceLabel,
} from "@/utils/format"
import {
  CreateAndEditJobType,
  JobMode,
  JobStatus,
  JobType,
  createAndEditJobSchema,
  gmailThreadUrl,
} from "@/utils/types"

function toFormValues(job: JobType): CreateAndEditJobType {
  const status = (Object.values(JobStatus) as string[]).includes(job.status)
    ? (job.status as JobStatus)
    : JobStatus.Applied
  const mode = (Object.values(JobMode) as string[]).includes(job.mode)
    ? (job.mode as JobMode)
    : JobMode.FullTime
  return {
    position: job.position || "",
    company: job.company || "",
    location: job.location || "",
    status,
    mode,
    jobUrl: job.jobUrl || "",
    notes: job.notes || "",
    appliedAt: dateInputValue(job.appliedAt),
  }
}

function stepState(stage: JobStatus, current: string): "done" | "cur" | "todo" {
  const at = LINEAR_STAGES.indexOf(current as JobStatus)
  const mine = LINEAR_STAGES.indexOf(stage)
  if (at < 0) return "todo"
  if (mine < at) return "done"
  if (mine === at) return "cur"
  return "todo"
}

export function JobDetail({ job }: { job: JobType }) {
  const router = useRouter()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const { setDetailTitle } = useShell()
  const [confirm, setConfirm] = useState(false)
  const form = useForm<CreateAndEditJobType>({
    resolver: zodResolver(createAndEditJobSchema),
    defaultValues: toFormValues(job),
  })

  useEffect(() => {
    setDetailTitle(job.company)
    return () => setDetailTitle(null)
  }, [job.company, setDetailTitle])

  useEffect(() => {
    form.reset(toFormValues(job))
  }, [job, form])

  const { mutate, isPending } = useMutation({
    mutationFn: (values: CreateAndEditJobType) => updateJobAction(job.id, values),
    onSuccess: (updated) => {
      if (!updated) {
        toast({ description: "there was an error" })
        return
      }
      toast({ description: "job updated" })
      queryClient.invalidateQueries({ queryKey: ["jobs"] })
      queryClient.invalidateQueries({ queryKey: ["job", job.id] })
      queryClient.invalidateQueries({ queryKey: ["stats"] })
      queryClient.invalidateQueries({ queryKey: ["charts"] })
      router.refresh()
    },
  })

  const remove = useMutation({
    mutationFn: () => deleteJobAction(job.id),
    onSuccess: (removed) => {
      if (!removed) {
        toast({ description: "there was an error" })
        return
      }
      toast({ description: "job removed" })
      router.push("/jobs")
      router.refresh()
    },
  })

  const status = form.watch("status")
  const dirty = form.formState.isDirty
  const errors = form.formState.errors
  const manual = job.statusManual || status !== job.status

  function onKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault()
      void form.handleSubmit((values) => mutate(values))()
    }
  }

  return (
    <form onSubmit={form.handleSubmit((values) => mutate(values))} onKeyDown={onKeyDown}>
      <div className="detail-grid">
        <div style={{ minWidth: 0 }}>
          <div className="detail-h">
            <Tile company={job.company} gold={status === "interview"} size="lg" />
            <div className="tx">
              <h1 className="pg">{form.watch("position") || job.position}</h1>
              <div className="meta">
                <span>{form.watch("company") || job.company}</span>
                <span style={{ color: "var(--text-4)" }}>·</span>
                <Pill status={status} />
                <span className="source-sep" style={{ color: "var(--text-4)" }}>
                  ·
                </span>
                <span className="source-bit">
                  <SourceLabel source={job.source} />
                </span>
              </div>
            </div>
            <div className="detail-actions">
              {job.gmailThreadId ? (
                <a className="btn" href={gmailThreadUrl(job.gmailThreadId)} target="_blank" rel="noreferrer">
                  <Icon name="mail" size={15} />
                  Open email
                </a>
              ) : (
                <button className="btn" type="button" disabled>
                  <Icon name="mail" size={15} />
                  Open email
                </button>
              )}
              {job.jobUrl ? (
                <a className="btn" href={job.jobUrl} target="_blank" rel="noreferrer">
                  <Icon name="ext" size={15} />
                  Posting
                </a>
              ) : (
                <button className="btn" type="button" disabled>
                  <Icon name="ext" size={15} />
                  Posting
                </button>
              )}
              <button className="btn danger ico" type="button" aria-label="Delete job" onClick={() => setConfirm(true)}>
                <Icon name="trash" size={15} />
              </button>
            </div>
          </div>
          <div className="card detail-card">
            <div className="card-top">
              <h2>Details</h2>
              <span className="hint">Edits are saved to this job only</span>
            </div>
            <div className="fields-2">
              <Field label="Position" error={errors.position?.message}>
                <input className={`in${errors.position ? " err" : ""}`} aria-invalid={!!errors.position} {...form.register("position")} />
              </Field>
              <Field label="Company" error={errors.company?.message}>
                <input className={`in${errors.company ? " err" : ""}`} aria-invalid={!!errors.company} {...form.register("company")} />
              </Field>
              <Field label="Location" error={errors.location?.message}>
                <label className={`in${errors.location ? " err" : ""}`}>
                  <Icon name="pin" size={15} />
                  <input aria-invalid={!!errors.location} {...form.register("location")} />
                </label>
              </Field>
              <Field label="Applied date" error={errors.appliedAt?.message}>
                <label className={`in${errors.appliedAt ? " err" : ""}`}>
                  <Icon name="cal" size={15} />
                  <input type="date" aria-invalid={!!errors.appliedAt} {...form.register("appliedAt")} />
                </label>
              </Field>
              <Field label="Status" error={errors.status?.message}>
                <label className="in sel">
                  <span className="dot" style={{ background: `var(--s-${status}-dot)`, margin: 0 }} />
                  <select {...form.register("status")}>
                    {Object.values(JobStatus).map((value) => (
                      <option key={value} value={value}>
                        {value.charAt(0).toUpperCase() + value.slice(1)}
                      </option>
                    ))}
                  </select>
                  <Icon name="updown" size={14} />
                </label>
              </Field>
              <Field label="Mode" error={errors.mode?.message}>
                <label className="in sel">
                  <select {...form.register("mode")}>
                    {Object.values(JobMode).map((value) => (
                      <option key={value} value={value}>
                        {modeLabel(value)}
                      </option>
                    ))}
                  </select>
                  <Icon name="updown" size={14} />
                </label>
              </Field>
              <Field label="Job URL" error={errors.jobUrl?.message} wide>
                <label className={`in${errors.jobUrl ? " err" : ""}`}>
                  <Icon name="link" size={15} />
                  <input placeholder="https://" aria-invalid={!!errors.jobUrl} {...form.register("jobUrl")} />
                </label>
              </Field>
              <Field label="Notes" wide>
                <textarea className="in" {...form.register("notes")} />
              </Field>
            </div>
          </div>
        </div>
        <div className="side-stack">
          <div className="card stage-card">
            <div className="card-h" style={{ padding: "0 8px 8px" }}>
              <h2>Stage</h2>
              <span className="sub">Click to change</span>
            </div>
            {LINEAR_STAGES.map((stage) => {
              const state = stepState(stage, status)
              return (
                <button
                  key={stage}
                  className={`step ${state}`}
                  type="button"
                  onClick={() => form.setValue("status", stage, { shouldDirty: true, shouldValidate: true })}
                >
                  <span
                    className="mark"
                    style={
                      state === "cur"
                        ? { background: `var(--s-${stage}-dot)`, color: "#1A1300" }
                        : undefined
                    }
                  >
                    {state === "cur" || state === "done" ? <Icon name="check" size={10} strokeWidth={3} /> : null}
                  </span>
                  <span className="name">{stage}</span>
                  {state === "cur" ? <span className="hint cur-l">Current</span> : null}
                </button>
              )
            })}
            <div style={{ height: 1, background: "var(--line)", margin: "6px 4px" }} />
            <div className="terms">
              {TERMINAL_STAGES.map((stage) => (
                <button
                  key={stage}
                  type="button"
                  className={`pill term${status === stage ? " on" : ""}`}
                  style={
                    status === stage
                      ? { color: `var(--s-${stage})`, background: `var(--s-${stage}-bg)`, borderColor: "transparent" }
                      : undefined
                  }
                  onClick={() => form.setValue("status", stage, { shouldDirty: true, shouldValidate: true })}
                >
                  <i style={{ background: `var(--s-${stage}-dot)` }} />
                  {stage}
                </button>
              ))}
            </div>
          </div>
          <div className="card side-card">
            <h2 style={{ marginBottom: 10 }}>Record</h2>
            <div className="rec-row">
              <span>Source</span>
              <b>{sourceLabel(job.source)}</b>
            </div>
            <div className="rec-row">
              <span>Added</span>
              <b className="num">{recordStamp(job.createdAt)}</b>
            </div>
            <div className="rec-row">
              <span>Last updated</span>
              <b className="num">{recordStamp(job.updatedAt)}</b>
            </div>
            <div className="rec-row">
              <span>Gmail thread</span>
              {job.gmailThreadId ? (
                <a href={gmailThreadUrl(job.gmailThreadId)} target="_blank" rel="noreferrer">
                  <Icon name="mail" size={13} /> Linked
                </a>
              ) : (
                <b>Not linked</b>
              )}
            </div>
            {manual ? (
              <div className="notice">
                <Icon name="lock" size={15} />
                <span>
                  <b>Status set by you.</b> Gmail sync won’t overwrite it.
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {dirty ? (
        <div className="savebar">
          <span className="hint-row" style={{ color: "var(--text-2)" }}>
            <span className="live gold" />
            Unsaved changes
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn ghost" type="button" onClick={() => form.reset(toFormValues(job))}>
              Discard
            </button>
            <button className="btn gold" type="submit" disabled={isPending} style={{ padding: "0 14px" }}>
              {isPending ? <span className="spin" /> : null}
              {isPending ? "Saving" : "Save changes"}
              <Kbd>⌘</Kbd>
              <Kbd>↵</Kbd>
            </button>
          </div>
        </div>
      ) : null}
      {confirm ? (
        <>
          <button className="scrim" type="button" aria-label="Close delete dialog" onClick={() => setConfirm(false)} />
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-title" style={{ width: "min(420px, calc(100vw - 24px))" }}>
            <div className="modal-h">
              <div>
                <h2 id="delete-title">Delete this application?</h2>
                <p className="hint" style={{ marginTop: 3 }}>
                  {job.position} at {job.company} will be removed.
                </p>
              </div>
            </div>
            <div className="confirm-actions">
              <button className="btn ghost" type="button" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button className="btn danger" type="button" disabled={remove.isPending} onClick={() => remove.mutate()}>
                {remove.isPending ? "Deleting" : "Delete"}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </form>
  )
}

function Field({
  label,
  error,
  wide,
  children,
}: {
  label: string
  error?: string
  wide?: boolean
  children: ReactNode
}) {
  return (
    <div className={`field${wide ? " span-2" : ""}`}>
      <label>{label}</label>
      {children}
      {error ? (
        <div className="hint-err" role="alert">
          <Icon name="alert" size={13} />
          {error}
        </div>
      ) : null}
    </div>
  )
}
