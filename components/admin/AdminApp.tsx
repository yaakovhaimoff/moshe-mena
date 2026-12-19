"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { ContentEditor } from "./ContentEditor";
import { FamilyAdmin } from "./FamilyAdmin";
import { MemoriesAdmin } from "./MemoriesAdmin";

type Auth = { state: "loading" } | { state: "out" } | { state: "denied"; email: string } | { state: "admin"; email: string };

function LoginForm({ failed }: { failed: boolean }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(failed ? "הקישור לא תקין או שפג תוקפו. בקשו קישור חדש." : null);
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback`, shouldCreateUser: false },
    });
    setBusy(false);
    if (error) return setErr("לא הצלחנו לשלוח קישור. בדקו שהכתובת מורשית, ונסו שוב בעוד רגע.");
    setSent(true);
  }

  return (
    <div className="sheet" style={{ margin: "60px auto", maxWidth: 440, position: "relative" }}>
      <h2 style={{ paddingInlineStart: 0 }}>כניסה לניהול</h2>
      {sent ? (
        <p>שלחנו קישור כניסה אל {email}. פתחו אותו מאותו מכשיר ואותו דפדפן.</p>
      ) : (
        <form onSubmit={send}>
          <p style={{ color: "var(--ink-soft)" }}>הזינו את כתובת המייל המורשית ונשלח אליה קישור כניסה. אין צורך בסיסמה.</p>
          <label className="field">
            <span>אימייל</span>
            <input className="input" type="email" dir="ltr" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          {err && (
            <p className="error" role="alert">
              {err}
            </p>
          )}
          <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: "100%" }}>
            {busy ? "שולחים…" : "שלחו לי קישור"}
          </button>
        </form>
      )}
    </div>
  );
}

export function AdminApp() {
  const [auth, setAuth] = useState<Auth>({ state: "loading" });
  const [tab, setTab] = useState<"memories" | "content" | "family">("memories");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(new URLSearchParams(window.location.search).get("auth") === "failed");
    const sb = supabaseBrowser();
    let alive = true;
    async function resolve() {
      const { data } = await sb.auth.getUser();
      const email = data.user?.email;
      if (!alive) return;
      if (!email) return setAuth({ state: "out" });
      const { data: ok } = await sb.rpc("is_admin");
      if (alive) setAuth(ok === true ? { state: "admin", email } : { state: "denied", email });
    }
    resolve();
    const { data: sub } = sb.auth.onAuthStateChange(() => resolve());
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (auth.state === "loading") return <main className="container" style={{ paddingBlock: 60 }}>טוענים…</main>;
  if (auth.state === "out") return <main className="container"><LoginForm failed={failed} /></main>;
  if (auth.state === "denied") {
    return (
      <main className="container" style={{ paddingBlock: 60 }}>
        <div className="sheet" style={{ margin: "0 auto", maxWidth: 440, position: "relative" }}>
          <h2 style={{ paddingInlineStart: 0 }}>אין הרשאה</h2>
          <p>הכתובת {auth.email} לא ברשימת המנהלים.</p>
          <button className="btn" onClick={() => supabaseBrowser().auth.signOut()}>
            התנתקות
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="container" style={{ paddingBlock: 40 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <h1 style={{ fontSize: 38 }}>ניהול האתר</h1>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ color: "var(--ink-soft)", fontSize: 14 }} dir="ltr">{auth.email}</span>
          <button className="btn btn-sm" onClick={() => supabaseBrowser().auth.signOut()}>
            התנתקות
          </button>
        </div>
      </div>

      <div className="toggle" role="tablist" aria-label="אזורי ניהול" style={{ marginBottom: 24 }}>
        {(
          [
            ["memories", "זיכרונות"],
            ["content", "תוכן העמוד"],
            ["family", "משפחה"],
          ] as const
        ).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} aria-pressed={tab === k} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "memories" && <MemoriesAdmin email={auth.email} />}
      {tab === "content" && <ContentEditor />}
      {tab === "family" && <FamilyAdmin />}
    </main>
  );
}
