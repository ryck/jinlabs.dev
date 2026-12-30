import { expect, test, type Page } from "@playwright/test"

import {
  bubbles,
  frameRate,
  LIQUID_VIEWPORT,
  liquidReady,
  nextFrames,
  party,
  stubAnalytics,
} from "./helpers"

test.use({ viewport: LIQUID_VIEWPORT })

test.beforeEach(async ({ page }) => stubAnalytics(page))

/** Long enough for the first bubbles to be born and rise into view. The
 * liquid moves on per frame drawn, so where it renders in software (CI)
 * and slowly, its bubbles take that much longer. */
const BUBBLE_WAIT = { timeout: 45_000 }

/** The deepest whole bubble wholly inside the liquid: the one least likely
 * to reach the surface and pop before the test acts on it. Just-born ones,
 * still partly under the footer's edge, are left out. */
async function deepBubble(page: Page) {
  const bottom = await page
    .locator("main")
    .evaluate((main) => main.getBoundingClientRect().bottom)
  const whole = (await bubbles(page)).filter(
    (b) => !b.free && b.y + b.r < bottom - 4
  )
  return whole.reduce<(typeof whole)[number] | undefined>(
    (deepest, b) => (!deepest || b.y > deepest.y ? b : deepest),
    undefined
  )
}

test("a bubble shows a hand, and pops when clicked", async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto("/")
  await liquidReady(page)
  const main = page.locator("main")
  const fps = `liquid at ${await frameRate(page)} frames a second`

  // The page starts without bubbles, and the first take a few seconds to
  // rise wholly into the liquid. They keep rising as the test runs, so aim
  // afresh until the hand shows
  await expect
    .poll(
      async () => {
        const bubble = await deepBubble(page)
        if (!bubble) return ""
        await page.mouse.move(bubble.x, bubble.y)
        await nextFrames(page)
        return main.evaluate((el) => getComputedStyle(el).cursor)
      },
      { ...BUBBLE_WAIT, message: `a bubble shows a hand (${fps})` }
    )
    .toBe("pointer")

  // Click one, and it is gone from where it was
  await expect
    .poll(
      async () => {
        const bubble = await deepBubble(page)
        if (!bubble) return false
        await page.mouse.click(bubble.x, bubble.y)
        await nextFrames(page)
        return (await bubbles(page)).every(
          (b) => Math.hypot(b.x - bubble.x, b.y - bubble.y) > b.r + 2
        )
      },
      { ...BUBBLE_WAIT, message: `a clicked bubble pops (${fps})` }
    )
    .toBe(true)
})

test("typing the Konami code throws the party, then it ends", async ({
  page,
}) => {
  await page.goto("/")
  await liquidReady(page)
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
    // One after another, as the code is a sequence
    // oxlint-disable-next-line no-await-in-loop
    await page.keyboard.press(key)
  }
  const fps = `liquid at ${await frameRate(page)} frames a second`
  await expect
    .poll(() => party(page), { message: `the party starts (${fps})` })
    .toBeGreaterThan(0.5)
  // The flask joins in: its liquid surges up
  await expect
    .poll(() =>
      page
        .locator("[data-flask-surge]")
        .evaluate((g) =>
          Number.parseFloat(getComputedStyle(g).translate.split(" ")[1] ?? "0")
        )
    )
    .toBeLessThan(-5)
  // It lasts five seconds
  await expect.poll(() => party(page), { timeout: 8000 }).toBe(0)
})

test("under reduced motion, nothing animates", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await page.waitForTimeout(500)
  const running = await page.evaluate(
    () =>
      document.getAnimations().filter((a) => a.playState === "running").length
  )
  expect(running).toBe(0)
  // And the liquid is drawn once, without its running loop
  expect(await page.evaluate(() => "liquidProbe" in window)).toBe(false)
})
