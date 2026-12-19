"use client";

import { useCallback, useEffect, useState } from "react";
import { kindOfPath, publicUrl } from "@/lib/media";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { FamilyMember, Memory, MemoryType, TreeNode } from "@/lib/types";

/* ---------------------------------------------------------------- memories */

type MemoryRow = {
  id: string; status?: Memory["status"]; type: MemoryType; title: string | null; body: string; body_original?: string | null;
  author_name: string | null; relationship: string; is_anonymous: boolean; media_paths: string[] | null; tags: string[] | null; era: string | null; pinned: boolean; created_at: string;
};

export function mapMemory(r: MemoryRow): Memory {
  const published = r.status === undefined || r.status === "published";
  return {
    id: r.id,
    status: r.status ?? "published",
    type: r.type,
    title: r.title ?? undefined,
    body: r.body,
    bodyOriginal: r.body_original ?? undefined,
    authorName: r.author_name ?? undefined,
    relationship: r.relationship,
    isAnonymous: r.is_anonymous,
    media: (r.media_paths ?? []).map((path) => ({ path, kind: kindOfPath(path), url: published ? publicUrl(path) : undefined })),
    tags: r.tags ?? [],
    era: r.era ?? undefined,
    pinned: r.pinned,
    createdAt: r.created_at.slice(0, 10),
  };
}

/** Published memories, as a visitor sees them (anonymous names already blanked by the database view). */
export function usePublicMemories() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    supabaseBrowser()
      .from("public_memories")
      .select("*")
      .then(({ data }) => {
        if (!alive) return;
        setMemories((data ?? []).map((r) => mapMemory(r as MemoryRow)));
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  return { memories, loading };
}

/* ---------------------------------------------------------------- family */

type FamilyRow = {
  id: string; name: string; relation_label: string; letter: string | null; photo_path: string | null; photo_caption: string | null;
  honoree: boolean; tint: string; parent_id: string | null; partner_of: string | null; sort_order: number;
};

export function mapFamily(r: FamilyRow): FamilyMember {
  return {
    id: r.id, name: r.name, relation: r.relation_label, letter: r.letter ?? undefined, honoree: r.honoree, tint: r.tint,
    photoCaption: r.photo_caption ?? undefined, photoPath: r.photo_path ?? undefined, photoUrl: publicUrl(r.photo_path),
    parentId: r.parent_id, partnerOf: r.partner_of, sortOrder: r.sort_order,
  };
}

/**
 * Rows -> couple tree. A "primary" is a member with no partner_of; their partner(s) sit beside them,
 * their children are members whose parent_id points at them. Primaries with no parent are siblings
 * of the first generation and hang off an unlabeled connector dot.
 */
export function buildTree(members: FamilyMember[]): TreeNode | null {
  if (members.length === 0) return null;
  const bySort = (a: FamilyMember, b: FamilyMember) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  const partnersOf = (id: string) => members.filter((m) => m.partnerOf === id).sort(bySort);
  const childrenOf = (id: string) => members.filter((m) => m.parentId === id && !m.partnerOf).sort(bySort);
  const node = (m: FamilyMember): TreeNode => {
    const kids = childrenOf(m.id);
    return { members: [m.id, ...partnersOf(m.id).map((p) => p.id)], children: kids.length ? kids.map(node) : undefined };
  };
  const roots = members.filter((m) => !m.parentId && !m.partnerOf).sort(bySort);
  if (roots.length === 1) return node(roots[0]);
  return { members: [], children: roots.map(node) };
}

export function useFamily() {
  const [state, setState] = useState<{ members: FamilyMember[]; tree: TreeNode | null; loading: boolean }>({ members: [], tree: null, loading: true });
  useEffect(() => {
    let alive = true;
    supabaseBrowser()
      .from("family_members")
      .select("*")
      .order("sort_order")
      .then(({ data }) => {
        if (!alive) return;
        const members = (data ?? []).map((r) => mapFamily(r as FamilyRow));
        setState({ members, tree: buildTree(members), loading: false });
      });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

/** Admin: reload helper for lists that change after edits. */
export function useReload() {
  const [n, setN] = useState(0);
  return [n, useCallback(() => setN((x) => x + 1), [])] as const;
}
