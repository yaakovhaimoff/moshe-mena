"use client";

import { useCallback, useEffect, useState } from "react";
import { mapFamily } from "@/lib/data";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { FamilyMember } from "@/lib/types";
import { FileUpload, removeFile } from "./FileUpload";

function MemberEditor({ m, all, onChanged }: { m: FamilyMember; all: FamilyMember[]; onChanged: () => void }) {
  const sb = supabaseBrowser();
  const [open, setOpen] = useState(false);
  const [d, setD] = useState({
    name: m.name, relation: m.relation, letter: m.letter ?? "", caption: m.photoCaption ?? "",
    photoPath: m.photoPath ?? "", parentId: m.parentId ?? "", partnerOf: m.partnerOf ?? "", sort: String(m.sortOrder ?? 0), honoree: !!m.honoree,
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const others = all.filter((x) => x.id !== m.id);

  async function save() {
    setBad(false);
    const { error } = await sb.from("family_members").update({
      name: d.name.trim(), relation_label: d.relation.trim(), letter: d.letter.trim() || null, photo_caption: d.caption.trim() || null,
      photo_path: d.photoPath || null, parent_id: d.parentId || null, partner_of: d.partnerOf || null,
      sort_order: parseInt(d.sort, 10) || 0, honoree: d.honoree,
    }).eq("id", m.id);
    if (error) return setBad(true), setMsg(error.message);
    if (m.photoPath && m.photoPath !== d.photoPath) await removeFile("published", m.photoPath);
    setMsg("נשמר ✓");
    onChanged();
  }

  async function del() {
    if (!confirm(`למחוק את ${m.name} מהמשפחה?`)) return;
    const { error } = await sb.from("family_members").delete().eq("id", m.id);
    if (error) return setBad(true), setMsg(error.message);
    await removeFile("published", m.photoPath);
    onChanged();
  }

  const set = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });

  return (
    <article className="admin-row">
      <button type="button" className="btn btn-sm" aria-expanded={open} onClick={() => setOpen(!open)} style={{ width: "100%", justifyContent: "space-between" }}>
        <span>{m.name} · {m.relation}</span>
        <span>{m.letter || m.honoree ? "" : "ללא מכתב · "}{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div style={{ marginTop: 14 }}>
          <label className="field"><span>שם</span><input className="input" value={d.name} onChange={set("name")} /></label>
          <label className="field"><span>קרבה <small>(כפי שתופיע באתר)</small></span><input className="input" value={d.relation} onChange={set("relation")} /></label>
          <label className="field"><span>המכתב <small>(ריק = יוצג כ&quot;בדרך&quot;)</small></span><textarea className="textarea" value={d.letter} onChange={set("letter")} /></label>
          <div className="field">
            <span>תמונה <small>(העלאה מהמכשיר)</small></span>
            <FileUpload bucket="published" folder="family" kinds={["image"]} value={d.photoPath || null} label="העלאת תמונה" onChange={(p) => setD({ ...d, photoPath: p ?? "" })} />
          </div>
          <label className="field"><span>כיתוב לתמונה</span><input className="input" value={d.caption} onChange={set("caption")} /></label>
          <label className="field">
            <span>בן/בת זוג של <small>(יוצג לצידו בעץ)</small></span>
            <select className="select" value={d.partnerOf} onChange={set("partnerOf")}>
              <option value="">אף אחד</option>
              {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>ילד/ה של <small>(מתחת למי בעץ)</small></span>
            <select className="select" value={d.parentId} onChange={set("parentId")}>
              <option value="">אף אחד (בדור הראשון)</option>
              {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
          <label className="field"><span>סדר</span><input className="input" type="number" value={d.sort} onChange={set("sort")} style={{ maxWidth: 120 }} /></label>
          <label className="check"><input type="checkbox" checked={d.honoree} onChange={(e) => setD({ ...d, honoree: e.target.checked })} />זה האדם שמנציחים (לא יוצג כ&quot;בדרך&quot;)</label>
          <div className="admin-actions" style={{ alignItems: "center" }}>
            <button className="btn btn-sm btn-primary" onClick={save}>שמירה</button>
            <button className="btn btn-sm" style={{ color: "#a1281c" }} onClick={del}>מחיקה</button>
            <span role="status" style={{ fontWeight: 700, color: bad ? "#a1281c" : "var(--sage-d)" }}>{msg}</span>
          </div>
        </div>
      )}
    </article>
  );
}

export function FamilyAdmin() {
  const [members, setMembers] = useState<FamilyMember[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser().from("family_members").select("*").order("sort_order");
    if (error) return setErr(error.message);
    setMembers((data ?? []).map((r) => mapFamily(r)));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    const { error } = await supabaseBrowser().from("family_members").insert({ name: "חדש/ה", relation_label: "בן/בת משפחה", sort_order: (members?.length ?? 0) + 1 });
    if (error) return setErr(error.message);
    load();
  }

  if (err) return <p className="error">{err}</p>;
  if (!members) return <p>טוענים…</p>;
  return (
    <div>
      <p className="section-sub">עריכת בני המשפחה, התמונות והמכתבים. מי שאין לו מכתב מוצג באתר כ&quot;בדרך&quot;.</p>
      {members.map((m) => <MemberEditor key={m.id} m={m} all={members} onChanged={load} />)}
      <button className="btn btn-sm" onClick={add}>+ הוספת בן/בת משפחה</button>
    </div>
  );
}
