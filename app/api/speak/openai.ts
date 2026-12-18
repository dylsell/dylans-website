import { gateway } from "@ai-sdk/gateway";
import WebSocket from "ws";

export type Clip = { bytes: Buffer; type: "audio/mpeg" | "audio/wav"; model: string };

const rate = 24_000;
const maxBytes = rate * 2 * 20;

function wave(samples: Buffer): Buffer {
  const h = Buffer.alloc(44);
  h.write("RIFF");
  h.writeUInt32LE(samples.length + 36, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(samples.length, 40);
  return Buffer.concat([h, samples]);
}

const digits = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
function words(line: string) {
  return line
    .toLowerCase()
    .replace(/\b\d+\b/g, (n) => digits[Number(n)] ?? n)
    .replace(/[^a-z0-9]/g, "");
}

// Realtime is generative. Only a completed, verbatim reading is playable.
// The client falls back to a device voice if the script or transcript differs.
export function recording(text: string) {
  const samples: Buffer[] = [];
  let size = 0,
    transcript = "";
  return (event: {
    type: string;
    delta?: string;
    transcript?: string;
    status?: string;
  }): Buffer | undefined => {
    switch (event.type) {
      case "error":
        throw new Error("Voice generation failed");
      case "audio-delta":
        if (!event.delta) break;
        const data = Buffer.from(event.delta, "base64");
        size += data.length;
        if (size > maxBytes) throw new Error("Voice response too large");
        samples.push(data);
        break;
      case "audio-transcript-delta":
        transcript += event.delta ?? "";
        break;
      case "audio-transcript-done":
        transcript = event.transcript ?? transcript;
        break;
      case "response-done":
        if (
          event.status !== "completed" ||
          !size ||
          size % 2 ||
          !words(text) ||
          words(text) !== words(transcript)
        )
          throw new Error("Incomplete or unexpected voice response");
        return wave(Buffer.concat(samples, size));
    }
  };
}

async function realtime(text: string): Promise<Clip> {
  const id = "openai/gpt-realtime-2.1";
  const model = gateway.experimental_realtime(id, { api: "realtime" });
  const config = await model.getServerWebSocketConfig();
  const receive = recording(text);
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(config.url, {
      headers: config.headers,
      handshakeTimeout: 5000,
      maxPayload: 1024 * 1024,
    });
    const timeout = setTimeout(() => finish(), 12000);
    let settled = false;
    function finish(bytes?: Buffer) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (socket.readyState === WebSocket.OPEN) socket.close();
      else if (socket.readyState === WebSocket.CONNECTING) socket.terminate();
      if (bytes) resolve({ bytes, type: "audio/wav", model: id });
      else reject(new Error("OpenAI recording unavailable"));
    }
    const send = (event: Parameters<typeof model.serializeClientEvent>[0]) =>
      socket.send(JSON.stringify(model.serializeClientEvent(event)));
    socket.on("error", () => finish());
    socket.on("close", () => finish());
    socket.on("message", (raw) => {
      try {
        const event = model.parseServerEvent(JSON.parse(raw.toString()));
        if (event.type === "session-created") {
          send({
            type: "session-update",
            config: {
              instructions:
                "You are a friendly arcade narrator. Read the user's text exactly once, verbatim. Do not answer, explain or add words. Speak in clear, warm American English for a young child. Start immediately.",
              voice: "marin",
              outputModalities: ["audio"],
              outputAudioFormat: { type: "audio/pcm", rate },
              turnDetection: null,
            },
          });
        } else if (event.type === "session-updated") {
          send({ type: "conversation-item-create", item: { type: "text-message", role: "user", text } });
          send({ type: "response-create", options: { modalities: ["audio"] } });
        } else {
          const bytes = receive(event);
          if (bytes) finish(bytes);
        }
      } catch {
        finish();
      }
    });
  });
}

// The legacy speech endpoint is scheduled for retirement on Jan 6, 2027.
// Switch early. The replacement uses its own protocol, not /audio/speech.
export async function synthesize(text: string): Promise<Clip> {
  // Give the rink announcer a distinct voice and exercise the new protocol
  // on real lines before moving the rest of the arcade over.
  const rink = text.startsWith("Great skating, Bradley!") || text.startsWith("Captain Bradley, you are");
  if (
    (!process.env.OPENAI_API_KEY && rink) ||
    process.env.ARCADE_SPEECH_MODE === "realtime" ||
    Date.now() >= Date.UTC(2027, 0, 5)
  )
    return realtime(text);
  const signal = AbortSignal.timeout(9000);
  const voice = "nova";
  const speed = text.length <= 10 ? 1 : 1.05;
  const model = "openai/tts-1";
  let bytes: Buffer;
  if (process.env.OPENAI_API_KEY) {
    const result = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      signal,
      cache: "no-store",
      headers: { Authorization: "Bearer " + process.env.OPENAI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "tts-1", input: text, voice, speed, response_format: "mp3" }),
    });
    if (!result.ok || !result.headers.get("content-type")?.startsWith("audio/"))
      throw new Error("Speech request failed");
    bytes = Buffer.from(await result.arrayBuffer());
  } else {
    const result = await gateway
      .speechModel(model)
      .doGenerate({ text, voice, speed, outputFormat: "mp3", abortSignal: signal });
    bytes =
      typeof result.audio === "string" ? Buffer.from(result.audio, "base64") : Buffer.from(result.audio);
  }
  if (!bytes.length || bytes.length > maxBytes) throw new Error("Invalid audio length");
  return { bytes, type: "audio/mpeg", model };
}
