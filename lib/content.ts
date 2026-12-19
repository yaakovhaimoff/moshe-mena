"use client";

import { useEffect, useState } from "react";
import { site } from "@/content/site";

export type StickerTone = "terracotta" | "sage" | "mustard";

/** Everything on the page that the family can edit from /admin. */
export type SiteContent = {
  fullName: string;
  tagline: string;
  bio: string[];
  quote: string;
  stickers: { text: string; tone: StickerTone }[];
  portraitUrl: string;
  familyMessageTitle: string;
  familyMessage: string;
};

export const defaultContent: SiteContent = {
  fullName: site.fullName,
  tagline: site.tagline,
  bio: [...site.bio],
  quote: site.quote ?? "",
  stickers: site.stickers.map((s) => ({ text: s.text, tone: s.tone })),
  portraitUrl: site.portraitUrl ?? "",
  familyMessageTitle: site.familyMessageTitle,
  familyMessage: site.familyMessage,
};

/**
 * STORAGE LAYER. Right now this is the browser's localStorage so the editor
 * works before the backend exists. When Supabase is wired in, only these three
 * functions change (read/write a `site_content` row); nothing else does.
 */
const KEY = "moshe-site-content-v1";
const EVENT = "site-content-changed";

export function loadContent(): SiteContent {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaultContent, ...JSON.parse(raw) };
  } catch {
    /* private mode / corrupt value: fall back to defaults */
  }
  return defaultContent;
}

export function saveContent(c: SiteContent) {
  localStorage.setItem(KEY, JSON.stringify(c));
  window.dispatchEvent(new Event(EVENT));
}

export function resetContent() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

/** Defaults on the server and first render, saved edits right after hydration. */
export function useSiteContent(): SiteContent {
  const [content, setContent] = useState<SiteContent>(defaultContent);
  useEffect(() => {
    const sync = () => setContent(loadContent());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);
  return content;
}
