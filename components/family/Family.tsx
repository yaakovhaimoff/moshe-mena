"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Modal } from "@/components/Modal";
import { Tape } from "@/components/illustrations";
import { useSiteContent } from "@/lib/content";
import type { FamilyMember, TreeNode } from "@/lib/types";

type View = "tree" | "cards";

function Avatar({ m }: { m: FamilyMember }) {
  if (m.photoUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="avatar" src={m.photoUrl} alt="" style={{ objectFit: "cover" }} />;
  return (
    <span className="avatar" style={{ background: m.tint }} aria-hidden>
      {m.name.slice(0, 1)}
    </span>
  );
}

function Person({ m, onOpen }: { m: FamilyMember; onOpen: (m: FamilyMember) => void }) {
  const pending = !m.letter && !m.honoree;
  return (
    <button className={`person ${pending ? "pending" : ""}`} onClick={() => onOpen(m)} aria-label={`${m.name}, ${m.relation}`}>
      {pending && <span className="pending-dot">בדרך</span>}
      <Avatar m={m} />
      <span className="name">{m.name}</span>
      <span className="rel">{m.relation}</span>
    </button>
  );
}

function TreeBranch({ node, byId, onOpen }: { node: TreeNode; byId: Map<string, FamilyMember>; onOpen: (m: FamilyMember) => void }) {
  return (
    <li>
      {node.members.length === 0 && <span className="tree-dot" aria-hidden />}
      <div className="couple">
        {node.members.map((id, i) => {
          const m = byId.get(id);
          if (!m) return null;
          return (
            <span key={id} style={{ display: "contents" }}>
              {i > 0 && (
                <span className="couple-heart" aria-hidden>
                  ♥
                </span>
              )}
              <Person m={m} onOpen={onOpen} />
            </span>
          );
        })}
      </div>
      {node.children && node.children.length > 0 && (
        <ul>
          {/* tree layout is LTR; reverse so the first child sits on the right (RTL reading order) */}
          {[...node.children].reverse().map((c, i) => (
            <TreeBranch key={i} node={c} byId={byId} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </li>
  );
}

function MemberSheet({ m, onClose }: { m: FamilyMember; onClose: () => void }) {
  const site = useSiteContent();
  return (
    <Modal label={`${m.name}, ${m.relation}`} onClose={onClose}>
      <h2>{m.name}</h2>
      <p style={{ margin: "0 0 0", paddingInlineStart: 50, color: "var(--ink-soft)" }}>{m.relation}</p>

      {m.honoree ? (
        <p className="letter">{site.fullName}. כל הסיפורים באתר הזה הם עליו.</p>
      ) : m.letter ? (
        <p className="letter">{m.letter}</p>
      ) : (
        <div className="letter" style={{ background: "transparent", borderStyle: "dashed" }}>
          {m.name} עוד מחפש את המילים. כשיהיו, הן יופיעו כאן.
        </div>
      )}

      {m.photoUrl && (
        <figure style={{ margin: "16px 0 0" }}>
          <div className="mem polaroid" style={{ transform: "rotate(1.5deg)" }}>
            <Tape tone="sage" />
            <div className="photo-ph" style={{ marginBottom: 8 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.photoUrl} alt={m.photoCaption || `תמונה של ${m.name}`} loading="lazy" />
            </div>
            {m.photoCaption && (
              <figcaption className="hand" style={{ fontSize: 20, textAlign: "center" }}>
                {m.photoCaption}
              </figcaption>
            )}
          </div>
        </figure>
      )}
    </Modal>
  );
}

export function Family({ members, tree }: { members: FamilyMember[]; tree: TreeNode | null }) {
  const site = useSiteContent();
  const [view, setView] = useState<View>("cards"); // mobile-first default
  const [open, setOpen] = useState<FamilyMember | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);

  // default to the tree on wide screens only
  useEffect(() => {
    if (window.matchMedia("(min-width: 900px)").matches) setView("tree");
  }, []);

  // fit the wide tree to the container (min 60%), then centre any remaining overflow
  useEffect(() => {
    const el = scrollRef.current;
    const tree = treeRef.current;
    if (view !== "tree" || !el || !tree) return;
    const fit = () => {
      tree.style.zoom = "1";
      const z = Math.max(0.6, Math.min(1, (el.clientWidth - 16) / tree.scrollWidth));
      tree.style.zoom = String(z);
      el.scrollLeft = -(el.scrollWidth - el.clientWidth) / 2;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [view]);

  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const written = members.filter((m) => m.letter && !m.honoree);
  const pending = members.filter((m) => !m.letter && !m.honoree);

  return (
    <section id="family" className="section">
      <div className="container">
        <div className="fam-tools">
          <div>
            <h2 className="section-title">המשפחה</h2>
            <p className="section-sub" style={{ margin: 0 }}>
              לחצו על כל אחד כדי לקרוא את המכתב שלו או לראות תמונה ששיתף.
            </p>
          </div>
          <div className="toggle" role="group" aria-label="תצוגת משפחה">
            <button aria-pressed={view === "tree"} onClick={() => setView("tree")}>
              עץ משפחה
            </button>
            <button aria-pressed={view === "cards"} onClick={() => setView("cards")}>
              כרטיסים
            </button>
          </div>
        </div>

        {members.length === 0 ? (
          <p className="section-sub">בני המשפחה יתווספו כאן בקרוב.</p>
        ) : view === "tree" && tree ? (
          <div className="tree-scroll" ref={scrollRef} tabIndex={0} aria-label="עץ המשפחה, ניתן לגלול הצידה">
            <div className="tree" ref={treeRef}>
              <ul>
                <TreeBranch node={tree} byId={byId} onOpen={setOpen} />
              </ul>
            </div>
          </div>
        ) : (
          <>
            <div className="fam-cards">
              {written.map((m, i) => (
                <button key={m.id} className="fam-card" onClick={() => setOpen(m)} style={{ transform: `rotate(${i % 2 ? 1.2 : -1.2}deg)` }}>
                  <Tape tone={i % 2 ? "sage" : "rose"} />
                  <span className="row">
                    <Avatar m={m} />
                    <span>
                      <h3>{m.name}</h3>
                      <span style={{ color: "var(--ink-soft)", fontSize: 14 }}>{m.relation}</span>
                    </span>
                  </span>
                  <p>{m.letter}</p>
                </button>
              ))}
            </div>

            {pending.length > 0 && (
              <div className="shared-note">
                <Tape tone="mustard" />
                <h3>{site.familyMessageTitle}</h3>
                <p style={{ margin: 0 }}>{site.familyMessage}</p>
                <div className="pending-names">
                  {pending.map((m) => (
                    <span key={m.id}>
                      {m.name} · {m.relation}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {view === "tree" && pending.length > 0 && (
          <p style={{ textAlign: "center", color: "var(--ink-soft)", marginTop: 8 }}>
            <span aria-hidden style={{ color: "var(--terracotta)", marginInlineEnd: 6 }}>
              ♥
            </span>
            מי שמסומן &quot;בדרך&quot; עוד כותב את המילים שלו
          </p>
        )}
      </div>

      <AnimatePresence>{open && <MemberSheet m={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}
