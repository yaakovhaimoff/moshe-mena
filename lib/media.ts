export const MEDIA_ACCEPT = {
  image: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic"],
  audio: ["audio/mpeg", "audio/mp4", "audio/aac", "audio/wav", "audio/webm", "audio/ogg"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
} as const;

export const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/heic": "heic",
  "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac", "audio/wav": "wav", "audio/webm": "weba", "audio/ogg": "ogg",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
};

export function kindOf(contentType: string): "image" | "audio" | "video" | null {
  if (contentType.startsWith("image/")) return "image";
  if (contentType.startsWith("audio/")) return "audio";
  if (contentType.startsWith("video/")) return "video";
  return null;
}

const AUDIO_EXT = ["mp3", "m4a", "aac", "wav", "weba", "ogg"];
const VIDEO_EXT = ["mp4", "webm", "mov"];

/** Kind of a stored file, from its extension (paths are always written as <uuid>.<ext>). */
export function kindOfPath(path: string): "image" | "audio" | "video" {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  if (AUDIO_EXT.includes(ext)) return "audio";
  if (VIDEO_EXT.includes(ext)) return "video";
  return "image";
}

export const MAX_FILES = 10;

export const MAX_BYTES = { image: 10 * 1024 * 1024, audio: 50 * 1024 * 1024, video: 50 * 1024 * 1024 } as const;

/** Public URL of a file in the `published` bucket. */
export function publicUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/published/${path}`;
}
