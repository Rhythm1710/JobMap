import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { SignIn } from "@/components/screens/sign-in"

export default async function Home() {
  const session = await auth()
  if (session?.user?.id) redirect("/overview")
  return <SignIn callbackUrl="/overview" />
}
