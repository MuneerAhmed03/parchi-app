import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60000,
  use: { baseURL: "http://127.0.0.1:13000" },
  webServer: [
    {
      command: "node ../parchi/dist/index.js",
      url: "http://127.0.0.1:18082/health/ready",
      env: {
        PORT: "18082",
        APP_ORIGIN: "http://127.0.0.1:13000",
        REDIS_URL: process.env.TEST_REDIS_URL || "redis://127.0.0.1:6379/15",
      },
    },
    {
      command: "next start -H 127.0.0.1 -p 13000",
      url: "http://127.0.0.1:13000",
    },
  ],
});
