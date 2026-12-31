/**
 * Writes every rendering of the mark into public/ from the one source,
 * src/lib/mark.ts:
 *
 * - logo.svg and favicon.svg: the outline follows the OS theme by media query
 * - apple-touch-icon.png, icon-192.png, icon-512.png: the dark mark on ink,
 *   opaque, padded to the maskable safe zone
 * - favicon.ico: the same at 16, 32 and 48px, less padded, for whatever
 *   asks for /favicon.ico or can't show the SVG
 * - og.gif and og.mp4: the animated Open Graph card (scripts/og.ts), played
 *   once. The video is the same frames, for apps that only animate
 *   `og:video` (Telegram). Both open on the finished card, which is all some
 *   sites (X) show; then the flask fades out, draws and fills again, and
 *   stops. The text stays still throughout.
 *
 * Run after changing the mark or the copy: `pnpm images`. Needs Playwright's
 * Chromium and ffmpeg on PATH.
 */
import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"

import { COLORS, markSvg } from "../src/lib/mark.ts"
import { OG, ogHtml, SETTLED } from "./og.ts"

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), "../public")

/** The card's frames per second, and how long each part of the loop runs. */
const FPS = 15
const HOLD = 1.2
const FADE = 0.4

const count = (seconds: number) => Math.round(seconds * FPS)

/** The frames as (clock time, curtain): the finished card held still, the
 * flask fading out, then its intro from the start to the finished card. */
function timeline() {
  const frames: [number, number][] = []
  for (let i = 0; i < count(HOLD); i++) frames.push([SETTLED, 0])
  for (let i = 0; i < count(FADE); i++) {
    frames.push([SETTLED, (i + 1) / count(FADE)])
  }
  for (let i = 0; i <= count(SETTLED); i++) frames.push([i / FPS, 0])
  return frames
}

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

/** The favicon.ico's sizes: one an icon can't follow the OS theme, so the
 * dark mark on ink, as the PNG icons, with less padding at these sizes. */
const ICO_SIZES = [16, 32, 48]

/** PNGs in an ICO container, which every browser since IE's last reads. */
function ico(images: Buffer[], sizes: number[]) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(1, 2) // an icon, not a cursor
  header.writeUInt16LE(images.length, 4)
  let offset = 6 + 16 * images.length
  const entries = images.map((image, i) => {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(sizes[i]!, 0) // width
    entry.writeUInt8(sizes[i]!, 1) // height
    entry.writeUInt16LE(1, 4) // colour planes
    entry.writeUInt16LE(32, 6) // bits per pixel
    entry.writeUInt32LE(image.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += image.length
    return entry
  })
  return Buffer.concat([header, ...entries, ...images])
}

async function render(size: number, padding: number) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
  })
  await page.setContent(
    `<body style="margin:0">${markSvg({ theme: "dark", background: COLORS.ink, padding, size })}</body>`
  )
  const image = await page.locator("svg").screenshot()
  await page.close()
  return image
}

const browser = await chromium.launch()
try {
  const icons = await Promise.all(ICO_SIZES.map((size) => render(size, 0.08)))
  writeFileSync(resolve(PUBLIC, "favicon.ico"), ico(icons, ICO_SIZES))

  await Promise.all(
    ICONS.map(async ([file, size]) => {
      writeFileSync(resolve(PUBLIC, file), await render(size, 0.18))
    })
  )

  const og = await browser.newPage({ viewport: OG })
  await og.setContent(ogHtml())
  await og.evaluate(() => document.fonts.ready)
  const dir = mkdtempSync(join(tmpdir(), "og-"))
  try {
    for (const [index, [time, curtain]] of timeline().entries()) {
      // Every animation paused at the same moment on the one clock
      // oxlint-disable-next-line no-await-in-loop -- frames are in order
      await og.evaluate(
        ([ms, cover]) => {
          for (const a of document.getAnimations()) {
            a.pause()
            a.currentTime = ms
          }
          document.body.style.setProperty("--curtain", String(cover))
        },
        [time * 1000, curtain] as const
      )
      const file = join(dir, `${String(index).padStart(4, "0")}.png`)
      // oxlint-disable-next-line no-await-in-loop -- frames are in order
      await og.screenshot({ path: file })
    }
    const input = ["-v", "error", "-y", "-framerate", String(FPS)]
    const frames = ["-i", join(dir, "%04d.png")]
    execFileSync("ffmpeg", [
      ...input,
      ...frames,
      "-vf",
      "split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5",
      // Played once: it stops on the finished card
      "-loop",
      "-1",
      resolve(PUBLIC, "og.gif"),
    ])
    execFileSync("ffmpeg", [
      ...input,
      ...frames,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-an",
      resolve(PUBLIC, "og.mp4"),
    ])
  } finally {
    rmSync(dir, { recursive: true })
  }
} finally {
  await browser.close()
}
