/**
 * The Jinlabs mark: Lucide's conical flask, half full of amber. Animated, it
 * sends up small 人 (jin, "person") as bubbles.
 *
 * The one source for every rendering of it: the React components in
 * src/components/mark.tsx, and public/logo.svg, public/favicon.svg and the PNG
 * icons, which `pnpm images` writes with `markSvg`. Plain data and string
 * building only, so the Node script can import it as is.
 *
 * Lucide's 24×24 grid and 2-unit round stroke, so it sits with the icons
 * around it. The outline follows the theme (ink on light, paper on dark);
 * the liquid is amber in both. The classic mark is in ./mark-classic.ts.
 */
// With the extension, so Node can run it for `pnpm images`
import { COLORS, JIN } from "./mark-classic.ts"

export { COLORS }

/** The flask, as Lucide draws it: neck, walls and a rounded base. */
export const FLASK =
  "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"
/** The inside of the flask, which the liquid is clipped to. */
export const INSIDE = `${FLASK} Z`
/** The rim across the top of the neck. */
export const RIM = "M8.5 2h7"
export const STROKE = 2
/** The liquid line: Lucide's own, halfway up the body. */
export const LEVEL = 15

/**
 * 人 for the bubbles: the classic mark's brush strokes, with the middle of
 * their box and their height, to scale them down around.
 */
export const BUBBLE_JIN = {
  outlines: JIN.map((s) => s.outline),
  centre: { x: 33.77, y: 36.47 },
  height: 31.54,
} as const

/*
 * The animated mark's liquid: a row of soft crests at the liquid line, wide
 * enough to slide one wavelength left and loop seamlessly, and deep enough
 * to fill the flask when it tilts. The static mark keeps a flat line.
 */
export const WAVELENGTH = 7
const AMPLITUDE = 0.25

export function wave(level = LEVEL, from = -14, to = 42) {
  const half = WAVELENGTH / 2
  let d = `M${from} ${level} q${half / 2} ${-AMPLITUDE} ${half} 0`
  for (let x = from + half; x < to; x += half) d += ` t${half} 0`
  return `${d} V40 H${from} Z`
}

/** The animated mark's bubbles, like the page liquid's: empty, with a rim,
 * and a small 人 inside. Where each starts, and its radius. */
export const BUBBLES = [
  [9, 20.3, 1.3],
  [15, 20.5, 1.45],
] as const
/** How tall a bubble's 人 is, against the bubble's radius. */
export const JIN_IN_BUBBLE = 1.1

/** A bubble's 人, as SVG paths placed at (x, y), `size` units tall. */
export function bubbleTransform(x: number, y: number, size: number) {
  const { centre, height } = BUBBLE_JIN
  return `translate(${x} ${y}) scale(${size / height}) translate(${-centre.x} ${-centre.y})`
}

interface MarkSvgOptions {
  /** `auto` follows the OS setting with a media query (favicon, logo). */
  theme?: "auto" | "light" | "dark"
  /** Fill behind the mark, for icons that must be opaque. */
  background?: string
  /** Space around the mark, as a fraction of its size (maskable icons). */
  padding?: number
  size?: number
}

/** The static mark as a standalone SVG document. */
export function markSvg({
  theme = "auto",
  background,
  padding = 0,
  size = 64,
}: MarkSvgOptions = {}) {
  const p = 24 * padding
  const box = 24 + 2 * p
  const line = theme === "dark" ? COLORS.paper : COLORS.ink
  const style =
    theme === "auto"
      ? `<style>.l{stroke:${COLORS.ink}}@media (prefers-color-scheme: dark){.l{stroke:${COLORS.paper}}}</style>`
      : `<style>.l{stroke:${line}}</style>`
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-p} ${-p} ${box} ${box}" width="${size}" height="${size}" role="img" aria-label="Jinlabs">`,
    style,
    background
      ? `<rect x="${-p}" y="${-p}" width="${box}" height="${box}" fill="${background}"/>`
      : "",
    `<clipPath id="inside"><path d="${INSIDE}"/></clipPath>`,
    `<rect clip-path="url(#inside)" x="0" y="${LEVEL}" width="24" height="${24 - LEVEL}" fill="${COLORS.amber}"/>`,
    `<g class="l" fill="none" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round"><path d="${FLASK}"/><path d="${RIM}"/></g>`,
    `</svg>`,
  ].join("")
}
