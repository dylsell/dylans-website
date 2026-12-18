import type { GameId } from "./catalog";
import { warmups } from "./warmups";

// Share small clips across game changes, without writing family audio to disk.
const clips = new Map<string, ArrayBuffer>();
const pending = new Map<string, Promise<ArrayBuffer | undefined>>();
let retryAfter = 0;

async function download(text: string) {
  try {
    const response = await fetch("/api/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("audio/")) {
      if (response.status !== 400 && response.status !== 422) retryAfter = Date.now() + 30000;
      return;
    }
    const data = await response.arrayBuffer();
    if (data.byteLength) {
      clips.set(text, data);
      if (clips.size > 96) clips.delete(clips.keys().next().value!);
      return data;
    }
  } catch {
    retryAfter = Date.now() + 15000;
  }
}

async function load(text: string) {
  const cached = clips.get(text);
  if (cached) return cached;
  if (Date.now() < retryAfter) return;
  const current = pending.get(text);
  if (current) return current;
  const job = download(text).finally(() => pending.delete(text));
  pending.set(text, job);
  return job;
}

export function prepareVoice(id: GameId | undefined, active: () => boolean) {
  const queue = warmups(id);
  async function next() {
    while (queue.length && active() && !document.hidden) {
      await load(queue.shift()!);
    }
  }
  void next();
  void next();
}

function localSpeech(text: string) {
  try {
    const synth = window.speechSynthesis;
    const line = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices().filter((v) => v.localService && v.lang.startsWith("en"));
    const voice =
      voices.find((v) => v.lang === "en-US" && /Samantha|Ava|Zoe|Jenny/.test(v.name)) ??
      voices.find((v) => v.lang === "en-US") ??
      voices[0];
    if (voice) line.voice = voice;
    line.lang = "en-US";
    line.rate = 0.92;
    line.pitch = 1.05;
    line.volume = 0.9;
    synth.resume();
    synth.speak(line);
  } catch {
    /* All instructions are also visible. */
  }
}

function deadline(text: string, id?: GameId) {
  if (/^(Jump!|Slide!|Left!|Right!|[0-9]+!?)$/.test(text) || id === "soccer") return 150;
  if (id === "hockey" && text.length > 36) return 2700;
  if (id === "animals" || id === "shapes" || id === "counting") return 420;
  return 900;
}

// Each cue owns one playback slot. Even if a cold request eventually finishes,
// it can only populate the cache after a newer line, pause or device fallback.
export class ArcadeVoice {
  private revision = 0;
  private source?: AudioBufferSourceNode;
  private timer?: number;
  private local = false;
  private instruction?: string;

  // A quick tap can share the menu download without delaying in-game cues.
  prepareInstruction(text: string) {
    this.instruction = text;
    if (!document.hidden) void load(text);
  }

  hush() {
    this.revision++;
    window.clearTimeout(this.timer);
    if (this.source) {
      try {
        this.source.stop();
        this.source.disconnect();
      } catch {}
      this.source = undefined;
    }
    if (this.local) {
      try {
        window.speechSynthesis?.cancel();
      } catch {}
      this.local = false;
    }
  }

  async say(text: string, context: AudioContext | undefined, id?: GameId) {
    this.hush();
    const rev = this.revision;
    const current = () => this.revision === rev && !document.hidden;
    const fallback = () => {
      if (!current()) return;
      this.revision++;
      window.clearTimeout(this.timer);
      this.local = true;
      localSpeech(text);
    };
    if (!context) return fallback();
    const menuLine = text === this.instruction || (!id && warmups().includes(text));
    this.timer = window.setTimeout(fallback, menuLine ? 3800 : deadline(text, id));
    try {
      const data = await load(text);
      if (!current()) return;
      if (!data) return fallback();
      // Decoding detaches its input. Preserve the cached copy for the next play.
      const buffer = await context.decodeAudioData(data.slice(0));
      if (!current()) return;
      if (context.state !== "running") return fallback();
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.onended = () => {
        source.disconnect();
        if (this.source === source) this.source = undefined;
      };
      source.start();
      this.source = source;
      window.clearTimeout(this.timer);
    } catch {
      fallback();
    }
  }
}
