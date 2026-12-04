import { JobsScreen } from "@/components/screens/jobs-screen"
import { getAllJobsAction } from "@/utils/actions"

export const dynamic = "force-dynamic"

export default async function AllJobsPage({
  searchParams,
}: {
  searchParams: {
    search?: string
    jobStatus?: string
    jobSource?: string
    jobMode?: string
    page?: string
  }
}) {
  const search = searchParams.search || ""
  const jobStatus = searchParams.jobStatus || "all"
  const jobSource = searchParams.jobSource || "all"
  const jobMode = searchParams.jobMode || "all"
  const page = Math.max(1, Number(searchParams.page) || 1)
  const data = await getAllJobsAction({
    search,
    jobStatus,
    jobSource,
    jobMode,
    page,
    limit: 10,
  })

  return (
    <JobsScreen
      jobs={data.jobs}
      count={data.count}
      page={data.page}
      totalPages={data.totalPages}
      search={search}
      jobStatus={jobStatus}
      jobSource={jobSource}
      jobMode={jobMode}
    />
  )
}
