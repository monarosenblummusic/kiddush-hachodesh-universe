import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/src/**/*.test.ts", "apps/web/src/**/*.test.ts", "tests/**/*.test.ts", "data/build/**/*.test.ts", "content/**/*.test.ts"],
    environment: "node",
    testTimeout: 30_000,
  },
});
