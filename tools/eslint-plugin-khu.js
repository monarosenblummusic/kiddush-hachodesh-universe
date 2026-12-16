// @ts-check
/**
 * Local ESLint rules for the import boundaries of ARCHITECTURE section 2.
 *
 * Every module reference is resolved to the zone it lands in before the
 * policy is applied, so a relative path cannot sidestep a rule a bare name
 * would break. Module references are static imports, re-exports, dynamic
 * import(), require(), `import x = require()` and type-level import("…").
 *
 * tests/lint/boundaries.test.ts proves each rule fires.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Which workspace packages each package may import (the arrows of ARCHITECTURE 2). A package not listed has none. */
export const ARROWS = {
  time: [],
  frames: ["time"],
  ephemeris: ["time", "frames", "sky"],
  calendar: ["time"], // types only, see below
  physics: ["time"],
  lessons: ["time"],
  // U1 (ARCHITECTURE 2): the rows for packages that arrive in U2 and U3.
  sky: ["time", "frames"],
  catalog: ["time", "frames", "sky"],
  // Rambam section (ARCHITECTURE 2, amendment of 16 December 2026). apps/web has no row: it may import any package.
  "rambam-model": ["calendar"],
};

const DRAWING = /^(three|three-.+|react|react-dom|react-.+|preact|scheduler|@react-three\/.+|@types\/(three|react|react-dom))$/;
const HEBCAL = /^@hebcal\//;
const ASTRONOMY = "astronomy-engine";
/** What a calendar test may import besides its own package and packages/time types. */
const CALENDAR_TEST_TOOLS = /^(vitest|@hebcal\/.+)$/;

const TEST_FILE = /(\.test\.[cm]?[jt]sx?$)|(^apps\/[^/]+\/e2e\/)/;

/** @typedef {{ kind: "workspace", pkg: string } | { kind: "app", app: string } | { kind: "external", name: string } | { kind: "builtin", name: string } | { kind: "local", rel: string } | { kind: "outside" }} Target */

/** @param {string} rel */
function zoneOfPath(rel) {
  const nm = rel.lastIndexOf("node_modules/");
  if (nm >= 0) {
    const parts = rel.slice(nm + "node_modules/".length).split("/");
    const name = parts[0]?.startsWith("@") ? `${parts[0]}/${parts[1]}` : parts[0];
    return /** @type {Target} */ ({ kind: "external", name: name ?? "" });
  }
  let m = /^packages\/([^/]+)/.exec(rel);
  if (m) return /** @type {Target} */ ({ kind: "workspace", pkg: m[1] });
  m = /^apps\/([^/]+)/.exec(rel);
  if (m) return /** @type {Target} */ ({ kind: "app", app: m[1] });
  return /** @type {Target} */ ({ kind: "local", rel });
}

/**
 * @param {string} spec
 * @param {string} fromFile absolute path
 * @returns {Target}
 */
export function resolveTarget(spec, fromFile) {
  if (spec.startsWith(".") || spec.startsWith("/")) {
    const abs = path.resolve(path.dirname(fromFile), spec);
    const rel = path.relative(ROOT, abs).split(path.sep).join("/");
    if (rel.startsWith("..")) return { kind: "outside" };
    return zoneOfPath(rel);
  }
  if (spec.startsWith("node:")) return { kind: "builtin", name: spec };
  const parts = spec.split("/");
  const name = spec.startsWith("@") ? `${parts[0]}/${parts[1]}` : (parts[0] ?? spec);
  const ws = /^@khu\/(.+)$/.exec(name);
  if (ws) return ws[1] === "web" ? { kind: "app", app: "web" } : { kind: "workspace", pkg: ws[1] ?? "" };
  if (BUILTINS.has(name)) return { kind: "builtin", name };
  return { kind: "external", name };
}

const BUILTINS = new Set(["fs", "path", "url", "os", "crypto", "child_process", "http", "https", "net", "stream", "util", "worker_threads", "events", "buffer", "module", "process", "zlib", "assert", "vm", "tty", "dgram", "dns", "readline", "perf_hooks"]);

/** @param {string} filename */
function sourceZone(filename) {
  const rel = path.relative(ROOT, filename).split(path.sep).join("/");
  const zone = zoneOfPath(rel);
  return { rel, zone, isTest: TEST_FILE.test(rel) };
}

