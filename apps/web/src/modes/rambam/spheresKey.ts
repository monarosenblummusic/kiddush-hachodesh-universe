/**
 * The key of the 3D view (R3 audit S8): what each colour is. Spheres3D draws with these colours, so the key and the
 * picture cannot drift apart. Kept free of three, so the unit tests can read it.
 */
export const SPHERES_KEY = [
  { id: "earth", colour: "#5b8fd6", shape: "dot" },
  { id: "sun", colour: "#ffd257", shape: "dot" },
  { id: "moon", colour: "#f2f2f2", shape: "dot" },
  { id: "head", colour: "#5fd18a", shape: "dot" },
  { id: "sunCircle", colour: "#e0b33a", shape: "ring" },
  { id: "moonCircle", colour: "#c9d3e6", shape: "ring" },
  { id: "mazalot", colour: "#8c7a4a", shape: "ring" },
] as const;

export type SpheresKeyId = (typeof SPHERES_KEY)[number]["id"];
export const KEY_COLOUR = Object.fromEntries(SPHERES_KEY.map((k) => [k.id, k.colour])) as Record<SpheresKeyId, string>;
