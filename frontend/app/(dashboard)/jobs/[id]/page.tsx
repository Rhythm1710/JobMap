import { JobDetail } from "@/components/screens/job-detail"
import { getSingleJobAction } from "@/utils/actions"

export const dynamic = "force-dynamic"

export default async function JobDetailPage({ params }: { params: { id: string } }) {
  const job = await getSingleJobAction(params.id)
  if (!job) return null
  return <JobDetail job={job} />
}
