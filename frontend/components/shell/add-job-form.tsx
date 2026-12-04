"use client"

import type { KeyboardEvent } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { Icon, Kbd } from "@/components/icon"
import { useToast } from "@/components/ui/use-toast"
import { createJobAction } from "@/utils/actions"
import {
  CreateAndEditJobType,
  JobMode,
  JobStatus,
  createAndEditJobSchema,
  emptyJobForm,
} from "@/utils/types"
import { usePhone } from "./use-phone"

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <div className="hint-err" role="alert">
      <Icon name="alert" size={13} />
      {message}
    </div>
  )
}

export function AddJobForm({ onCancel }: { onCancel?: () => void }) {
  const phone = usePhone()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const form = useForm<CreateAndEditJobType>({
    resolver: zodResolver(createAndEditJobSchema),
    defaultValues: emptyJobForm(),
    mode: "onSubmit",
    reValidateMode: "onChange",
  })
  const { mutate, isPending } = useMutation({
    mutationFn: (values: CreateAndEditJobType) => createJobAction(values),
    onSuccess: (data) => {
      if (!data) {
        toast({ description: "there was an error" })
        return
      }
      toast({ description: "job created" })
      queryClient.invalidateQueries({ queryKey: ["jobs"] })
      queryClient.invalidateQueries({ queryKey: ["stats"] })
      queryClient.invalidateQueries({ queryKey: ["charts"] })
      onCancel?.()
      router.push("/jobs")
      router.refresh()
    },
  })

  function cancel() {
    if (onCancel) onCancel()
    else router.push("/jobs")
  }

  function onKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") {
      event.preventDefault()
      cancel()
    }
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault()
      void form.handleSubmit((values) => mutate(values))()
    }
  }

  const errors = form.formState.errors
  const status = form.watch("status")

  const fields = (
    <>
      <div className="field">
        <label htmlFor="position">Position</label>
        <input id="position" className={`in${errors.position ? " err" : ""}`} aria-invalid={!!errors.position} {...form.register("position")} />
        <FieldError message={errors.position?.message} />
      </div>
      <div className="field">
        <label htmlFor="company">Company</label>
        <input id="company" className={`in${errors.company ? " err" : ""}`} aria-invalid={!!errors.company} {...form.register("company")} />
        <FieldError message={errors.company?.message} />
      </div>
      <div className="field">
        <label htmlFor="location">Location</label>
        <label className={`in${errors.location ? " err" : ""}`}>
          <Icon name="pin" size={15} />
          <input
            id="location"
            placeholder="e.g. London, UK"
            aria-invalid={!!errors.location}
            {...form.register("location")}
          />
        </label>
        <FieldError message={errors.location?.message} />
      </div>
      {phone ? (
        <div className="pair">
          <StatusField status={status} error={errors.status?.message} register={form.register} />
          <ModeField error={errors.mode?.message} register={form.register} />
        </div>
      ) : null}
      {phone ? (
        <UrlField error={errors.jobUrl?.message} register={form.register} />
      ) : null}
      <div className="field">
        <label htmlFor="appliedAt">
          Applied date
          {phone ? <em>optional</em> : null}
        </label>
        <label className={`in${errors.appliedAt ? " err" : ""}`}>
          <Icon name="cal" size={15} />
          <input id="appliedAt" type="date" aria-invalid={!!errors.appliedAt} {...form.register("appliedAt")} />
        </label>
        <FieldError message={errors.appliedAt?.message} />
      </div>
      {phone ? null : (
        <>
          <StatusField status={status} error={errors.status?.message} register={form.register} />
          <ModeField error={errors.mode?.message} register={form.register} />
          <UrlField error={errors.jobUrl?.message} register={form.register} wide />
        </>
      )}
      <div className="field span-2">
        <label htmlFor="notes">
          Notes <em>optional</em>
        </label>
        <textarea
          id="notes"
          className="in"
          style={{ minHeight: phone ? 76 : 78 }}
          placeholder={phone ? "Referral, salary range, next steps…" : "Anything worth remembering: referral, salary range, next steps…"}
          {...form.register("notes")}
        />
      </div>
    </>
  )

  return (
    <form onSubmit={form.handleSubmit((values) => mutate(values))} onKeyDown={onKeyDown}>
      {phone ? (
        <div className="add-phone">
          <header className="p-top">
            <button className="btn ghost" type="button" onClick={cancel} style={{ padding: "0 4px", height: 36, fontSize: 15 }}>
              Cancel
            </button>
            <h1>Add job</h1>
            <span className="spacer" />
          </header>
          <div className="add-body">{fields}</div>
          <div className="add-f">
            <button className="btn gold" type="submit" disabled={isPending}>
              {isPending ? <span className="spin" /> : null}
              {isPending ? "Adding" : "Add job"}
            </button>
          </div>
        </div>
      ) : (
        <div className="add-desk">
          <div className="add-body">
            <div className="add-grid">{fields}</div>
          </div>
          <div className="modal-f">
            <span className="hint hint-row">
              <Kbd>Tab</Kbd> next field
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn ghost" type="button" onClick={cancel}>
                Cancel <Kbd>esc</Kbd>
              </button>
              <button className="btn gold" type="submit" disabled={isPending} style={{ padding: "0 14px" }}>
                {isPending ? <span className="spin" /> : null}
                {isPending ? "Adding" : "Add job"}
                <Kbd>⌘</Kbd>
                <Kbd>↵</Kbd>
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  )
}

function StatusField({
  status,
  error,
  register,
}: {
  status: string
  error?: string
  register: ReturnType<typeof useForm<CreateAndEditJobType>>["register"]
}) {
  return (
    <div className="field">
      <label htmlFor="status">Status</label>
      <label className={`in sel${error ? " err" : ""}`}>
        <span className="dot" style={{ background: `var(--s-${status}-dot)`, margin: 0 }} />
        <select id="status" {...register("status")} aria-invalid={!!error}>
          {Object.values(JobStatus).map((value) => (
            <option key={value} value={value}>
              {value.charAt(0).toUpperCase() + value.slice(1)}
            </option>
          ))}
        </select>
        <Icon name="updown" size={14} />
      </label>
      <FieldError message={error} />
    </div>
  )
}

function ModeField({
  error,
  register,
}: {
  error?: string
  register: ReturnType<typeof useForm<CreateAndEditJobType>>["register"]
}) {
  return (
    <div className="field">
      <label htmlFor="mode">Mode</label>
      <label className={`in sel${error ? " err" : ""}`}>
        <select id="mode" {...register("mode")} aria-invalid={!!error}>
          {Object.values(JobMode).map((value) => (
            <option key={value} value={value}>
              {value === "full-time" ? "Full-time" : value === "part-time" ? "Part-time" : "Internship"}
            </option>
          ))}
        </select>
        <Icon name="updown" size={14} />
      </label>
      <FieldError message={error} />
    </div>
  )
}

function UrlField({
  error,
  register,
  wide = false,
}: {
  error?: string
  register: ReturnType<typeof useForm<CreateAndEditJobType>>["register"]
  wide?: boolean
}) {
  return (
    <div className={`field${wide ? " span-2" : ""}`}>
      <label htmlFor="jobUrl">
        Job URL <em>optional</em>
      </label>
      <label className={`in${error ? " err" : ""}`}>
        <Icon name="link" size={15} />
        <input id="jobUrl" placeholder="https://" aria-invalid={!!error} {...formless(register, "jobUrl")} />
      </label>
      <FieldError message={error} />
    </div>
  )
}

function formless(
  register: ReturnType<typeof useForm<CreateAndEditJobType>>["register"],
  name: keyof CreateAndEditJobType,
) {
  return register(name)
}
