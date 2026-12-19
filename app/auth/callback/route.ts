import { NextResponse } from "next/server";
import { supabaseAsUser } from "@/lib/supabase/server";

/** Magic-link landing: swaps the one-time code (or token hash) for a session cookie, then opens /admin. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const sb = await supabaseAsUser();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");

  let ok = false;
  if (code) ok = !(await sb.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await sb.auth.verifyOtp({ token_hash: tokenHash, type: type as "magiclink" | "email" })).error;

  return NextResponse.redirect(new URL(ok ? "/admin" : "/admin?auth=failed", url.origin));
}
