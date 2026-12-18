import { NextRequest, NextResponse } from "next/server";
import { PERSONAL_AUTH_COOKIE, verifyPersonalSessionToken } from "../../../lib/personalAuth";
import { isArcadePhrase } from "../../personal/kids/_arcade/phrases";
import { synthesize, voiceFailure, type Clip } from "./openai";

export const runtime = "nodejs";
const clips = new Map<string, Clip>();
const pending = new Map<string, Promise<Clip>>();
let bytes = 0,
  windowStart = 0,
  requests = 0;

function fail(status: number) {
  return new NextResponse(null, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get(PERSONAL_AUTH_COOKIE)?.value;
  if (!(await verifyPersonalSessionToken(token, process.env.PERSONAL_PASSWORD))) return fail(401);
  if (req.headers.get("sec-fetch-site") === "cross-site") return fail(403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415);
  if (Number(req.headers.get("content-length")) > 1024) return fail(413);
  const body = await req.json().catch(() => null);
  const text = body?.text;
  if (typeof text !== "string" || text.length > 300 || !isArcadePhrase(text)) return fail(400);
  let clip = clips.get(text);
  if (!clip) {
    let job = pending.get(text);
    if (!job) {
      // Bound per-worker spend, including prefetches. Hits never use quota.
      if (Date.now() - windowStart >= 60_000) {
        windowStart = Date.now();
        requests = 0;
      }
      if (pending.size >= 6 || requests >= 75) return fail(429);
      requests++;
      job = synthesize(text)
        .then((result) => {
          clips.set(text, result);
          bytes += result.bytes.length;
          while (bytes > 12 * 1024 * 1024 || clips.size > 256) {
            const first = clips.keys().next().value!;
            bytes -= clips.get(first)!.bytes.length;
            clips.delete(first);
          }
          return result;
        })
        .finally(() => pending.delete(text));
      pending.set(text, job);
    }
    try {
      clip = await job;
    } catch (error) {
      // Never log the request, provider headers, or children's lines.
      const reason = voiceFailure(error);
      console.warn("Arcade speech unavailable", reason);
      const response = fail(reason === "script" ? 422 : 503);
      response.headers.set("X-Voice-Error", reason);
      return response;
    }
  }
  return new NextResponse(new Uint8Array(clip.bytes), {
    headers: {
      "Content-Type": clip.type,
      "Cache-Control": "private, no-store",
      "X-Arcade-Voice": clip.model,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
