"use client";

import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { supabaseBrowser } from "@/lib/supabase/browser";

export type StickerTone = "terracotta" | "sage" | "mustard";

/** Everything on the page that the family can edit from /admin. */
export type SiteContent = {
  fullName: string;
  tagline: string;
  bio: string[];
  quote: string;
  stickers: { text: string; tone: StickerTone }[];
  /** storage paths of the portrait photos in the public bucket, in swipe order ([] = illustrated placeholder) */
  portraitPaths: string[];
  familyMessageTitle: string;
  familyMessage: string;
};

export const defaultContent: SiteContent = {
  fullName: site.fullName,
  tagline: site.tagline,
  bio: [...site.bio],
  quote: site.quote ?? "",
  stickers: site.stickers.map((s) => ({ text: s.text, tone: s.tone })),
  portraitPaths: [],
  familyMessageTitle: site.familyMessageTitle,
  familyMessage: site.familyMessage,
};

/** Reads the saved content row and lays it over the code defaults. */
export async function loadContent(): Promise<SiteContent> {
  const { data } = await supabaseBrowser().from("site_content").select("content").eq("id", 1).single();
  const saved = (data?.content as (Partial<SiteContent> & { portraitPath?: string }) | undefined) ?? {};
  const { portraitPath: legacy, ...rest } = saved; // older saves stored a single `portraitPath`
  const portraitPaths = rest.portraitPaths ?? (legacy ? [legacy] : []);
  return { ...defaultContent, ...rest, portraitPaths };
}

/** Admin only: the database rules reject this for anyone who isn't a signed-in admin. */
export async function saveContent(c: SiteContent): Promise<string | null> {
  const sb = supabaseBrowser();
  const { data: u } = await sb.auth.getUser();
  const { error, data } = await sb
    .from("site_content")
    .update({ content: c, updated_at: new Date().toISOString(), updated_by: u.user?.email ?? null })
    .eq("id", 1)
    .select("id");
  if (error) return error.message;
  if (!data?.length) return "אין הרשאה לשמור";
  return null;
}

export async function resetContent(): Promise<string | null> {
  const { error } = await supabaseBrowser().from("site_content").update({ content: {}, updated_at: new Date().toISOString() }).eq("id", 1);
  return error?.message ?? null;
}

/** Code defaults on the server and first paint, the saved content right after. */
export function useSiteContent(): SiteContent {
  const [content, setContent] = useState<SiteContent>(defaultContent);
  useEffect(() => {
    let alive = true;
    loadContent().then((c) => alive && setContent(c));
    return () => {
      alive = false;
    };
  }, []);
  return content;
}
