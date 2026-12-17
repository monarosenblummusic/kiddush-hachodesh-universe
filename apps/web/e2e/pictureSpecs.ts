/**
 * The picture tests that draw the mid and high tiers (each forces a tier through localStorage khu.tier; surfaces.spec.ts forces the low tier, and sits here by that same rule). On GitHub's
 * runners they draw in software at a frame or two a second, so CI runs them in their own job, beside the rest
 * (Fable's U3 audit follow-up; STATUS U4). Locally `pnpm e2e` runs everything; E2E_PART picks one half.
 */
export const PICTURE_SPECS = ["crescentMid.spec.ts", "eyeSky.spec.ts", "galaxyStripe.spec.ts", "lessonTiers.spec.ts", "moonNight.spec.ts", "starTiers.spec.ts", "surfaces.spec.ts", "tiers.spec.ts", "bodyLight.spec.ts", "v3.spec.ts"];
