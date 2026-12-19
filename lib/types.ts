export type MemoryStatus = "pending" | "published" | "hidden";
export type MemoryType = "story" | "message" | "photo" | "media";

export const TYPE_LABEL: Record<MemoryType, string> = {
  story: "סיפור",
  message: "שיחה/הודעה",
  photo: "תמונה",
  media: "וידאו/קול",
};

export type Memory = {
  id: string;
  status: MemoryStatus;
  type: MemoryType;
  title?: string;
  body: string;
  bodyOriginal?: string;
  authorName?: string;
  relationship: string;
  isAnonymous: boolean;
  /** mock only: tint used for the illustrated photo placeholder */
  mediaTint?: string;
  mediaKind?: "image" | "audio" | "video";
  tags: string[];
  era?: string;
  pinned: boolean;
  createdAt: string;
};

export type FamilyMember = {
  id: string;
  name: string;
  relation: string;
  letter?: string;
  /** the person being remembered: never shown as "pending" */
  honoree?: boolean;
  /** emoji-free illustrated avatar colour */
  tint: string;
  /** set when the member shared a photo caption */
  photoCaption?: string;
};

/** Couple-based tree node: renders a couple + their children. */
export type TreeNode = {
  members: string[]; // FamilyMember ids (1 or 2); empty = connector dot
  children?: TreeNode[];
};

export type SubmissionInput = {
  name: string;
  relationship: string;
  isAnonymous: boolean;
  type: MemoryType;
  title: string;
  body: string;
  file?: File | null;
};
