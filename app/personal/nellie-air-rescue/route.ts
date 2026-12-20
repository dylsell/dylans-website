import { readFile } from "node:fs/promises";
import path from "node:path";
import { type NextRequest, NextResponse } from "next/server";
import {
  PERSONAL_AUTH_COOKIE,
  verifyPersonalSessionToken,
} from "../../../lib/personalAuth";

export const dynamic = "force-dynamic";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

export async function GET(request: NextRequest) {
  // Keep the session check here as well as in the shared /personal proxy.
  const token = request.cookies.get(PERSONAL_AUTH_COOKIE)?.value;
  if (!(await verifyPersonalSessionToken(token, process.env.PERSONAL_PASSWORD))) {
    const login = new URL("/personal", request.url);
    login.searchParams.set("next", "/personal/nellie-air-rescue");
    return NextResponse.redirect(login, { headers: privateHeaders });
  }

  // A standalone document preserves the game's own styles, sound and print layout.
  const html = await readFile(
    path.join(process.cwd(), "app/personal/nellie-air-rescue/game.html"),
    "utf8",
  );
  return new Response(html, {
    headers: { ...privateHeaders, "Content-Type": "text/html; charset=utf-8" },
  });
}
