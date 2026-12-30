import { defineConfig } from "@playwright/test"

const PORT = 4300

// Browser tests against the production build, run with `pnpm test:e2e`, as
// on ryck.dev. They use the installed Chrome, so no browser download is
// needed (GitHub's runners have it too). In CI the build step has already
// run, so the server only previews it
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `${process.env.CI ? "" : "pnpm build && "}pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // A server already running on the port (say, from a previous run) is used as is
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})
