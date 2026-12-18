import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { recording } from "./openai";
import { createPersonalSessionToken } from "../../../lib/personalAuth";

test("only a family session can request approved arcade lines and repeated requests share one clip", async (t) => {
  const prev = process.env;
  process.env = {
    ...prev,
    PERSONAL_PASSWORD: "local-test",
    OPENAI_API_KEY: "test-only",
    ARCADE_SPEECH_MODE: "",
  };
  t.after(() => {
    process.env = prev;
  });
  t.mock.method(Date, "now", () => Date.UTC(2026, 11, 17));
  const cookie = "personal_auth=" + (await createPersonalSessionToken("local-test"));
  const post = (text: string, auth = cookie, site = "same-origin") =>
    POST(
      new NextRequest("https://test.invalid/api/speak", {
        method: "POST",
        headers: { cookie: auth, "Content-Type": "application/json", "Sec-Fetch-Site": site },
        body: JSON.stringify({ text }),
      }),
    );
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    calls++;
    assert.equal(url, "https://api.openai.com/v1/audio/speech");
    const { input, voice, model } = JSON.parse(options.body as string);
    assert.equal(voice, "nova");
    assert.equal(model, "tts-1");
    if (input === "Right!") return new Response("provider error", { status: 500 });
    assert.equal(input, "Left!");
    return new Response("fixture", { headers: { "Content-Type": "audio/mpeg" } });
  });
  assert.equal((await post("Left!", "")).status, 401);
  assert.equal((await post("Left!", cookie, "cross-site")).status, 403);
  assert.equal((await post("An arbitrary unapproved line")).status, 400);
  assert.equal((await post("x".repeat(1100))).status, 400);
  assert.equal(calls, 0);
  for (const result of await Promise.all([post("Left!"), post("Left!")])) {
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("Content-Type"), "audio/mpeg");
    assert.equal(result.headers.get("Cache-Control"), "private, no-store");
    assert.equal(await result.text(), "fixture");
  }
  assert.equal((await post("Left!")).status, 200);
  assert.equal(calls, 1);
  assert.equal((await post("Left!", "personal_auth=invalid")).status, 401);
  const error = await post("Right!");
  assert.equal(error.status, 503);
  assert.equal(error.headers.get("X-Voice-Error"), "openai-unavailable");
  assert.equal(await error.text(), "");
  assert.equal(calls, 2);
});

test("Realtime accepts only complete scripted audio and produces mono 24 kHz WAV", () => {
  const samples = Buffer.from([5, 1, 4, 3]);
  function clip() {
    const next = recording("One!");
    next({ type: "audio-delta", delta: samples.toString("base64") });
    return next;
  }
  const done = { type: "response-done", status: "completed" };
  const ok = clip();
  ok({ type: "audio-transcript-done", transcript: "1." });
  const wav = ok(done)!;
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.readUInt32LE(24), 24000);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.deepEqual(wav.subarray(44), samples);
  const multiple = clip();
  multiple({ type: "audio-transcript-done", transcript: "Other words." });
  assert.throws(() => multiple({ type: "audio-transcript-done", transcript: "One." }));
  const mixed = recording("One!");
  mixed({ type: "audio-delta", delta: samples.toString("base64"), itemId: "one" });
  assert.throws(() => mixed({ type: "audio-transcript-done", itemId: "two", transcript: "One." }));
  const wrong = clip();
  wrong({ type: "audio-transcript-done", transcript: "One! Extra words" });
  assert.throws(() => wrong(done));
  assert.throws(() => clip()(done));
  assert.throws(() => clip()({ type: "error" }));
  const interrupted = clip();
  interrupted({ type: "audio-transcript-delta", delta: "One!" });
  assert.throws(() => interrupted({ ...done, status: "cancelled" }));
});
