/**
 * The classic Jinlabs mark, kept for reference and not used on the site: a
 * conical flask, full of amber to halfway up the neck, with a brush-drawn 人
 * (jin, "person") submerged in it. The current mark is in ./mark.ts, which
 * borrows 人 from here for its bubbles.
 *
 * The one source for every rendering of it: the React components in
 * src/components/mark.tsx, and public/logo.svg, public/favicon.svg and the PNG
 * icons, which `pnpm images` writes with `markSvg`. Plain data and string
 * building only, so the Node script can import it as is.
 *
 * 64×64 grid. The flask outline and rim follow the theme (ink on light, paper
 * on dark); the liquid, the white gap around 人 and 人 itself are fixed, so
 * the inside of the flask is the same in both.
 */

/** The flask: neck, then straight walls into small-radius corners. */
export const FLASK =
  "M25.5 4 V15 L3.85 55.1 Q2.6 57.5 5.4 57.5 H58.6 Q61.4 57.5 60.15 55.1 L38.5 15 V4"
/** The inside of the flask, which the liquid is clipped to. */
export const INSIDE = `${FLASK} Z`
/** The rim: a solid block across the top of the neck, in step with the walls. */
export const RIM = { x: 18.5, y: 1.75, width: 27, height: 5.5, rx: 1 } as const
/** The flask wall: thin, like glass; 3 starts to break up at 16px. */
export const STROKE = 3.5
/** The liquid line: halfway up the visible neck. */
export const LEVEL = 11
/** The white gap around 人, either side of its edge. */
export const GAP = 1.6

/**
 * 人 as two brush strokes, 丿 then ㇏, in stroke order, sat so its gap clears
 * the walls and floor by about two units. `outline` is the filled
 * shape; `spine` its centreline, which the animation draws along; `max` its
 * widest point. Generated once from a centreline and a pressure profile.
 */
export const JIN = [
  {
    outline:
      "M27.37 23.45C26.88 24.4 27.63 25.4 27.61 26.38C27.6 27.37 27.46 28.36 27.28 29.37C27.09 30.38 26.82 31.4 26.51 32.44C26.19 33.48 25.82 34.54 25.37 35.61C24.92 36.68 24.41 37.76 23.8 38.85C23.19 39.94 22.4 40.95 21.72 42.15C21.05 43.34 20.5 44.69 19.75 46.03C19 47.36 17.63 49.33 17.21 50.13C16.8 50.93 17.13 50.71 17.25 50.83C17.37 50.95 17.16 51.34 17.95 50.87C18.74 50.39 20.74 48.97 22 47.97C23.26 46.97 24.54 45.99 25.53 44.86C26.51 43.74 27.2 42.43 27.92 41.23C28.64 40.02 29.28 38.81 29.85 37.61C30.42 36.41 30.91 35.21 31.33 34.02C31.74 32.82 32.06 31.62 32.34 30.45C32.62 29.27 32.81 28.09 33.02 26.94C33.23 25.79 34.01 24.59 33.59 23.55C33.18 22.51 31.57 20.71 30.53 20.7C29.49 20.68 27.85 22.5 27.37 23.45Z",
    spine: "M30.48 23.5C30.48 31.81 27.13 41.15 17.58 50.5",
    max: 6.23,
  },
  {
    outline:
      "M28.49 33.14C28.62 33.76 29.23 35.09 29.58 36.07C29.93 37.04 30.18 38.09 30.62 39C31.05 39.91 31.66 40.7 32.19 41.52C32.71 42.35 33.23 43.15 33.76 43.93C34.29 44.7 34.81 45.47 35.38 46.18C35.94 46.89 36.52 47.57 37.14 48.18C37.76 48.79 38.43 49.37 39.1 49.83C39.77 50.3 40.63 50.7 41.17 50.97C41.71 51.23 41.93 51.3 42.33 51.45C42.74 51.59 43.17 51.72 43.57 51.83C43.98 51.95 44.38 52.05 44.78 52.11C45.18 52.18 45.58 52.27 45.97 52.23C46.36 52.19 46.76 52.04 47.13 51.87C47.5 51.69 47.84 51.42 48.18 51.19C48.51 50.95 48.81 50.65 49.14 50.45C49.47 50.24 49.92 50.15 50.15 49.97C50.38 49.79 50.55 49.55 50.52 49.38C50.49 49.21 50.24 49.04 49.97 48.95C49.7 48.85 49.25 48.92 48.91 48.81C48.58 48.7 48.24 48.47 47.95 48.28C47.66 48.1 47.4 47.85 47.16 47.67C46.92 47.49 46.73 47.32 46.52 47.21C46.31 47.1 46.12 47.1 45.91 47.03C45.7 46.96 45.49 46.89 45.27 46.79C45.05 46.69 44.84 46.57 44.58 46.42C44.31 46.27 44.07 46.1 43.67 45.87C43.27 45.65 42.67 45.37 42.16 45.08C41.64 44.78 41.12 44.47 40.56 44.09C40.01 43.72 39.41 43.3 38.81 42.82C38.22 42.35 37.59 41.82 36.99 41.24C36.39 40.66 35.78 40.01 35.21 39.33C34.63 38.64 34.15 37.84 33.53 37.12C32.91 36.39 32.11 35.74 31.46 34.98C30.8 34.21 30.04 32.99 29.59 32.56C29.14 32.12 28.96 32.26 28.78 32.36C28.59 32.45 28.36 32.53 28.49 33.14Z",
    spine:
      "M29.04 32.85C32.87 40.12 37.64 46.35 42.42 48.42C45.29 49.98 47.2 49.98 50.06 49.46",
    max: 5.71,
  },
] as const

export const COLORS = {
  ink: "#0a0a0a",
  paper: "#fafafa",
  amber: "#d08700",
  gap: "#ffffff",
} as const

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
export function classicMarkSvg({
  theme = "auto",
  background,
  padding = 0,
  size = 64,
}: MarkSvgOptions = {}) {
  const p = 64 * padding
  const box = 64 + 2 * p
  const line = theme === "dark" ? COLORS.paper : COLORS.ink
  const style =
    theme === "auto"
      ? `<style>.l{stroke:${COLORS.ink}}.f{fill:${COLORS.ink}}@media (prefers-color-scheme: dark){.l{stroke:${COLORS.paper}}.f{fill:${COLORS.paper}}}</style>`
      : `<style>.l{stroke:${line}}.f{fill:${line}}</style>`
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-p} ${-p} ${box} ${box}" width="${size}" height="${size}" role="img" aria-label="Jinlabs">`,
    style,
    background
      ? `<rect x="${-p}" y="${-p}" width="${box}" height="${box}" fill="${background}"/>`
      : "",
    `<clipPath id="inside"><path d="${INSIDE}"/></clipPath>`,
    `<rect clip-path="url(#inside)" x="0" y="${LEVEL}" width="64" height="${64 - LEVEL}" fill="${COLORS.amber}"/>`,
    `<g fill="${COLORS.gap}" stroke="${COLORS.gap}" stroke-width="${GAP * 2}" stroke-linejoin="round">${JIN.map((s) => `<path d="${s.outline}"/>`).join("")}</g>`,
    `<g fill="${COLORS.ink}">${JIN.map((s) => `<path d="${s.outline}"/>`).join("")}</g>`,
    `<path class="l" d="${FLASK}" fill="none" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="miter"/>`,
    `<rect class="f" x="${RIM.x}" y="${RIM.y}" width="${RIM.width}" height="${RIM.height}" rx="${RIM.rx}"/>`,
    `</svg>`,
  ].join("")
}
