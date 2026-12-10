import { redirect } from "next/navigation"

export default function JoinRedirect() {
  redirect("/?join=1")
}
