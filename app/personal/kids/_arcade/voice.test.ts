import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { ArcadeVoice, prepareVoice } from "./voice";

function harness(t: TestContext) {
  function install(name: string, value: unknown) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else Reflect.deleteProperty(globalThis, name);
    });
  }

  const requests: { url: string; text: string; respond: (r: Response) => void }[] = [];
  const played: number[] = [];
  const spoken: string[] = [];
  const stopped: number[] = [];
  const timers = new Map<number, { fire: () => void; delay: number }>();
  let timer = 0;
  let cancelled = 0;
  const doc = { hidden: false };
  install("document", doc);
  install(
    "SpeechSynthesisUtterance",
    class {
      constructor(public text: string) {}
    },
  );
  install("window", {
    speechSynthesis: {
      getVoices: () => [],
      resume() {},
      speak: ({ text }: SpeechSynthesisUtterance) => spoken.push(text),
      cancel: () => cancelled++,
    },
    setTimeout(fire: () => void, delay: number) {
      timers.set(++timer, { fire, delay });
      return timer;
    },
    clearTimeout: (id: number) => timers.delete(id),
  });
  install(
    "fetch",
    (url: string, init: RequestInit) =>
      new Promise<Response>((respond) => {
        requests.push({ url, text: JSON.parse(String(init.body)).text, respond });
      }),
  );

  const context = {
    state: "running",
    destination: {},
    async decodeAudioData(data: ArrayBuffer) {
      // Browsers detach the input on decode. Tag each response by its first byte.
      return new Uint8Array(structuredClone(data, { transfer: [data] }))[0];
    },
    createBufferSource: () => ({
      buffer: 0,
      connect() {},
      disconnect() {},
      start() {
        played.push(this.buffer);
      },
      stop() {
        stopped.push(this.buffer);
      },
    }),
  } as unknown as AudioContext;

  function reply(index: number, byte: number) {
    requests[index].respond(new Response(Uint8Array.of(byte), { headers: { "Content-Type": "audio/mpeg" } }));
  }
  return {
    voice: new ArcadeVoice(),
    context,
    doc,
    requests,
    timers,
    reply,
    played,
    stopped,
    spoken,
    cancelled: () => cancelled,
  };
}

test("successful speech plays once and reuses the downloaded clip across games", async (t) => {
  const h = harness(t);
  const first = h.voice.say("Jump!", h.context, "forest-run");
  assert.equal(h.requests[0].url, "/api/speak");
  assert.equal(h.requests[0].text, "Jump!");
  h.reply(0, 7);
  await first;
  h.voice.hush();
  assert.deepEqual(h.stopped, [7]);
  await new ArcadeVoice().say("Jump!", h.context, "pizza-dash");
  assert.equal(h.requests.length, 1);
  assert.deepEqual(h.played, [7, 7]);
  assert.deepEqual(h.spoken, []);
  assert.equal(h.timers.size, 0);
});

test("hush on mute or pause invalidates a pending cue and its deadline", async (t) => {
  const h = harness(t);
  const pending = h.voice.say("Slide!", h.context);
  h.voice.hush();
  assert.equal(h.timers.size, 0);
  h.reply(0, 1);
  await pending;
  assert.deepEqual(h.played, []);
  assert.deepEqual(h.spoken, []);
});

test("a slower first response cannot interrupt the newer cue", async (t) => {
  const h = harness(t);
  const first = h.voice.say("One!", h.context);
  const second = h.voice.say("Two!", h.context);
  h.reply(1, 2);
  await second;
  h.reply(0, 1);
  await first;
  assert.deepEqual(h.played, [2]);
  assert.deepEqual(h.stopped, []);
  assert.deepEqual(h.spoken, []);
  assert.equal(h.timers.size, 0);
});

test("a late direction falls back once and its eventual audio is only cached", async (t) => {
  const h = harness(t);
  const pending = h.voice.say("Left!", h.context, "pizza-dash");
  const [deadline] = h.timers.values();
  assert.equal(deadline.delay, 150);
  deadline.fire();
  assert.deepEqual(h.spoken, ["Left!"]);
  h.reply(0, 9);
  await pending;
  assert.deepEqual(h.played, []);
  assert.deepEqual(h.spoken, ["Left!"]);
  await h.voice.say("Left!", h.context, "pizza-dash");
  assert.equal(h.cancelled(), 1);
  assert.equal(h.requests.length, 1);
  assert.deepEqual(h.played, [9]);
  assert.deepEqual(h.spoken, ["Left!"]);
});

test("muted or hidden games skip warmups and hidden responses stay silent", async (t) => {
  const h = harness(t);
  prepareVoice("hockey", () => false);
  const line = h.voice.say("Right!", h.context);
  h.doc.hidden = true;
  prepareVoice("hockey", () => true);
  assert.equal(h.requests.length, 1);
  h.reply(0, 2);
  await line;
  h.voice.hush();
  assert.deepEqual(h.played, []);
  assert.deepEqual(h.spoken, []);
});

test("the visible menu prompt downloads once and a quick tap waits for that same clip", async (t) => {
  const h = harness(t);
  const prompt = "Move your gloves to catch the ball. Six saves win the cup!";
  h.voice.prepareInstruction(prompt);
  assert.deepEqual(h.played, []);
  assert.equal(h.requests.length, 1);
  const first = h.voice.say(prompt, h.context, "soccer");
  assert.equal(h.requests.length, 1);
  assert.equal([...h.timers.values()][0].delay, 3800);
  h.reply(0, 11);
  await first;
  assert.deepEqual(h.played, [11]);
  assert.deepEqual(h.spoken, []);
  const direction = h.voice.say("High left", h.context, "soccer");
  assert.equal([...h.timers.values()][0].delay, 150);
  h.reply(1, 12);
  await direction;
  assert.deepEqual(h.played, [11, 12]);
});

test("hidden menus do not load instructions and a newer cue cancels slow help", async (t) => {
  const h = harness(t);
  const prompt = "Find the letter and pop its bubble!";
  h.doc.hidden = true;
  h.voice.prepareInstruction(prompt);
  assert.equal(h.requests.length, 0);
  h.doc.hidden = false;
  h.voice.prepareInstruction(prompt);
  const help = h.voice.say(prompt, h.context, "alphabet");
  const cue = h.voice.say("Find the letter A!", h.context, "alphabet");
  h.reply(1, 14);
  h.reply(0, 13);
  await Promise.all([help, cue]);
  assert.deepEqual(h.played, [14]);
  assert.deepEqual(h.spoken, []);
});

test("a provider outage uses device speech and backs off subsequent requests", async (t) => {
  const h = harness(t);
  // Keep the module's cooldown in the past once the test clock is restored.
  t.mock.method(Date, "now", () => 1000);
  const line = h.voice.say("How many paws?", h.context);
  h.requests[0].respond(new Response(null, { status: 503 }));
  await line;
  await h.voice.say("Tap flag 2!", h.context);
  assert.equal(h.requests.length, 1);
  assert.deepEqual(h.spoken, ["How many paws?", "Tap flag 2!"]);
  assert.deepEqual(h.played, []);
  assert.equal(h.timers.size, 0);
});
