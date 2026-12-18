const icons = {
  back: "M20 12H4m7-7-7 7 7 7",
  next: "M4 12h16m-7-7 7 7-7 7",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  close: "M5 5l14 14M5 19 19 5",
  flag: "M5 22V3l14 4-14 5M2 22h7",
  wind: "M12 21V3m-7 7 7-7 7 7",
  menu: "M4 6h16M4 12h16M4 18h16",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6",
  aim: "M3 12h5m8 0h5M12 3v5m0 8v5M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0",
  replay: "M3 4v6h6m-6 0a9 9 0 1 1 1 7",
  card: "M2 4h20v16H2zM2 9h20M8 9v11m7-11v11M2 14h20",
  info: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M12 11v5m0-9v.3",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  aerial: "M4 5l6-2 5 2 6-2v16l-6 2-5-2-6 2zM10 3v16m5-14v16",
};
export function Icon({ name, size = 20 }: { name: keyof typeof icons; size?: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}
export function Crest() {
  return (
    <svg
      aria-hidden
      width="50"
      height="56"
      viewBox="0 0 50 56"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
    >
      <path d="M4 6Q25-2 46 6v24Q46 43 25 53 4 43 4 30ZM5 34q22-12 39 2m-34 6q12-9 34-9M25 29V9l12 4-12 5" />
      <path d="M10 27l5-12 5 12zM15 26v6M29 44q-4-4-12-5" />
    </svg>
  );
}
