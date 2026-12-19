import { checkSubmission } from "./submission-schema";
import { kindOf } from "./media";
import { supabaseBrowser } from "./supabase/browser";
import type { SubmissionInput } from "./types";

/** Validates the form: the first problem found, or the cleaned values. */
export function validateSubmission(input: Omit<SubmissionInput, "files"> & { files: File[] }) {
  const { files, ...rest } = input;
  const r = checkSubmission(rest, files.map((f) => kindOf(f.type) ?? "image"));
  return r.success ? { ok: true as const, data: r.data } : { ok: false as const, error: r.error.issues[0]?.message ?? "משהו חסר בטופס" };
}

async function errorOf(r: Response, fallback: string) {
  return ((await r.json().catch(() => ({}))) as { error?: string }).error ?? fallback;
}

/**
 * 1) each file: ask the server for a one-time signed URL and upload straight to the private `pending` bucket
 * 2) save the memory as `pending`. It only appears on the site after the family approves it.
 */
export async function submitMemory(input: SubmissionInput & { website?: string }): Promise<void> {
  const mediaPaths: string[] = [];
  for (const file of input.files) {
    const r = await fetch("/api/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentType: file.type, size: file.size }),
    });
    if (!r.ok) throw new Error(await errorOf(r, "לא הצלחנו להכין את ההעלאה"));
    const { path, token } = (await r.json()) as { path: string; token: string };
    const { error } = await supabaseBrowser().storage.from("pending").uploadToSignedUrl(path, token, file);
    if (error) throw new Error("העלאת הקובץ נכשלה. נסו שוב.");
    mediaPaths.push(path);
  }

  const r = await fetch("/api/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: input.name, relationship: input.relationship, isAnonymous: input.isAnonymous, type: input.type,
      title: input.title, body: input.body, mediaPaths, website: input.website ?? "",
    }),
  });
  if (!r.ok) throw new Error(await errorOf(r, "לא הצלחנו לשמור. נסו שוב."));
}
