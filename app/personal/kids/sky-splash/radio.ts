import { commands, type Command } from "./flight";

type Result = { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: () => void;
  onend: () => void;
  onerror: (event: { error: string }) => void;
  onresult: (event: Result) => void;
  start(): void;
  abort(): void;
}
type Engine = new () => Recognition;
export function listen(status: (s: string) => void, send: (c: Command) => void) {
  const browser = window as Window & { SpeechRecognition?: Engine; webkitSpeechRecognition?: Engine };
  const Engine = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  if (!Engine) {
    status("Try Chrome for voice or tap the buttons.");
    return;
  }
  const mic = new Engine();
  mic.lang = "en-US";
  mic.continuous = true;
  mic.interimResults = true;
  let active = true,
    timer = 0,
    failures = 0;
  const stop = () => {
    active = false;
    clearTimeout(timer);
    mic.abort();
  };
  function fail(message: string) {
    stop();
    status(message);
  }
  // Interim transcripts often repeat the same words on every update.
  const handled = new Map<number, number>();
  mic.onresult = (e) => {
    if (!active) return;
    failures = 0;
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const result = e.results[i];
      const actions = commands(result[0].transcript);
      if (!result.isFinal && actions.at(-1) === "Go") actions.pop();
      const count = handled.get(i) ?? 0;
      actions.slice(count).forEach(send);
      if (result.isFinal) handled.delete(i);
      else handled.set(i, Math.max(count, actions.length));
    }
  };
  mic.onerror = ({ error }) => {
    if (!active || error === "no-speech") return;
    fail(
      error.includes("allowed")
        ? "Allow microphone access, then try again."
        : error === "audio-capture"
          ? "Check your headset mic."
          : "Voice unavailable. Check your connection or tap to fly.",
    );
  };
  mic.onstart = () => {
    if (active) status("Listening");
  };
  function start() {
    handled.clear();
    status("Connecting…");
    try {
      mic.start();
    } catch {
      fail("Mic unavailable. Tap to fly.");
    }
  }
  mic.onend = () => {
    if (!active) return;
    if (++failures > 5) return fail("Mic resting. Tap to listen again.");
    timer = window.setTimeout(start, 300);
  };
  start();
  return stop;
}
