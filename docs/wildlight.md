# Bradley’s Wildlight

Open `/personal/kids/wildlight` through Bradley’s Arcade. The existing family sign-in protects the game. The game uses the arcade’s speech, sound preferences, star book and picnic. Its three arcade stars reward the first catch, ten different friends and visiting all five islands. The first star also reveals the forest picnic piece.

Tap to walk, or move with the arrow keys or WASD. Tap a wild friend to approach it and start a battle. A strike charges the partner’s special move. Once the wild friend reaches half health, it waits for a star. A berry restores the partner once per battle. Whistle for different visitors, and use the field guide to change partners. Catch four local friends, counting the starter in Clover Glen, to meet that island’s keeper. Catch the keeper to open the next destination on the island map.

## Keeper battles

Watch for a red exclamation mark. The keeper is about to deliver a big hit. Guard blocks it and preserves a charged special move. An attack that brings the keeper to half health also stops the hit. Healing with a berry leaves the warning in place.

## Saves and assets

The browser saves progress to `bradley-wildlight-v1` after choosing a partner, catching a friend or traveling. A reload during a battle returns to the last saved island. Keep the numeric species IDs in `species.ts` stable. Each block of 30 IDs belongs to an island, in travel order. The roster and the corresponding transparent WebP sprites use zero-based IDs. The field guide shows 001 through 150.

The original title, arcade cover, overworld maps, backgrounds and six creature sheets were created with image generation. The creature sheets were split into 150 transparent sprites. The illustrated explorer uses a separate 32 × 40 walking cycle. The original instrumental theme was generated with Sound. The locally hosted Jersey 10 font is distributed under the SIL Open Font License included with it.

## Checks

Run `node --import jiti/register --test app/personal/kids/wildlight/game.test.ts app/personal/kids/_arcade/*.test.ts` for collection, combat, saves, and shared arcade checks. Use `npm run build` to verify the Next.js production bundle.
