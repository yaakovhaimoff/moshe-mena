import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import WebSocket from "ws";

// Node < 22 has no built-in WebSocket, which supabase-js expects. Supply one.
const realtime = { transport: WebSocket as unknown as typeof globalThis.WebSocket };

/** Acts as whoever is signed in (reads the session cookie). RLS applies. */
export async function supabaseAsUser(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    realtime,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* called from a context that cannot set cookies */
        }
      },
    },
  });
}

/** SERVER ONLY. Bypasses RLS. Never import this from a client component. */
export function supabaseService(): SupabaseClient {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime,
  });
}
