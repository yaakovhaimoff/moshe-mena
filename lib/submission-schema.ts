import { z } from "zod";
import { kindOfPath, MAX_FILES } from "./media";

const base = z.object({
  name: z.string().trim().max(80),
  relationship: z.string().trim().max(80), // optional
  isAnonymous: z.boolean(),
  type: z.enum(["story", "message", "photo", "media"]),
  title: z.string().trim().max(100),
  body: z.string().trim().max(5000),
});

/**
 * Shared by the form and the server route. `kinds` = the kind of each attached file, in order.
 * Rules: story/message need text; photo needs at least one image; media needs at least one audio/video.
 */
export function checkSubmission(input: unknown, kinds: ("image" | "audio" | "video")[]) {
  return base
    .superRefine((v, ctx) => {
      const bad = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
      if (!v.isAnonymous && !v.name) bad("name", "הוסיפו שם, או סמנו שיתוף אנונימי");
      if ((v.type === "story" || v.type === "message") && !v.body)
        bad("body", v.type === "story" ? "כתבו את הסיפור, אפילו בקצרה" : "כתבו את ההודעה");
      if (kinds.length > MAX_FILES) bad("files", `אפשר להוסיף עד ${MAX_FILES} קבצים`);
      if (v.type === "photo" && !(kinds.length > 0 && kinds.every((k) => k === "image")))
        bad("files", "הוסיפו לפחות תמונה אחת");
      if (v.type === "media" && !(kinds.length > 0 && kinds.every((k) => k !== "image")))
        bad("files", "הוסיפו קובץ שמע או וידאו");
    })
    .safeParse(input);
}

export const kindsOfPaths = (paths: string[]) => paths.map(kindOfPath);
