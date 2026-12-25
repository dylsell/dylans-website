type ExplorerProps = {
  facing: "up" | "down" | "left" | "right";
  moving: boolean;
};

export default function Explorer({ facing, moving }: ExplorerProps) {
  // Each row has two strides with a standing pose in between.
  const row = facing === "down" ? 0 : facing === "up" ? 1 : 2;
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      viewBox="0 0 32 40"
      preserveAspectRatio="xMidYMax meet"
      style={{ display: "block", pointerEvents: "none" }}
    >
      {/* Clip to one frame even when the parent is wider than the sprite. */}
      <svg width="32" height="40" overflow="hidden">
        <image
          href="/arcade/wildlight/bradley.png"
          width="96"
          height="120"
          x="-32"
          y={-40 * row}
          transform={facing === "left" ? "translate(32 0) scale(-1 1)" : undefined}
          style={{ imageRendering: "pixelated" }}
        >
          {moving && (
            <animate
              attributeName="x"
              values="0;-32;-64;-32"
              calcMode="discrete"
              dur="0.44s"
              repeatCount="indefinite"
            />
          )}
        </image>
      </svg>
    </svg>
  );
}
