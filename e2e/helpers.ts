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

/** Waits for the liquid to be running, with its probe in place. */
export async function liquidReady(page: Page) {
  await page.waitForFunction(() => "liquidProbe" in window)
}
