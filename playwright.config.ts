import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:3100/kokkai-note/",
    trace: "retain-on-failure",
  },
  // 対応するブラウザ（NFR-010）。Chromium で Chrome、Edge、Android Chrome を、
  // WebKit で Safari、iOS Safari を、Gecko で Firefox を確かめる。
  // Chromium のほかは、全画面を開く確かめ（compatibility.spec.ts）だけを動かす
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
    {
      name: "desktop-firefox",
      use: { ...devices["Desktop Firefox"] },
      testMatch: "compatibility.spec.ts",
    },
    {
      name: "desktop-webkit",
      use: { ...devices["Desktop Safari"] },
      testMatch: "compatibility.spec.ts",
    },
    {
      name: "mobile-webkit",
      use: { ...devices["iPhone 15"] },
      testMatch: "compatibility.spec.ts",
    },
  ],
  webServer: {
    command: "pnpm build && pnpm start --port 3100",
    url: "http://127.0.0.1:3100/kokkai-note/",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
