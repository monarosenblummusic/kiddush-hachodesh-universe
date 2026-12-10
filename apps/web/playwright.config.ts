import { defineConfig, devices } from "@playwright/test";
import { PICTURE_SPECS } from "./e2e/pictureSpecs.ts";

const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
// CI splits the suite in two jobs (.github/workflows/ci.yml): the mid and high tier picture tests, and the rest.
const part = process.env.E2E_PART;
const pictures = PICTURE_SPECS.map((f) => `**/${f}`);

export default defineConfig({
  testDir: "e2e",
  ...(part === "pictures" ? { testMatch: pictures } : part === "main" ? { testIgnore: pictures } : {}),
  // On GitHub's runners the mid and high tiers draw in software at a frame or two a second, and since U3 the high
  // tier's 120,000 stars push its picture tests past a minute there (they take 20–50 s on a desktop machine). The
  // limit is time only: no assertion changes (STATUS, U3 re-audit, CI note).
  timeout: process.env.CI ? 150_000 : 60_000,
  retries: process.env.CI ? 1 : 0,
  // A test.only left in a spec would skip the rest of the suite in CI (audit S4).
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:4173",
    trace: "off",
    // A failed test keeps its last picture, so a failure only CI sees can be looked at.
    screenshot: "only-on-failure",
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      // Software WebGL so headless runs draw the sky.
      args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "pnpm build && pnpm preview",
    url: "http://localhost:4173",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
