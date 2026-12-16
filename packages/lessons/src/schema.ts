/**
 * The script schema of a lesson or a Journey (ARCHITECTURE 7.6). A lesson is data: these schemas say what
 * a script may contain. Every text field is an i18n key into the lesson's own he.json and en.json.
 */
import { z } from "zod";

/** The engines a check may call (7.6). The table from names to functions lives in the app's check runner. */
/** `model` is packages/rambam-model (Rambam section, phase R1): the fits behind its Model chips. */
export const CHECK_NAMESPACES = ["calendar", "ephemeris", "sky", "physics", "time", "catalog", "model"] as const;

const key = z.string().min(1);
const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);
const finite = z.number().finite();

export const SourceRefSchema = z.object({
  /** An i18n key of the app for the work, e.g. "rambam" (Rambam, Hilchot Kiddush HaChodesh). */
  work: z.string().min(1),
  /** Chapter and halachah, e.g. "6:3"; or a folio of the Gemara, e.g. "59b" (Phase 4). */
  ref: z.string().regex(/^\d+:\d+(–\d+)?$|^\d+(–\d+)?$|^\d+[ab]$/),
});

/**
 * Where the clock goes. One date at most: a civil date (00:00 UT), the Hebrew date whose evening it is, or a
 * Julian Date. `at` picks an instant after that date: the first sunset in Jerusalem, the next true new
 * Moon, or (with a Hebrew date) the molad of that month. `offsetMin` is added last.
 */
export const TimeCueSchema = z
  .object({
    civil: z.string().regex(/^-?\d{1,4}-\d{2}-\d{2}$/).optional(),
    hebrew: z.object({ y: z.number().int().min(1), m: z.number().int().min(1).max(13), d: z.number().int().min(1).max(30) }).optional(),
    jd: finite.optional(),
    at: z.enum(["sunset", "newMoon", "molad"]).optional(),
    offsetMin: finite.optional(),
    /** Simulated days per real second. */
    rate: finite.optional(),
    playing: z.boolean().optional(),
    /** Journeys only (7.6). */
    deepYears: finite.optional(),
  })
  .strict()
  .refine((t) => [t.civil, t.hebrew, t.jd].filter((x) => x !== undefined).length <= 1, "one date at most")
  .refine((t) => t.at !== "molad" || t.hebrew !== undefined, "the molad needs a Hebrew date");

const look = z.object({ az: finite.min(0).max(360), alt: finite.min(-90).max(90) }).strict();

/** Where to be and how (ARCHITECTURE 4.4). A cue builds a target Observer and starts a Flight. */
export const ObserverCueSchema = z.discriminatedUnion("ctl", [
  z
    .object({
      ctl: z.literal("stand"),
      /** The world stood on (U2: any world with ground or cloud tops); the Earth when left out. */
      body: z.string().min(1).optional(),
      site: z.union([z.literal("jerusalem"), z.object({ lat: finite.min(-90).max(90), lon: finite.min(-180).max(180) }).strict()]),
      /** A direction, or a body to face. */
      look: z.union([look, z.object({ body: z.string().min(1) }).strict()]).optional(),
      fov: finite.min(0.5).max(90).optional(),
      durationS: finite.min(0).optional(),
    })
    .strict(),
  z
    .object({
      ctl: z.literal("orbit"),
      focus: z.string().min(1),
      distanceMeters: finite.positive(),
      /** Orbit angles, radians, as in the link (6.5). */
      az: finite.optional(),
      el: finite.optional(),
      fov: finite.min(0.5).max(90).optional(),
      durationS: finite.min(0).optional(),
    })
    .strict(),
  /**
   * Journeys only (U3): a free point among the stars, `ly` light-years and `au` AU (added) from the Sun toward a
   * star (its HYG id), or "orion-side": at right angles to Orion's belt and to the celestial pole (JOURNEYS 6,
   * Journey 5). Faces a star (a HYG id, or "Sun").
   */
  z
    .object({
      ctl: z.literal("space"),
      toward: z.union([z.string().regex(/^\d+$/), z.literal("orion-side")]),
      ly: finite.min(0).optional(),
      au: finite.min(0).optional(),
      look: z.object({ star: z.union([z.string().regex(/^\d+$/), z.literal("Sun")]) }).strict(),
      fov: finite.min(0.5).max(90).optional(),
      durationS: finite.min(0).optional(),
    })
    .strict()
    .refine((c) => c.ly !== undefined || c.au !== undefined, "a place in space needs a distance"),
  /**
   * Journeys only (U4): a named place out in the Galaxy or beyond (apps/web world/farPlaces.ts), computed from the
   * Galaxy's frame, the ladder's rungs and the galaxy map: an Orbit about a free point, looking back at it.
   */
  z
    .object({
      ctl: z.literal("far"),
      place: z.enum(["bubble", "centre", "above", "outside", "wedges", "stripe"]),
      fov: finite.min(0.5).max(90).optional(),
      durationS: finite.min(0).optional(),
    })
    .strict(),
]);

/** The version 1 camera cue: still read, and it means an Orbit cue (ARCHITECTURE 1, row 13). */
export const CameraCueSchema = z
  .object({ focus: z.string().min(1), distanceMeters: finite.positive(), az: finite.optional(), el: finite.optional(), durationS: finite.min(0).optional() })
  .strict();

/**
 * What the learner does. Every interaction has a tap alternative (7.6): `alt` is the label of a button that
 * does it for them.
 * - tap: tap a thing in the sky (an object id).
 * - stop: run the clock and stop it at a moment the app's goal table names.
 * - choose: guess first (STORYBOARDS 7.2): any answer moves on; `reveal` is said afterwards.
 * - press: press a button `count` times; each press runs an action of the app's table.
 */
