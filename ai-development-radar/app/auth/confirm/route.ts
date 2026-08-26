import { redirect } from "next/navigation";

/** Legacy Supabase email-confirm route — local auth does not use OTP confirm. */
export async function GET() {
  redirect("/auth/login");
}
