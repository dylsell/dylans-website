# Portfolio and archives

The homepage is in `app/page.tsx`. The five story links in `app/scorecard/Stories.tsx` open short summaries, with ordinary URLs for sharing and reading without JavaScript. Each film loads on demand from the existing `public/work` collection. The ticket puzzle and its three seating plans live in `app/scorecard/SixSeats.tsx`.

## Earlier site

The [complete previous version](https://github.com/dylsell/dylans-website/tree/356381ac898501cb4225b901c3231c526811e983) includes the [old homepage](https://github.com/dylsell/dylans-website/blob/356381ac898501cb4225b901c3231c526811e983/app/page.tsx), [launch films and captions](https://github.com/dylsell/dylans-website/tree/356381ac898501cb4225b901c3231c526811e983/public/work) and [Samsara images](https://github.com/dylsell/dylans-website/tree/356381ac898501cb4225b901c3231c526811e983/public/samsara). The redesign preserves these asset paths and public detail pages.

To inspect a clean copy locally, use `git worktree add --detach ../before-scorecard 356381ac898501cb4225b901c3231c526811e983`. For rollback, revert the portfolio change through a new pull request so later commits remain intact.

## Resolution Pal

Edit the chronological list in `app/scorecard/ResolutionPal.tsx` to update both the homepage dialog and [the full page](https://www.dylansellberg.com/work/resolution-pal). Keep the publication date separate from the target year of the planner.

- December 10, 2024. The poster and 26-second excerpt at 1:13 come from [Dylan’s original demo](https://www.linkedin.com/posts/dylsell_i-have-always-loved-new-years-resolutions-activity-7272330156088688640-GrD2).
- April 4, 2025. The [Wayback HTML](https://web.archive.org/web/20250404093156/https://resolutionpal.com/) was rendered with the [matching stylesheet and logo](https://github.com/dylsell/resolutionpal/tree/878bfb400ed38b69e5e81b6edcadf62e8567af58). This is an archived view of the first planner.
- February 20, 2026. The [post and correction](https://www.linkedin.com/posts/dylsell_resolutionpal-your-ai-resolution-guide-activity-7430619103037386752-3Spk) describe an experiment. The domain still pointed to the previous version.
- November 1 and December 23, 2026. The images are new renders from the [November release](https://github.com/dylsell/resolutionpal/tree/6f938ed4079aff2ab4431bad0bf5408996657da9) and [December build](https://github.com/dylsell/resolutionpal/tree/21a98885be48d87a5601cad90cc53dc7f087501c).

## Verification

Run `npm ci`, `npm run lint`, `npm run build`, then `npm start`. Confirm the green rules and opaque dialogs in the production build. Check each story on desktop and mobile, switch dates, verify film captions, and use Escape to close. Confirm the direct work links are usable without JavaScript. Exercise the puzzle by selecting the leftmost seats 4, 5, 1 for the first board, 2, 1, 4 for the second and 1, 3, 5 for the third.