/**
 * The policy. Returns an error message, or null when the reference is allowed.
 * @param {ReturnType<typeof sourceZone>} src
 * @param {Target} t
 * @param {boolean} typeOnly
 */
function check(src, t, typeOnly) {
  const { zone, isTest } = src;

  const hebcal = t.kind === "external" && HEBCAL.test(t.name);
  if (hebcal && !isTest) return "@hebcal is GPL: import it in *.test.ts files only (CLAUDE.md).";

  if (zone.kind === "workspace") {
    const me = zone.pkg;
    const arrows = /** @type {Record<string, string[]>} */ (ARROWS)[me] ?? [];
    if (t.kind === "outside") return "packages/ may not import files outside the repository.";
    if (t.kind === "app") return "Nothing imports apps/ (ARCHITECTURE 2).";
    if (t.kind === "local") {
      if (isTest) return null; // e.g. docs/reference vectors
      return `packages/${me} may not import ${t.rel}: only its own files and the packages its arrows allow (ARCHITECTURE 2).`;
    }
    if (t.kind === "builtin") return isTest ? null : "packages/ run in the browser: no Node built-ins outside test files.";
    if (t.kind === "workspace") {
      if (t.pkg === me) return null;
      if (!arrows.includes(t.pkg)) return `packages/${me} → packages/${t.pkg} is not an arrow in ARCHITECTURE section 2.`;
      if (me === "calendar" && !typeOnly) return "packages/calendar may import types only from packages/time (ARCHITECTURE 2).";
      return null;
    }
    // external
    if (DRAWING.test(t.name)) return `Only apps/web draws: packages/ may not import ${t.name} (ARCHITECTURE 2).`;
    if (t.name === ASTRONOMY && me !== "ephemeris") return "Only packages/ephemeris calls astronomy-engine (ARCHITECTURE 7.3).";
    if (me === "calendar") {
      if (isTest && CALENDAR_TEST_TOOLS.test(t.name)) return null;
      return `packages/calendar has no dependencies except packages/time types (ARCHITECTURE 2): ${t.name}.`;
    }
    if (isTest && hebcal) return null;
    return null;
  }

  if (zone.kind === "app") {
    if (t.kind === "external" && t.name === ASTRONOMY) return "apps/web reaches astronomy-engine only through packages/ephemeris (ARCHITECTURE 7.3).";
    return null;
  }
  return null;
}

/** @param {any} node */
function literalSource(node) {
  if (!node) return null;
  if (node.type === "Literal" && typeof node.value === "string") return node.value;
  if (node.type === "TemplateLiteral" && node.expressions.length === 0) return node.quasis[0]?.value.cooked ?? null;
  return undefined; // not statically known
}

/** @type {import("eslint").Rule.RuleModule} */
const boundaries = {
  meta: { type: "problem", schema: [], docs: { description: "Import boundaries of ARCHITECTURE section 2" } },
  create(context) {
    const src = sourceZone(context.filename);
    /** @param {any} node @param {string | null | undefined} spec @param {boolean} typeOnly */
    const report = (node, spec, typeOnly) => {
      if (spec === null) return;
      if (spec === undefined) {
        if (src.zone.kind === "workspace") context.report({ node, message: "packages/: a module name must be a literal so its boundary can be checked." });
        return;
      }
      const msg = check(src, resolveTarget(spec, context.filename), typeOnly);
      if (msg) context.report({ node, message: msg });
    };
    /** @param {any} node */
    const allTypeSpecifiers = (node) =>
      node.importKind === "type" ||
      node.exportKind === "type" ||
      (node.specifiers?.length > 0 && node.specifiers.every((/** @type {any} */ s) => s.importKind === "type" || s.exportKind === "type"));
    return {
      ImportDeclaration: (node) => report(node, literalSource(node.source), allTypeSpecifiers(node)),
      ExportNamedDeclaration: (node) => node.source && report(node, literalSource(node.source), allTypeSpecifiers(node)),
      ExportAllDeclaration: (node) => report(node, literalSource(node.source), /** @type {any} */ (node).exportKind === "type"),
      ImportExpression: (node) => report(node, literalSource(node.source), false),
      CallExpression: (node) => {
        if (node.callee.type === "Identifier" && node.callee.name === "require") report(node, literalSource(node.arguments[0]), false);
      },
      /** @param {any} node */
      TSImportEqualsDeclaration: (node) => {
        if (node.moduleReference?.type === "TSExternalModuleReference") report(node, literalSource(node.moduleReference.expression), node.importKind === "type");
      },
      /** @param {any} node */
      TSImportType: (node) => {
        const arg = node.argument?.type === "TSLiteralType" ? node.argument.literal : node.argument;
        report(node, literalSource(arg), true);
      },
    };
  },
};

