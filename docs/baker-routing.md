# Baker Hill course routing

The geographic data in [routing.ts](../app/personal/kids/golf/routing.ts) is adapted from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The [OpenStreetMap extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=-72.035,43.351,-72.000,43.385) was retrieved on December 17, 2026. Ways 1113440198 through 1113440215 give the 18 tee and green locations. Each hole uses its nearest mapped fairways, green, bunkers and water hazards. The resulting map includes 62 bunkers and two ponds. Four bunkers on the practice grounds are excluded. The fifth has no mapped fairway and the sixth has two fairway sections. The marsh crossings described in [Baker Hill’s course tour](https://www.bakerhill.org/club/scripts/custom/custom.asp?CID=986&NS=GOLF&PAGECFG=COURSETOURV2) are separate from the two mapped ponds.

The overview uses east and north in yards from 43.370° N, 72.020° W. Each hole is rotated so the tee is at the origin and the positive y-axis points toward the center of the green. Outlines are simplified to within about two yards and rounded to whole yards. The paths follow the mapped landing zones and bend around hazards to make a continuous putting route. The straight-line distances in this file differ from the club’s measured playing lengths.

[USGS 3DEP bare-earth elevation](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) supplies an approximate terrain profile. The export spans 72.028° W to 72.007° W, 43.361° N to 43.372° N at 1,800 × 1,300 pixels in EPSG:4326. Heights are the median of a 3 × 3 neighborhood at each path point, expressed in feet above the first tee point for that hole and rounded to the nearest foot. The green grades are the slopes of a plane fitted to samples within ten yards of the mapped cup, clipped to the green. A positive component means the surface rises to the right or forward along the hole. These are estimates for play and can vary with tee placement, terrain changes, and pin position.

## Club photography and scorecard

[Baker Hill Golf Club's 2024 scorecard](https://www.bakerhill.org/golf/scorecard2) supplies the gold tee lengths and the par for each hole. The club's public [course tour](https://www.bakerhill.org/club/scripts/custom/custom.asp?CID=986&NS=GOLF&PAGECFG=COURSETOURV2) provides an aerial photograph and guidance for each hole. The game uses the [tour's hole assignments](https://www.bakerhill.org/club/scripts/golf/course_json.asp?friendlyinbound=off&CID=986), including the photograph named 5th.jpg for 3 and 5th_hole_updated.jpeg for 5. The photos belong to Baker Hill Golf Club. The photo route produces smaller WebP copies behind the family sign-in gate at build time. If the club site is unavailable, the game uses the existing illustrated golf scenery.

## Miniature adaptations

The bends, green outlines, bunkers, and water are brought closer together and widened for a rolling ball. The model softens gradients and adds wooden rails and bridges over wetland crossings. Names, hints, trees, and little red barns are game artwork and writing. Distances on the photo cards are the real course yardages. The dotted putting line is calculated by running the miniature physics model, including banks, sand drag, slopes, and water resets.

## Full course at /personal/golf

The 3D game uses the same geographic outlines and hole order. The five sets of scorecard yardages are in [terrain.ts](../app/personal/golf/terrain.ts). Each forward tee is interpolated along the path using its fraction of the gold distance. The card shows the club yardage and the flag shows the straight-line distance from the ball. These differ on doglegs. The marsh banks on 6, 14 and 17 are estimates with dry ground for the tee boxes.

The [terrain grid](../app/personal/golf/heights.json) samples the USGS export above at six-yard intervals, taking the median of neighboring pixels. Rows run north from −1,140 yards and columns run east from −792 yards relative to the same origin. Heights are in tenths of a yard above a common 400-yard offset. The game interpolates between samples and sets the selected tee to zero. Tee pads, green contours, bunkers and the transition to water are modeled for play. The pin is at the mapped target. The trees, ridges, sky, wind and course sounds are simulated.

The player chooses a line and power. The three-click meter sets actual power and impact timing. Assisted swings compensate for wind in the initial suggestion and use the chosen power with centered contact. [shots.ts](../app/personal/golf/shots.ts) integrates drag, lift, spin and wind, then resolves bounces, roll, break and cup capture. Water and out of bounds both use stroke and distance. The browser stores one scored round locally. A practice hole and instant replays never replace it.
