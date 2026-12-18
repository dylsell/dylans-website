// Create once per mounted canvas. Skipping an unloaded image keeps the game playable
// even if art is still downloading on the first frame.
export function loadBuddies() {
  function load(name: string) {
    const image = new Image();
    image.src = "/arcade/" + name + ".webp";
    return image;
  }
  return { bradley: load("bradley"), nellie: load("nellie") };
}

export type Buddies = ReturnType<typeof loadBuddies>;

export function badge(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  radius: number,
) {
  if (!image.complete || !image.naturalWidth) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = Math.max(3, radius * 0.24);
  ctx.stroke();
  ctx.clip();
  ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}
