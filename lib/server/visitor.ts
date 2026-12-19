import "server-only";
import { createHash } from "node:crypto";

/**
 * Anonymous, salted hash of the visitor's IP. Stored on each memory (never shown publicly) so a
 * spammer can be recognised and removed. There is intentionally NO rate limit: nothing is public
 * until the family approves it.
 */
export function clientHash(req: Request): string {
  // Cloudflare sets cf-connecting-ip to the real visitor; other hosts use x-forwarded-for
  const ip = (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown").split(",")[0].trim();
  return createHash("sha256").update(`${process.env.RATE_LIMIT_SALT ?? ""}:${ip}`).digest("hex");
}
