import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Photo order is assigned by the club's tour, including the two different
// filenames for 3 and 5. Keep the original photos out of the public repo and
// don't send any player requests, location, or cookies to the club.
const files = [
  "1st.jpg",
  "2nd.jpg",
  "5th.jpg",
  "4th.jpg",
  "5th_hole_updated.jpeg",
  ...Array.from({ length: 13 }, (_, i) => i + 6 + "th.jpg"),
];
export const dynamic = "force-static";
export const dynamicParams = false;
export const revalidate = 604800;
export function generateStaticParams() {
  return files.map((_, i) => ({ hole: String(i + 1) }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ hole: string }> }) {
  const { hole } = await params;
  const name = files[Number(hole) - 1];
  if (!name) return new Response(null, { status: 404 });
  const headers = { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff" };
  try {
    const res = await fetch("https://www.bakerhill.org/Images/Library/" + name, {
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/jpeg"))
      throw new Error("Photo unavailable");
    const data = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize({ width: hole === "9" ? 1600 : 1024, withoutEnlargement: true })
      .webp({ quality: 81 })
      .toBuffer();
    return new Response(new Uint8Array(data), { headers });
  } catch {
    // A club site outage mustn't stop a deployment or block a round.
    console.warn("Using golf artwork for hole", hole);
    const backup = await readFile(join(process.cwd(), "public/arcade/golf-stage.webp"));
    return new Response(new Uint8Array(backup), { headers });
  }
}
