/**
 * Every unit test run hands the Journeys' named stars (world/starCatalogue.ts) the catalogue the app loads, from
 * the built file, so a Journey's star checks run wherever its steps are checked.
 */
import { readFileSync } from "node:fs";
import { parseConstellations } from "../apps/web/src/world/constellationLines.ts";
import { useStarCatalogue } from "../apps/web/src/world/starCatalogue.ts";

useStarCatalogue(parseConstellations(JSON.parse(readFileSync(new URL("../apps/web/public/data/constellations.json", import.meta.url), "utf8"))));
