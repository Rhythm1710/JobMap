import { AddJobForm } from "@/components/shell/add-job-form"

export default function AddJobPage() {
  return (
    <div className="add-page">
      <div className="modal-h desk-only">
        <div>
          <h1 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.015em" }}>Add job</h1>
          <p className="hint" style={{ marginTop: 3 }}>
            Track a role you applied to. Gmail import adds the rest.
          </p>
        </div>
      </div>
      <AddJobForm />
    </div>
  )
}
