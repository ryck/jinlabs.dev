import { AxeBuilder } from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import { mf2 } from "microformats-parser"

import { stubAnalytics } from "./helpers"

const TITLE = "Jinlabs — Thoughtful front-end engineering"
const EMAIL = "info@jinlabs.dev"

test.beforeEach(async ({ page }) => stubAnalytics(page))

test("the prerendered HTML carries the content and metadata", async ({
  request,
}) => {
  const html = await (await request.get("/")).text()
  expect(html).toContain(`<title>${TITLE}</title>`)
  expect(html).toContain('<html lang="en-GB"')
  expect(html).toContain('property="og:locale" content="en_GB"')
  // The heading's words are spans, for the reveal
  const [, heading] = /<h1[^>]*>(.*?)<\/h1>/s.exec(html) ?? []
  expect(heading?.replace(/<[^>]+>/g, "")).toBe(
    "Thoughtful front-end engineering"
  )
  expect(html).toContain(`href="mailto:${EMAIL}?subject=Hello%2C%20Jinlabs"`)
  // One URL for the page everywhere: canonical, og:url, sitemap, h-card
  expect(html).toContain('<link rel="canonical" href="https://jinlabs.dev/"')
  expect(html).toContain(
    'href="https://ryck.dev" target="_blank" rel="author noreferrer"'
  )
  expect(html).toContain('property="og:url" content="https://jinlabs.dev/"')
  expect(html).toContain(
    'property="og:image" content="https://jinlabs.dev/og.gif"'
  )
  expect(html).toContain(
    'property="og:video" content="https://jinlabs.dev/og.mp4"'
  )
  expect(html).toContain(
    'property="og:video:secure_url" content="https://jinlabs.dev/og.mp4"'
  )

  const [, json] =
    /<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s.exec(html) ??
    []
  expect(JSON.parse(json ?? "{}")).toMatchObject({
    "@type": "Organization",
    "@id": "https://jinlabs.dev/#organization",
    name: "Jinlabs",
    url: "https://jinlabs.dev/",
    email: EMAIL,
    foundingDate: "2012",
    legalName: "Jinlabs Ltd",
    founder: { "@id": "https://ryck.dev/#person" },
    identifier: { value: "07928306" },
    sameAs: [
      "https://find-and-update.company-information.service.gov.uk/company/07928306",
    ],
    address: { postalCode: "SW16 5FP" },
  })
})

for (const colorScheme of ["dark", "light"] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme })

    test("loads without errors", async ({ page }) => {
      const errors: string[] = []
      page.on("pageerror", (error) => errors.push(error.message))
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text())
      })
      await page.goto("/")
      await expect(page).toHaveTitle(TITLE)
      await page.waitForLoadState("networkidle")
      expect(errors).toEqual([])
    })

    test("has no accessibility violations", async ({ page }) => {
      await page.goto("/")
      // Once the intro has played, so nothing is caught mid-fade
      await page.waitForTimeout(3000)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([])
    })
  })
}

test("T then T toggles the theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto("/")
  const html = page.locator("html")
  await expect(html).toHaveClass(/dark/)
  // Once the page has started, and with it the shortcut
  await expect(page.locator("main [data-flask-surge]")).toBeAttached()
  await expect(async () => {
    await page.keyboard.press("t")
    await page.keyboard.press("t")
    await expect(html).not.toHaveClass(/dark/, { timeout: 500 })
  }).toPass()
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("light")
})

test("the first Tab shows a link that skips to the content", async ({
  page,
}) => {
  await page.goto("/")
  const skip = page.getByRole("link", { name: "Skip to content" })
  await expect(skip).not.toBeInViewport()
  await page.keyboard.press("Tab")
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  // Not under the sticky header: the link itself is what's at its centre
  await expect
    .poll(() =>
      skip.evaluate((link) => {
        const box = link.getBoundingClientRect()
        const x = box.x + box.width / 2
        const y = box.y + box.height / 2
        return document.elementFromPoint(x, y) === link
      })
    )
    .toBe(true)
  await page.keyboard.press("Enter")
  await expect(page.locator("#content")).toBeFocused()
})

test("the theme toggle switches and remembers", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto("/")
  const html = page.locator("html")
  await expect(html).toHaveClass(/dark/)
  await page.getByRole("button", { name: "Toggle theme" }).click()
  await expect(html).not.toHaveClass(/dark/)
  await page.reload()
  await expect(html).not.toHaveClass(/dark/)
})

test("the copy button copies the address and says so", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/")
  await page.getByRole("button", { name: `Copy ${EMAIL}` }).click()
  await expect(page.locator("output")).toHaveText("Copied")
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL)
})

test("the name explains itself on hover", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "jinlabs", exact: true }).hover()
  // Base UI's tooltip popup carries no tooltip role
  await expect(page.locator("[data-slot=tooltip-content]")).toContainText(
    "人 /dʒɪn/ · Japanese"
  )
})

test("the copyright line shows the company details on hover", async ({
  page,
}) => {
  await page.goto("/")
  const trigger = page.getByRole("button", { name: /company details/ })
  await expect(trigger).toHaveCSS("cursor", "help")
  await trigger.hover()
  const details = page.locator("[data-slot=popover-content]")
  await expect(details).toContainText("Registered in England and Wales")
  await expect(details).toContainText("Company No. 07928306")
  await expect(details).toContainText("17 Jolly Mews, London, SW16 5FP")
})