/**
 * References to a global name that no code in the file declares: unresolved
 * names plus uses of globals ESLint pre-declares (ES built-ins, configured globals).
 * @param {any} context @param {any} program
 */
function globalReferences(context, program) {
  let scope = context.sourceCode.getScope(program);
  while (scope.upper) scope = scope.upper;
  const refs = [...scope.through];
  for (const v of scope.variables) if (v.defs.length === 0) refs.push(...v.references);
  return refs;
}

/** Browser-only globals that packages/ may not touch (ARCHITECTURE 2). */
export const DOM_GLOBALS = new Set([
  "window", "self", "document", "navigator", "location", "history", "screen", "frames", "parent", "top", "opener",
  "localStorage", "sessionStorage", "indexedDB", "caches", "cookieStore",
  "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "Worker", "SharedWorker", "ServiceWorker", "BroadcastChannel", "postMessage",
  "requestAnimationFrame", "cancelAnimationFrame", "requestIdleCallback", "cancelIdleCallback",
  "addEventListener", "removeEventListener", "dispatchEvent",
  "alert", "confirm", "prompt", "open", "close", "print", "matchMedia", "getComputedStyle", "getSelection", "devicePixelRatio",
  "innerWidth", "innerHeight", "outerWidth", "outerHeight", "scrollX", "scrollY",
  "Image", "Audio", "Option", "OffscreenCanvas", "ImageData", "ImageBitmap", "createImageBitmap",
  "Element", "Node", "NodeList", "Document", "DocumentFragment", "Window", "Event", "CustomEvent", "EventTarget",
  "MutationObserver", "ResizeObserver", "IntersectionObserver", "DOMParser", "XMLSerializer",
  "WebGLRenderingContext", "WebGL2RenderingContext", "CanvasRenderingContext2D", "GPU",
]);
const isDomName = (/** @type {string} */ n) => DOM_GLOBALS.has(n) || /^(HTML|SVG)\w*Element$/.test(n);
const GLOBAL_OBJECTS = new Set(["globalThis", "global", "window", "self"]);

/** @type {import("eslint").Rule.RuleModule} */
const noDom = {
  meta: { type: "problem", schema: [], docs: { description: "No DOM under packages/" } },
  create(context) {
    return {
      "Program:exit"(program) {
        for (const ref of globalReferences(context, program)) {
          const n = ref.identifier.name;
          if (isDomName(n)) context.report({ node: ref.identifier, message: `No DOM under packages/: ${n} (ARCHITECTURE 2).` });
        }
      },
      MemberExpression(node) {
        if (node.object.type !== "Identifier" || !GLOBAL_OBJECTS.has(node.object.name)) return;
        const p = node.computed ? (node.property.type === "Literal" ? String(node.property.value) : null) : node.property.type === "Identifier" ? node.property.name : null;
        if (p === null || isDomName(p)) context.report({ node, message: `No DOM under packages/: ${node.object.name}.${p ?? "[…]"} (ARCHITECTURE 2).` });
      },
    };
  },
};

const INTEGER_MATH = /^(floor|trunc|ceil|abs|sign|max|min|imul)$/;
const FLOAT_NUMBER_PROPS = /^(parseFloat|EPSILON|MIN_VALUE|MAX_VALUE|NaN|POSITIVE_INFINITY|NEGATIVE_INFINITY)$/;
const FLOAT_GLOBALS = new Set(["parseFloat", "Float32Array", "Float64Array", "Float16Array", "Infinity", "NaN"]);
const FLOAT_METHODS = /^(toFixed|toPrecision|toExponential)$/;

