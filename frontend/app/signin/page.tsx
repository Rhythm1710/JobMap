import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { SignIn } from "@/components/screens/sign-in"
import { safeCallbackPath } from "@/utils/authPaths"

export default async function SignInPage({
  searchParams,
}: {
  searchParams: { callbackUrl?: string }
}) {
  const requested = searchParams.callbackUrl
  const callbackUrl = requested ? safeCallbackPath(requested) : "/overview"
  const session = await auth()
  if (session?.user?.id) redirect(callbackUrl)
  return <SignIn callbackUrl={callbackUrl} />
}
