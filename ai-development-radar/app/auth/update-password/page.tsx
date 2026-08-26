import { redirect } from "next/navigation";

/** Alias: password reset completion lives at /auth/reset-password. */
export default function Page() {
  redirect("/auth/reset-password");
}
