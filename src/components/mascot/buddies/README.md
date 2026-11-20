# Jifuno CBC Buddy Characters (`/mascot/buddies`)

This directory contains the 4 original animal buddy SVGs for Grades 3–6, rendered through `<Buddy character="..." emotion="..." size="..." accessory="..." />` in [`Buddy.tsx`](../Buddy.tsx).

## Characters

| Character | Grade | Theme | Personality & Signature Item |
| :--- | :--- | :--- | :--- |
| `duma` | Grade 3 | Savannah Sunrise | Cheetah cub with spots, tear-marks & yellow scarf |
| `sungura` | Grade 4 | Twilight Market | Orange hare with tall white ears & green market basket |
| `twiga` | Grade 5 | Rift Valley Explorers | Giraffe with patterned neck, round glasses & satchel |
| `tai` | Grade 6 | Coast to Sky | Sleek brown eagle with navy cap & backpack |

## How an Illustrator Can Replace Final Artwork Without Changing App Code

1. Keep the same exported component names (`DumaSvg`, `SunguraSvg`, `TwigaSvg`, `TaiSvg`) and prop signature `{ emotion: BuddyEmotion; accessory: BuddyAccessory }`.
2. Export each SVG on a square `viewBox="0 0 160 160"` artboard.
3. Keep strokes at least `3px` (`strokeWidth >= 3`) so artwork stays legible on small budget Android screens (`64px`–`168px`).
4. Keep each file strictly **under 15 KB** (optimise paths via SVGO; no embedded bitmaps or `<filter>` blurs).
5. Preserve `<AccessoriesOverlay accessory={accessory} character="..." />` as the final child inside `<svg>` so equipped shop items (`scarf`, `cap`, `sunglasses`) layer cleanly on top.
6. Run `npm run test:buddies` after swapping any SVG to verify file size, stroke weights, and all 96 character/emotion/accessory renders.
