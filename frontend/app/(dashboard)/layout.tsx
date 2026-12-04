import AppShell from "@/components/shell/app-shell"
import { auth } from "@/auth"
import { getStatsAction } from "@/utils/actions"
import { getGmailStatusAction } from "@/utils/gmail"
import { PropsWithChildren } from "react"

export const dynamic = "force-dynamic"

export default async function layout({ children }: PropsWithChildren) {
  const session = await auth()
  const [stats, gmail] = await Promise.all([
    getStatsAction({ redirectOnError: false }),
    getGmailStatusAction(),
  ])
  return (
    <AppShell
      user={{ name: session?.user?.name ?? null, email: session?.user?.email ?? null }}
      stats={stats}
      gmail={gmail}
    >
      {children}
    </AppShell>
  )
}
