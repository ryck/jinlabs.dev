/**
 * Writes every rendering of the mark into public/ from the one source,
 * src/lib/mark.ts:
 *
 * - logo.svg and favicon.svg: the outline follows the OS theme by media query
 * - apple-touch-icon.png, icon-192.png, icon-512.png: the dark mark on ink,
 *   opaque, padded to the maskable safe zone
 *
 * Run after changing the mark: `pnpm images`. Needs Playwright's Chromium.
 */
import { writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"

import { COLORS, markSvg } from "../src/lib/mark.ts"

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), "../public")

const svg = markSvg()
writeFileSync(resolve(PUBLIC, "logo.svg"), `${svg}\n`)
writeFileSync(resolve(PUBLIC, "favicon.svg"), `${svg}\n`)

/**
 * Maskable icons keep their content inside the central 80% circle, so the
 * mark is padded to fit it; the same padding reads well as a touch icon.
 */
const ICONS = [
  ["apple-touch-icon.png", 180],
  ["icon-192.png", 192],
  ["icon-512.png", 512],
] as const

const browser = await chromium.launch()
try {
  await Promise.all(
    ICONS.map(async ([file, size]) => {
      const page = await browser.newPage({
        viewport: { width: size, height: size },
      })
      await page.setContent(
        `<body style="margin:0">${markSvg({ theme: "dark", background: COLORS.ink, padding: 0.18, size })}</body>`
      )
      await page.locator("svg").screenshot({ path: resolve(PUBLIC, file) })
    })
  )
} finally {
  await browser.close()
}
