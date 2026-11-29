import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { defineConfig } from "@playwright/test";

process.env.QA_FLOW_BROWSER_PASSWORD ??= randomBytes(24).toString("hex");
process.env.QA_FLOW_INGEST_TOKEN ??= randomBytes(32).toString("hex");

export default defineConfig({
  testDir: "./tests/qa-flow",
  outputDir: "./test-results/qa-flow",
  timeout: 90_000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:55440",
    viewport: { width: 1440, height: 1000 },
    launchOptions: { executablePath: process.env.QA_FLOW_BROWSER_PATH },
  },
  webServer: [
    {
      command: "node --import tsx test/qa-flow-server.ts",
      cwd: resolve(process.cwd(), "../backend"),
      url: "http://127.0.0.1:55439/health",
      timeout: 120_000,
      stdout: "pipe",
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 55440",
      env: { NEXT_PUBLIC_API_URL: "http://127.0.0.1:55439" },
      url: "http://127.0.0.1:55440/login",
      timeout: 120_000,
    },
  ],
});
