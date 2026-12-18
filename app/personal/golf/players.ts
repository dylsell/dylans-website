export const playerIds = ["dylan", "jack", "romie"] as const;
export type PlayerId = (typeof playerIds)[number];

export function isPlayerId(value: unknown): value is PlayerId {
  return playerIds.some((id) => id === value);
}

function player(
  name: string,
  inches: number,
  kit: {
    polo: number;
    cap: number;
    pants: number;
    skin: number;
    hair: number;
    accent: number;
  },
) {
  return { name, inches, height: Math.floor(inches / 12) + "′" + (inches % 12) + "″", ...kit };
}

export const players = {
  dylan: player("Dylan", 60, {
    polo: 0xfff9e9,
    cap: 0x135247,
    pants: 0x253850,
    skin: 0xe3a67f,
    hair: 0x392624,
    accent: 0x135247,
  }),
  jack: player("Jack", 79, {
    polo: 0x4a8bd0,
    cap: 0xfffcf0,
    pants: 0xdac5a1,
    skin: 0xf3b68e,
    hair: 0x925c32,
    accent: 0x15355a,
  }),
  romie: player("Romie", 70, {
    polo: 0xeb6748,
    cap: 0x1e2c45,
    pants: 0xe4e5d9,
    skin: 0xa65f3c,
    hair: 0x1f191d,
    accent: 0x612b36,
  }),
} satisfies Record<PlayerId, ReturnType<typeof player>>;
