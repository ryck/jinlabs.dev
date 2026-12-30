import { expect, test } from "@playwright/test"

import { bubbles, frames, liquidReady, party } from "./helpers"

// Temporary: what the liquid looks like on CI's runner
test("diagnose the liquid", async ({ page }) => {
  const logs: string[] = []
  page.on("console", (m) => logs.push(`${m.type()}: ${m.text()}`))
  page.on("pageerror", (e) => logs.push(`pageerror: ${e.message}`))
  await page.setViewportSize({ width: 800, height: 600 })
  await page.goto("/")
  await liquidReady(page)
  await page.waitForTimeout(8000)
  const before = { frames: await frames(page), bubbles: await bubbles(page) }
  for (const key of [
    "ArrowUp",
    "ArrowUp",
    "ArrowDown",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ArrowLeft",
    "ArrowRight",
    "b",
    "a",
  ]) {
    // oxlint-disable-next-line no-await-in-loop
    await page.keyboard.press(key)
  }
  await page.waitForTimeout(1500)
  const state = await page.evaluate(() => ({
    canvas: document.querySelector("canvas")?.getBoundingClientRect().toJSON(),
    size: [
      document.querySelector("canvas")?.width,
      document.querySelector("canvas")?.height,
    ],
    gl: (() => {
      const c = document.createElement("canvas").getContext("webgl")
      const d = c?.getExtension("WEBGL_debug_renderer_info")
      return d ? c?.getParameter(d.UNMASKED_RENDERER_WEBGL) : String(!!c)
    })(),
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    focus: document.hasFocus(),
    active: document.activeElement?.tagName,
    ua: navigator.userAgent,
  }))
  const after = {
    frames: await frames(page),
    bubbles: (await bubbles(page)).length,
    party: await party(page),
  }
  expect(
    false,
    JSON.stringify({
      before: {
        frames: before.frames,
        bubbles: before.bubbles.map((b) => [
          Math.round(b.x),
          Math.round(b.y),
          Math.round(b.r),
          b.free,
        ]),
      },
      after,
      state,
      logs,
    })
  ).toBe(true)
})
