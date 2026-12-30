import type { Page } from "@playwright/test"

import type { LiquidProbe } from "../src/components/liquid-background"

/** Vercel serves its analytics script only once deployed: stub it, so its
 * 404 isn't an error. */
export async function stubAnalytics(page: Page) {
  await page.route("**/_vercel/**", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" })
  )
}

/** The page liquid's whole bubbles, in CSS pixels (see `LiquidProbe`). */
export function bubbles(page: Page) {
  return page.evaluate(() =>
    (window as unknown as { liquidProbe: LiquidProbe }).liquidProbe.bubbles()
  )
}

/** How strong the Konami party is, 0 to 1. */
export function party(page: Page) {
  return page.evaluate(() =>
    (window as unknown as { liquidProbe: LiquidProbe }).liquidProbe.party()
  )
}

/** Frames the liquid has drawn so far. */
export function frames(page: Page) {
  return page.evaluate(() =>
    (window as unknown as { liquidProbe: LiquidProbe }).liquidProbe.frames()
  )
}

/** Waits for the liquid to draw `count` more frames: what it shows (the
 * cursor, say) changes only on its next frame, which can be a while off
 * when it renders in software. */
export async function nextFrames(page: Page, count = 2) {
  const now = await frames(page)
  await page.waitForFunction(
    (target) =>
      (
        window as unknown as { liquidProbe: LiquidProbe }
      ).liquidProbe.frames() >= target,
    now + count
  )
}

/** How many frames the liquid draws in a second, here: for failure
 * messages, as it runs slowly where it renders in software. */
export async function frameRate(page: Page) {
  const before = await frames(page)
  await page.waitForTimeout(1000)
  return (await frames(page)) - before
}

/** Waits for the liquid to be running, with its probe in place. */
export async function liquidReady(page: Page) {
  await page.waitForFunction(() => "liquidProbe" in window)
}

/** The liquid draws every pixel of its canvas each frame. Without a GPU, as
 * on CI's runners, that is done in software, so its tests use a smaller
 * page than the default 1280×720. */
export const LIQUID_VIEWPORT = { width: 800, height: 600 }
