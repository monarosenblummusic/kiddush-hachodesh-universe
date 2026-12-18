# Hebrew review, V3 (rings, clouds, relief, moon maps)

English is written fresh. Drafts below wait for the owner's review. More rows are added as V3b adds text.

## V3a (rings and clouds)

| Key | English | Hebrew (draft) | |
|---|---|---|---|
| `settings.clouds` | Clouds | עננים | new |
| `hud.why.surfaceClouds` | {{names}}: the clouds are one moment's, frozen; not today's clouds | {{names}}: העננים הם של רגע אחד, קפואים; לא העננים של היום | new |
| `hud.why.rings` | Saturn's rings: their sizes are real; each ring's mean transparency is from published values; their fine structure and colour are drawn by the map's author | טבעות שבתאי: מידותיהן אמיתיות; השקיפות הממוצעת של כל טבעת לקוחה מערכים שפורסמו; המבנה הדק והצבע מצוירים בידי מחבר המפה | changed (was: טבעות שבתאי: מידותיהן אמיתיות; כמה אור הן מעבירות מצויר לפי העין) |

`settings.clouds` labels the switch in the Instruments row; it is off by default. `hud.why.surfaceClouds` shows in
the honesty tag's list while the Earth is drawn with its cloud layer. `hud.why.rings` shows while Saturn's rings
are on screen. The rings' tag stays Illustration (V3 Q1, approved 17 December 2026).

## V3b (moon maps, relief)

| Key | English | Hebrew (draft) | |
|---|---|---|---|
| `hud.why.surfaceMosaicTint` | {{names}}: the light and dark of the surface are from a spacecraft mosaic; its colour is one chosen for the body, not measured | {{names}}: האור והצל של פני השטח לקוחים מפסיפס של צילומי חללית; הצבע נבחר לגוף זה ואינו מדוד | new |
| `hud.why.surfaceMosaicFilled` | {{names}}: the light and dark of the surface are from a spacecraft mosaic; its colour is one chosen for the body, not measured; ground never imaged is filled with the mean | {{names}}: האור והצל של פני השטח לקוחים מפסיפס של צילומי חללית; הצבע נבחר לגוף זה ואינו מדוד; שטח שלא צולם מולא בממוצע | new |
| `hud.why.surfaceMosaicPhobos` | {{names}}: the light and dark of the surface are from a spacecraft mosaic, drawn on a sphere although the body is not round; its colour is one chosen for the body, not measured | {{names}}: האור והצל של פני השטח לקוחים מפסיפס של צילומי חללית, מצוירים על כדור אף שהגוף אינו עגול; הצבע נבחר לגוף זה ואינו מדוד | new |
| `hud.why.surfaceMosaicIapetus` | {{names}}: the light and dark of the surface are from a spacecraft mosaic whose makers evened out the dark and bright hemispheres (about 1.7 to 1 here, about 10 to 1 in reality); its colour is one chosen for the body, not measured | {{names}}: האור והצל של פני השטח לקוחים מפסיפס של צילומי חללית שמכיניו השוו את החצי הכהה והחצי הבהיר (כאן בערך 1.7 ל־1, במציאות בערך 10 ל־1); הצבע נבחר לגוף זה ואינו מדוד | new |

`surfaceMosaicTint` shows for Io, Enceladus, Tethys, Dione and Rhea once their map is drawn; `surfaceMosaicFilled`
for Europa, Ganymede, Callisto, Triton, Pluto and Charon; Phobos and Iapetus have their own. The sentences avoid
"moon" (Pluto is a dwarf planet) and say the colour is chosen, not measured (V3B-AUDIT B1).
