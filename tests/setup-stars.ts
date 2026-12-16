/**
 * Every unit test run hands the Journeys' named stars (world/starCatalogue.ts) the catalogue the app loads, from
 * the built file, so a Journey's star checks run wherever its steps are checked.
 */
import { readFileSync } from "node:fs";
import { parseConstellations } from "../apps/web/src/world/constellationLines.ts";
import { useStarCatalogue } from "../apps/web/src/world/starCatalogue.ts";

useStarCatalogue(parseConstellations(JSON.parse(readFileSync(new URL("../apps/web/public/data/constellations.json", import.meta.url), "utf8"))));

// U4: Journeys 6 and 7 count the naked-eye stars of the home file and the galaxies of the galaxy file.
import { decodeHome } from "../apps/web/src/data/homeStars.ts";
import { decodeGalaxies } from "../packages/catalog/src/index.ts";
import { useGalaxyCheckData } from "../apps/web/src/modes/learn/galaxyChecks.ts";
const bytes = (p: string) => {
  const b = readFileSync(new URL(p, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
useGalaxyCheckData({ home: decodeHome(bytes("../apps/web/public/data/stars/home.bin")), galaxies: decodeGalaxies(bytes("../apps/web/public/data/galaxies/galaxies.bin")) });

// U5: Journey 8 reads the asteroid file and its summary.
import { decodeSmallBodies } from "../packages/ephemeris/src/index.ts";
import { useAsteroidCheckData } from "../apps/web/src/modes/learn/smallBodyChecks.ts";
useAsteroidCheckData(
  decodeSmallBodies(bytes("../apps/web/public/data/smallbodies/asteroids.bin")),
  JSON.parse(readFileSync(new URL("../apps/web/public/data/smallbodies/asteroids.json", import.meta.url), "utf8")),
);
