import type { Model } from "vosk-browser";
import { commands, grammar, type Command } from "./flight";

export type MicState = {
  stage: "off" | "connecting" | "loading" | "ready";
  message?: string;
  inputs?: MediaDeviceInfo[];
  device?: string;
};

export function listen(
  device: string,
  status: (state: MicState) => void,
  send: (c: Command) => void,
  level: (value: number) => void,
  retry: () => void,
) {
  let active = true;
  let model: Model | undefined;
  let stream: MediaStream | undefined;
  let context: AudioContext | undefined;
  let node: AudioWorkletNode | undefined;
  let timeout = 0;
  function stop() {
    if (!active) return;
    active = false;
    clearTimeout(timeout);
    node?.port.close();
    node?.disconnect();
    stream?.getTracks().forEach((track) => track.stop());
    void context?.close();
    model?.terminate();
  }
  function fail(message: string) {
    if (!active) return;
    stop();
    status({ stage: "off", message });
  }
  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode)
      return fail("Open this page in an up-to-date browser to use the mic.");
    status({ stage: "connecting" });
    context = new AudioContext();
    const resume = context.resume();
    const capture = navigator.mediaDevices
      .getUserMedia({
        audio: {
          deviceId: device ? { exact: device } : undefined,
          channelCount: 1,
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true,
        },
      })
      .then((input) => {
        if (!active) input.getTracks().forEach((track) => track.stop());
        else stream = input;
        return input;
      });
    const [input] = await Promise.all([capture, resume]);
    if (!active) return;
    const track = input.getAudioTracks()[0];
    track.onended = () => fail("Mic disconnected. Reconnect it and tap Use mic.");
    status({ stage: "loading" });
    timeout = window.setTimeout(
      () => fail("Voice controls didn’t load. Check your connection and retry."),
      90000,
    );
    const [vosk, devices] = await Promise.all([
      import("vosk-browser"),
      navigator.mediaDevices.enumerateDevices(),
      context.audioWorklet.addModule("/arcade/flight-input.js"),
    ]);
    if (!active) return;
    model = new vosk.Model(new URL("/arcade/voice-en-015.tar.gz", location.href).href, -1);
    const error = () => fail("Couldn’t start voice controls. Reload and try again.");
    model.on("error", error);
    const decoder = model;
    const audio = context;
    model.on("load", (event) => {
      if (!active) return;
      if (event.event !== "load" || !event.result) return error();
      try {
        const recognizer = new decoder.KaldiRecognizer(audio.sampleRate, grammar);
        recognizer.on("error", error);
        const decode = commandStream(
          (action) => {
            if (active) send(action);
          },
          () => {
            if (active) retry();
          },
        );
        recognizer.on("partialresult", (e) => {
          if (e.event === "partialresult") decode(e.result.partial, false);
        });
        recognizer.on("result", (e) => {
          if (e.event === "result") decode(e.result.text, true);
        });
        node = new AudioWorkletNode(audio, "flight-input");
        let ready = false;
        let detected = false;
        clearTimeout(timeout);
        timeout = window.setTimeout(() => fail("No mic audio. Check the headset and try again."), 5000);
        const readyState: MicState = {
          stage: "ready",
          inputs: devices.filter((d) => d.kind === "audioinput"),
          device: track.getSettings().deviceId,
        };
        node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
          if (!active) return;
          if (!ready) {
            ready = true;
            clearTimeout(timeout);
            status(readyState);
            timeout = window.setTimeout(
              () => status({ ...readyState, message: "No sound yet. Check mute or choose another mic." }),
              5000,
            );
          }
          let energy = 0;
          for (const sample of data) energy += sample * sample;
          const volume = Math.min(1, Math.sqrt(energy / data.length) * 10);
          level(volume);
          if (!detected && volume > 0.025) {
            detected = true;
            clearTimeout(timeout);
            status(readyState);
          }
          recognizer.acceptWaveformFloat(data, audio.sampleRate);
        };
        audio.createMediaStreamSource(input).connect(node).connect(audio.destination);
      } catch {
        error();
      }
    });
  }
  start().catch((e) =>
    fail(
      e.name === "NotAllowedError"
        ? "Allow microphone access in site settings and try again."
        : "Check your microphone and try again.",
    ),
  );
  return stop;
}

export function commandStream(send: (action: Command) => void, retry: () => void) {
  // React to partial speech once, even when the engine repeats it in the final result.
  let handled = 0;
  const decode = (text: string, final: boolean) => {
    const actions = commands(text);
    if (!final && actions.at(-1) === "Go") actions.pop();
    for (const action of actions.slice(handled)) {
      send(action);
    }
    if (final && !handled && !actions.length && text) retry();
    handled = final ? 0 : Math.max(handled, actions.length);
  };
  return decode;
}
