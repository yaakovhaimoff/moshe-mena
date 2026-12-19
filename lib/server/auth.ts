import "server-only";
import { supabaseAsUser } from "@/lib/supabase/server";

/** Resolves to the admin's email, or null if the caller is not a signed-in allowlisted admin. */
export async function currentAdminEmail(): Promise<string | null> {
  const sb = await supabaseAsUser();
  const { data } = await sb.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  const { data: ok } = await sb.rpc("is_admin");
  return ok === true ? email : null;
}