export const InteractionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("tap"), target: z.string().min(1), hint: key, alt: key }).strict(),
  z.object({ kind: z.literal("stop"), goal: id, hint: key, alt: key }).strict(),
  z
    .object({
      kind: z.literal("choose"),
      options: z.array(z.object({ id, label: key }).strict()).min(2).max(4),
      reveal: key.optional(),
    })
    .strict(),
  z.object({ kind: z.literal("press"), action: id, count: z.number().int().min(1).max(20), button: key }).strict(),
]);

const scalar = z.union([z.number(), z.string(), z.boolean()]);
/**
 * An engine fact a step states, run in CI (7.6). `fn` is "<engine>.<name>"; `path` picks a field of the
 * result ("a.b"). Exactly one expectation: `equals`, `near` with `tol`, or a range `min`/`max`.
 */
export const AssertionSchema = z
  .object({
    fn: z.string().regex(new RegExp(`^(${CHECK_NAMESPACES.join("|")})\\.[A-Za-z][A-Za-z0-9]*$`)),
    /** A Journey's number: the id of its entry in docs/reference/journeys-numbers.json (JOURNEYS 0.2). */
    /** A docs/reference/journeys-numbers.json id; some carry a decimal point, as "J4-sun-30.07" (U3). */
    id: z.string().regex(/^[A-Za-z0-9-]+(?:\.[0-9]+)?$/).optional(),
    args: z.array(scalar).default([]),
    path: z.string().regex(/^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)*$/).optional(),
    equals: scalar.optional(),
    near: finite.optional(),
    tol: finite.positive().optional(),
    min: finite.optional(),
    max: finite.optional(),
  })
  .strict()
  .refine((a) => (a.near === undefined) === (a.tol === undefined), "near and tol go together")
  .refine((a) => [a.equals !== undefined, a.near !== undefined, a.min !== undefined || a.max !== undefined].filter(Boolean).length === 1, "exactly one expectation");

export const StepSchema = z
  .object({
    id,
    /** i18n key of the narration: at most 45 words in each language. */
    say: key,
    sources: z.array(SourceRefSchema).optional(),
    time: TimeCueSchema.optional(),
    observer: ObserverCueSchema.optional(),
    camera: CameraCueSchema.optional(),
    show: z.array(id).optional(),
    hide: z.array(id).optional(),
    /** The toy model's parameters arrive with packages/physics; until then only the real world. */
    world: z.union([z.literal("real"), z.record(z.string(), finite)]).optional(),
    act: InteractionSchema.optional(),
    /**
     * Once a choice is made, the step goes on somewhere else and says one more thing there (Phase 4b, flag P4b-A2:
     * Journey 3 reaches Pluto inside its beat 8, which keeps the Journey to 9 beats).
     */
    afterChoice: z.object({ observer: ObserverCueSchema, say: key }).strict().optional(),
    /** "hidden": no labels on the sky while the learner looks for something, until the hint (PHASE3-AUDIT S3). */
    labels: z.enum(["hidden", "shown"]).optional(),
    check: z.array(AssertionSchema).optional(),
    next: z.enum(["auto", "tap", "goal"]),
  })
  .strict()
  .refine((s) => !(s.observer && s.camera), "observer or camera, not both")
  .refine((s) => s.next !== "goal" || s.act !== undefined, "a goal step needs something to do")
  .refine((s) => !s.afterChoice || s.act?.kind === "choose", "afterChoice needs a choice");

export const LessonSchema = z
  .object({
    /** "NN-slug" for a lesson, "jN-slug" for a Journey. */
    id: z.string().regex(/^(\d\d|j\d)-[a-z0-9-]+$/),
    number: z.number().int().min(0),
    titleKey: key,
    minutes: finite.positive(),
    steps: z.array(StepSchema).min(1),
    kind: z.enum(["lesson", "journey"]).default("lesson"),
  })
  .strict()
  .refine((l) => new Set(l.steps.map((s) => s.id)).size === l.steps.length, "step ids are unique")
  .refine((l) => l.kind === "journey" || l.steps.every((s) => s.time?.deepYears === undefined), "deep time is for Journeys only")
  .refine((l) => l.kind === "journey" || l.steps.every((s) => s.observer?.ctl !== "space"), "a place among the stars is for Journeys only")
  .refine((l) => l.kind === "journey" || l.steps.every((s) => s.observer?.ctl !== "far"), "a place out in the Galaxy is for Journeys only");

export type SourceRef = z.infer<typeof SourceRefSchema>;
export type TimeCue = z.infer<typeof TimeCueSchema>;
export type ObserverCue = z.infer<typeof ObserverCueSchema>;
export type CameraCue = z.infer<typeof CameraCueSchema>;
export type Interaction = z.infer<typeof InteractionSchema>;
export type Assertion = z.infer<typeof AssertionSchema>;
export type Step = z.infer<typeof StepSchema>;
export type Lesson = z.infer<typeof LessonSchema>;
/** What a script file is written as, before defaults are filled in. */
export type LessonInput = z.input<typeof LessonSchema>;

export const parseLesson = (raw: unknown): Lesson => LessonSchema.parse(raw);

/** The step's observer cue; a version 1 camera cue is read as an Orbit cue. */
export function observerOf(s: Step): ObserverCue | undefined {
  if (s.observer) return s.observer;
  if (s.camera) return { ctl: "orbit", ...s.camera };
  return undefined;
}