/** @type {import("eslint").Rule.RuleModule} */
const calendarIntegers = {
  meta: { type: "problem", schema: [], docs: { description: "packages/calendar uses integer arithmetic only (SPEC-RAMBAM 1.1)" } },
  create(context) {
    const msg = (/** @type {string} */ what) => `packages/calendar uses integer arithmetic only (SPEC-RAMBAM 1.1): ${what}.`;
    /** @param {any} node */
    const isIntegerDivisionCall = (node) => {
      const p = node.parent;
      return (
        p?.type === "CallExpression" &&
        p.arguments[0] === node &&
        p.callee.type === "MemberExpression" &&
        !p.callee.computed &&
        p.callee.object.type === "Identifier" &&
        p.callee.object.name === "Math" &&
        p.callee.property.type === "Identifier" &&
        /^(floor|trunc|ceil)$/.test(p.callee.property.name)
      );
    };
    return {
      Literal(node) {
        if (typeof node.value === "number" && /[.eE]/.test(node.raw ?? "") && !/^0[xXoObB]/.test(node.raw ?? "")) context.report({ node, message: msg(`float literal ${node.raw}`) });
      },
      BinaryExpression(node) {
        if (node.operator === "/" && !isIntegerDivisionCall(node)) context.report({ node, message: msg("wrap division in Math.floor, Math.trunc or Math.ceil") });
        if (node.operator === "**") {
          const r = node.right;
          if (!(r.type === "Literal" && typeof r.value === "number" && Number.isInteger(r.value) && r.value >= 0)) context.report({ node, message: msg("** needs a non-negative integer literal exponent") });
        }
      },
      AssignmentExpression(node) {
        if (node.operator === "/=" || node.operator === "**=") context.report({ node, message: msg(node.operator) });
      },
      MemberExpression(node) {
        const obj = node.object.type === "Identifier" ? node.object.name : null;
        const prop = node.computed ? null : node.property.type === "Identifier" ? node.property.name : null;
        if (obj === "Math" && (prop === null || !INTEGER_MATH.test(prop))) context.report({ node, message: msg(`Math.${prop ?? "[…]"}`) });
        if (obj === "Number" && (prop === null || FLOAT_NUMBER_PROPS.test(prop))) context.report({ node, message: msg(`Number.${prop ?? "[…]"}`) });
        if (prop && FLOAT_METHODS.test(prop)) context.report({ node, message: msg(prop) });
      },
      CallExpression(node) {
        if (node.callee.type === "Identifier" && node.callee.name === "Number") context.report({ node, message: msg("Number() can produce a float; use parseInt") });
      },
      "Program:exit"(program) {
        for (const ref of globalReferences(context, program)) {
          if (FLOAT_GLOBALS.has(ref.identifier.name)) context.report({ node: ref.identifier, message: msg(ref.identifier.name) });
        }
      },
    };
  },
};

/** The name of a non-computed or string-literal member property, or null. */
const propName = (/** @type {any} */ m) =>
  m.type !== "MemberExpression" ? null : m.computed ? (m.property.type === "Literal" ? String(m.property.value) : null) : m.property.type === "Identifier" ? m.property.name : null;
/** `world.clock`, or anything inside it such as `world.clock.jd`. */
const isWorldClock = (/** @type {any} */ n) => {
  for (let m = n; m && m.type === "MemberExpression"; m = m.object) {
    if (propName(m) === "clock" && m.object.type === "Identifier" && m.object.name === "world") return true;
  }
  return false;
};

/** @type {import("eslint").Rule.RuleModule} */
const clockGate = {
  meta: { type: "problem", schema: [], docs: { description: "Only the gate in clock.ts assigns world.clock (ARCHITECTURE 3.1)" } },
  create(context) {
    const message = "Change the clock through writeClock, lockClock or unlockClock in world/clock.ts (ARCHITECTURE 3.1).";
    return {
      AssignmentExpression(node) {
        if (isWorldClock(node.left)) context.report({ node, message });
      },
      UpdateExpression(node) {
        if (isWorldClock(node.argument)) context.report({ node, message });
      },
    };
  },
};

export default {
  meta: { name: "eslint-plugin-khu" },
  rules: { boundaries, "no-dom": noDom, "calendar-integers": calendarIntegers, "clock-gate": clockGate },
};
