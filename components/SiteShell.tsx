"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Board } from "@/components/board/Board";
import { Family } from "@/components/family/Family";
import { Hero } from "@/components/Hero";
import { SubmitModal } from "@/components/submit/SubmitModal";
import { useSiteContent } from "@/lib/content";
import { useFamily, usePublicMemories } from "@/lib/data";

const LINKS = [
  { href: "#story", id: "story", label: "הסיפור" },
  { href: "#board", id: "board", label: "לוח הזיכרונות" },
  { href: "#family", id: "family", label: "המשפחה" },
];

export function SiteShell() {
  const site = useSiteContent();
  const { memories, loading } = usePublicMemories();
  const family = useFamily();
  const [adding, setAdding] = useState(false);
  const [active, setActive] = useState("story");

  useEffect(() => {
    const els = LINKS.map((l) => document.getElementById(l.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (vis) setActive(vis.target.id);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.2, 0.5] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <>
      <header className="nav">
        <div className="container nav-inner">
          <a href="#story" className="nav-brand">
            {site.fullName}
          </a>
          <nav className="nav-links" aria-label="ניווט ראשי">
            {LINKS.map((l) => (
              <a key={l.id} href={l.href} className="nav-link" aria-current={active === l.id}>
                {l.label}
              </a>
            ))}
          </nav>
          <button className="btn btn-primary" onClick={() => setAdding(true)} style={{ minHeight: 42 }}>
            הוסף זיכרון
          </button>
        </div>
      </header>

      <main>
        <Hero />
        <Board memories={memories} loading={loading} onAdd={() => setAdding(true)} />
        <Family members={family.members} tree={family.tree} />
      </main>

      <footer className="footer">
        <div className="container">
          <p className="hand" style={{ fontSize: 24, margin: "0 0 4px" }}>
            {site.fullName}, זכרו לברכה
          </p>
          <p style={{ margin: 0 }}>נבנה באהבה על ידי המשפחה</p>
        </div>
      </footer>

      <span className="badge-mock">תצוגה מקדימה · נתוני דוגמה</span>

      <AnimatePresence>{adding && <SubmitModal onClose={() => setAdding(false)} />}</AnimatePresence>
    </>
  );
}
