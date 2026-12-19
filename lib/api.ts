import { z } from "zod";
import type { SubmissionInput } from "./types";

export const submissionSchema = z
  .object({
    name: z.string().trim().max(80),
    relationship: z.string().trim().min(1, "ספרו לנו איך הכרתם אותו").max(80),
    isAnonymous: z.boolean(),
    type: z.enum(["story", "message", "photo", "media"]),
    title: z.string().trim().max(100),
    body: z.string().trim().min(1, "כתבו כמה מילים, אפילו קצרות").max(5000),
  })
  .refine((v) => v.isAnonymous || v.name.length > 0, {
    path: ["name"],
    message: "הוסיפו שם, או סמנו שיתוף אנונימי",
  });

/**
 * MOCK. Will be replaced by: POST /api/submit (validate → rate-limit → insert
 * `pending` row) and a signed-URL upload to the private Supabase bucket.
 */
export async function submitMemory(input: SubmissionInput): Promise<{ ok: true; status: "pending" }> {
  await new Promise((r) => setTimeout(r, 700));
  console.info("[mock submit → status: pending]", { ...input, file: input.file?.name });
  return { ok: true, status: "pending" };
}
