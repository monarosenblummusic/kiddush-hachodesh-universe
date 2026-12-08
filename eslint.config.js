// @ts-check
/**
 * Lint rules, including the import boundaries of ARCHITECTURE section 2.
 * tests/lint/boundaries.test.ts proves each rule fires.
 *
 * Note: typescript-eslint parses with TypeScript 6.0 (it does not support 7 yet);
 * type checking itself runs on TypeScript 7 (see docs/STATUS.md).
 */
import js from "@eslint/js";
import tseslint from "typescript-eslint";

const DRAWING = [
  { name: "three", message: "Only apps/web draws (ARCHITECTURE 2)." },
  { name: "react", message: "Only apps/web uses React (ARCHITECTURE 2)." },
  { name: "react-dom", message: "Only apps/web uses React (ARCHITECTURE 2)." },
  { name: "@khu/web", message: "Nothing imports apps/web (ARCHITECTURE 2)." },
];
const DRAWING_PATTERNS = [
  { regex: "^three/", message: "Only apps/web draws (ARCHITECTURE 2)." },
  { regex: "^@react-three/", message: "Only apps/web draws (ARCHITECTURE 2)." },
  { regex: "apps/web", message: "Nothing imports apps/web (ARCHITECTURE 2)." },
];
const HEBCAL = { name: "@hebcal/core", message: "@hebcal/core is GPL: import it in *.test.ts files only (CLAUDE.md)." };
const ASTRONOMY = { regex: "^astronomy-engine", message: "Only packages/ephemeris calls astronomy-engine (ARCHITECTURE 7.3)." };

const HEBCAL_DYNAMIC = [
  {
    selector: "ImportExpression[source.value='@hebcal/core']",
    message: HEBCAL.message,
  },
  {
    selector: "CallExpression[callee.name='require'][arguments.0.value='@hebcal/core']",
    message: HEBCAL.message,
  },
];

const DOM_GLOBALS = ["window", "document", "navigator", "localStorage", "sessionStorage", "location", "HTMLElement", "requestAnimationFrame"].map(
  (name) => ({ name, message: "No DOM under packages/ (ARCHITECTURE 2)." }),
);

/** Which workspace packages each package may import (the arrows of ARCHITECTURE 2). */
const ALLOWED = {
  time: [],
  frames: ["time"],
  ephemeris: ["time", "frames"],
  physics: ["time"],
  lessons: ["time"],
};

/** @param {string[]} allowed */
const workspaceRule = (allowed) => ({
  regex: allowed.length ? `^@khu/(?!(${allowed.join("|")})$)` : "^@khu/",
  message: "This import is not one of the arrows in ARCHITECTURE section 2.",
});

/** @param {object[]} paths @param {object[]} patterns */
const restrict = (paths, patterns) => ({
  "no-restricted-imports": "off",
  "@typescript-eslint/no-restricted-imports": ["error", { paths, patterns }],
});

export default tseslint.config(
  {
    ignores: ["**/node_modules/**", "**/dist/**", "docs/**", "**/playwright-report/**", "**/test-results/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2023, sourceType: "module" },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/no-non-null-assertion": "off",
      ...restrict([HEBCAL], []),
      "no-restricted-syntax": ["error", ...HEBCAL_DYNAMIC],
    },
  },

  // packages/: no drawing, no DOM, only the allowed arrows.
  ...Object.entries(ALLOWED).map(([pkg, allowed]) => ({
    files: [`packages/${pkg}/**/*.ts`],
    rules: {
      ...restrict(
        [...DRAWING, HEBCAL, { name: "react", message: "Only apps/web uses React." }],
        [...DRAWING_PATTERNS, workspaceRule(allowed), ...(pkg === "ephemeris" ? [] : [ASTRONOMY])],
      ),
      "no-restricted-globals": ["error", ...DOM_GLOBALS],
    },
  })),

  // packages/calendar: nothing but packages/time types, and integers only (SPEC-RAMBAM 1.1).
  {
    files: ["packages/calendar/**/*.ts"],
    rules: {
      ...restrict(
        [...DRAWING, HEBCAL],
        [
          ...DRAWING_PATTERNS,
          { regex: "^(?!\\.|@khu/time$)", message: "packages/calendar has no dependencies except packages/time types (ARCHITECTURE 2)." },
          { regex: "^@khu/time$", allowTypeImports: true, message: "packages/calendar may import types only from packages/time." },
        ],
      ),
      "no-restricted-globals": ["error", ...DOM_GLOBALS],
      "no-restricted-syntax": [
        "error",
        ...HEBCAL_DYNAMIC,
        {
          selector: "Literal[raw=/^\\d*\\.\\d|^\\d+\\.?\\d*[eE]/]",
          message: "packages/calendar uses integer arithmetic only: no float literals (SPEC-RAMBAM 1.1).",
        },
        {
          selector: "MemberExpression[object.name='Math'][property.name=/^(sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|sqrt|cbrt|pow|exp|expm1|log|log2|log10|log1p|hypot|random|fround)$/]",
          message: "packages/calendar uses integer arithmetic only (SPEC-RAMBAM 1.1).",
        },
      ],
    },
  },

  // Test files under packages/: may use @hebcal/core and test tooling, still may not draw.
  {
    files: ["packages/**/*.test.ts"],
    rules: {
      ...restrict(DRAWING, DRAWING_PATTERNS),
      "no-restricted-syntax": "off",
    },
  },

  // apps/web draws, but reaches astronomy-engine only through packages/ephemeris.
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    rules: restrict([HEBCAL], [ASTRONOMY]),
  },
  {
    files: ["apps/web/**/*.test.{ts,tsx}", "apps/web/e2e/**/*.ts"],
    rules: restrict([], [ASTRONOMY]),
  },
);
