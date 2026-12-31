import { expect, test } from "@playwright/test"

import { frameRate, liquidReady, party, stubAnalytics } from "./helpers"

// A phone, in the installed Chrome: touch, and the visible area of an
// iPhone 13 with Safari's bars
test.use({
  viewport: { width: 390, height: 664 },
  isMobile: true,
  hasTouch: true,
})

test.beforeEach(async ({ page }) => stubAnalytics(page))

test("fits on one screen", async ({ page }) => {
  await page.goto("/")
  const { content, screen } = await page.evaluate(() => ({
    content: document.documentElement.scrollHeight,
    screen: window.innerHeight,
  }))
  expect(content).toBeLessThanOrEqual(screen)
})

test("shows only the first sentence of the description", async ({ page }) => {
  await page.goto("/")
  const intro = page.locator("main p")
  await expect(intro).toContainText("specialising in front-end engineering")
  await expect(intro.getByText("It builds websites")).toBeHidden()
})

test("keeps the footer on one line at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 664 })
  await page.goto("/")
  const footer = page.locator("footer > div")
  const { scroll, client, height } = await footer.evaluate((row) => ({
    scroll: row.scrollWidth,
    client: row.clientWidth,
    height: row.getBoundingClientRect().height,
  }))
  expect(scroll).toBeLessThanOrEqual(client)
  // py-8 and one line of text: two would be over 100px
  expect(height).toBeLessThan(100)
})

test("a tap on the copyright line reaches the privacy page", async ({
  page,
}) => {
  await page.goto("/")
  await page.getByRole("button", { name: /company details/ }).tap()
  await page
    .locator("[data-slot=popover-content]")
    .getByRole("link", { name: "Privacy" })
    .tap()
  await expect(page).toHaveURL("/privacy")
})

test("swiping the Konami arrows throws the party", async ({ page }) => {
  await page.goto("/")
  await liquidReady(page)
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    })
  const swipe = async (dx: number, dy: number) => {
    const [x, y] = [195, 400]
    // Start, one move and end: few events, so it stays quick (a swipe must
    // take under 0.7s) even while the page is busy drawing in software
    await touch("touchStart", x, y)
    await touch("touchMove", x + dx, y + dy)
    await touch("touchEnd")
  }
  const [up, down, left, right] = [
    [0, -150],
    [0, 150],
    [-120, 0],
    [120, 0],
  ] as const
  // One after another, as the code is a sequence
  for (const [dx, dy] of [up, up, down, down, left, right, left, right]) {
    // oxlint-disable-next-line no-await-in-loop
    await swipe(dx, dy)
  }
  const fps = `liquid at ${await frameRate(page)} frames a second`
  await expect
    .poll(() => party(page), { message: `the party starts (${fps})` })
    .toBeGreaterThan(0)
})
