// @ts-check
/**
 * Lint rules, including the import boundaries of ARCHITECTURE section 2.
 * The boundary rules live in tools/eslint-plugin-khu.js;
 * tests/lint/boundaries.test.ts proves each one fires.
 *
 * Note: typescript-eslint parses with TypeScript 6.0 (it does not support 7 yet);
 * type checking itself runs on TypeScript 7 (see docs/STATUS.md).
 */
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import khu from "./tools/eslint-plugin-khu.js";

const ALL_SOURCE = "**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}";

export default tseslint.config(
  {
    ignores: ["**/node_modules/**", "**/dist/**", "docs/**", "**/playwright-report/**", "**/test-results/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: [ALL_SOURCE],
    languageOptions: { parser: tseslint.parser, ecmaVersion: 2023, sourceType: "module" },
    plugins: { khu },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/no-non-null-assertion": "off",
      // Every module reference, resolved to where it lands: arrows, drawing, astronomy-engine, Hebcal.
      "khu/boundaries": "error",
    },
  },

  // The clock has one gate (ARCHITECTURE 3.1): nothing but world/clock.ts assigns world.clock, tests included.
  {
    files: [`apps/web/${ALL_SOURCE}`],
    ignores: ["apps/web/src/world/clock.ts"],
    rules: { "khu/clock-gate": "error" },
  },

  // packages/ (any package, now or later, source and tests): no DOM.
  {
    files: [`packages/${ALL_SOURCE}`],
    rules: { "khu/no-dom": "error" },
  },

  // packages/calendar source: integers only (SPEC-RAMBAM 1.1).
  {
    files: [`packages/calendar/${ALL_SOURCE}`],
    ignores: ["**/*.test.*"],
    rules: { "khu/calendar-integers": "error" },
  },

  // Plain JavaScript config files run in Node.
  {
    files: ["*.{js,mjs,cjs}", "tools/**/*.js"],
    languageOptions: { globals: { process: "readonly", console: "readonly" } },
  },
);