test("the company details are in the prerendered HTML", async ({ request }) => {
  // Not only in the popover, which is drawn only when opened
  const html = await (await request.get("/")).text()
  const text = html.replace(/<script[\s\S]*?<\/script>/g, "")
  expect(text).toContain("Registered in England and Wales")
  expect(text).toContain("company No. 07928306")
  expect(text).toContain("17 Jolly Mews, London, SW16 5FP")
})

test("bubbles with a 人 rise in the flask", async ({ page }) => {
  await page.goto("/")
  // The first may take a few seconds: births are random, after the intro
  const bubble = page.locator("main [data-flask-bubble]").first()
  await expect(bubble).toBeAttached({ timeout: 30_000 })
  await expect(bubble.locator("g path")).not.toHaveCount(0)
})

test("the prerendered HTML is the company's h-card", async ({ request }) => {
  const html = await (await request.get("/")).text()
  const { items } = mf2(html, { baseUrl: "https://jinlabs.dev/" })
  expect(items).toHaveLength(1)
  expect(items[0]?.type).toEqual(["h-card"])
  expect(items[0]?.properties).toMatchObject({
    name: ["Jinlabs"],
    org: ["Jinlabs Ltd"],
    url: ["https://jinlabs.dev/"],
    logo: ["https://jinlabs.dev/icon-512.png"],
    email: [`mailto:${EMAIL}`],
    note: [expect.stringContaining("UK-based software consultancy")],
    adr: [
      expect.objectContaining({
        type: ["h-adr"],
        properties: {
          "street-address": ["17 Jolly Mews"],
          locality: ["London"],
          "postal-code": ["SW16 5FP"],
          "country-name": ["United Kingdom"],
        },
      }),
    ],
  })
})

test("/favicon.ico is there, for what asks for it by name", async ({
  request,
}) => {
  const response = await request.get("/favicon.ico")
  expect(response.status()).toBe(200)
  const icon = await response.body()
  // An ICO: reserved 0, type 1 (icon), then its three sizes
  expect([...icon.subarray(0, 6)]).toEqual([0, 0, 1, 0, 3, 0])
  const html = await (await request.get("/")).text()
  expect(html).toContain('<link rel="icon" href="/favicon.ico" sizes="32x32"/>')
})

test("llms.txt sums the company up for AI tools", async ({ request }) => {
  const response = await request.get("/llms.txt")
  expect(response.ok()).toBe(true)
  expect(response.headers()["content-type"]).toContain("text/plain")
  const text = await response.text()
  expect(
    text.startsWith("# Jinlabs\n\n> Thoughtful front-end engineering.")
  ).toBe(true)
  expect(text).toContain(`- [Email](mailto:${EMAIL})`)
  expect(text).toContain("company number 07928306")
})

test("the contact card is the company's vCard", async ({ request }) => {
  const card = await (await request.get("/jinlabs.vcf")).text()
  expect(card.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n")).toBe(true)
  expect(card).toContain("\r\nORG:Jinlabs Ltd\r\n")
  expect(card).toContain("\r\nPHOTO;ENCODING=b;TYPE=PNG:")
})

test("the privacy page has its own title and URL", async ({ request }) => {
  const html = await (await request.get("/privacy")).text()
  expect(html).toContain("<title>Privacy · Jinlabs</title>")
  expect(html).toContain(
    '<link rel="canonical" href="https://jinlabs.dev/privacy"'
  )
  expect(html).toContain(
    'property="og:url" content="https://jinlabs.dev/privacy"'
  )
  expect(html).toContain("is the data controller for jinlabs.dev")
})

test("the company details popover links to the privacy page", async ({
  page,
}) => {
  await page.goto("/")
  await page.getByRole("button", { name: /company details/ }).hover()
  await page
    .locator("[data-slot=popover-content]")
    .getByRole("link", { name: "Privacy" })
    .click()
  await expect(page).toHaveURL("/privacy")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy")
})

for (const colorScheme of ["dark", "light"] as const) {
  test(`the privacy page has no accessibility violations (${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto("/privacy")
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([])
  })
}

// As Vercel serves it: 404.html, with a 404 status, at the missing address
for (const colorScheme of ["dark", "light"] as const) {
  test(`a missing address gets the site's 404 page (${colorScheme})`, async ({
    page,
  }) => {
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text())
    })
    await page.route("**/no-such-page", (route) =>
      route.fulfill({
        status: 404,
        contentType: "text/html; charset=utf-8",
        path: "dist/client/404.html",
      })
    )
    await page.emulateMedia({ colorScheme })
    await page.goto("/no-such-page")
    await expect(page).toHaveTitle("Page not found · Jinlabs")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "This experiment didn’t pan out."
    )
    await page.waitForLoadState("networkidle")
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([])
    // Only the 404 status the test itself served
    expect(errors.filter((error) => !error.includes("404"))).toEqual([])
    await page.getByRole("link", { name: "Home" }).click()
    await expect(page).toHaveURL("/")
  })
}
