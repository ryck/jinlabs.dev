/**
 * The Open Graph card, as an HTML page for scripts/images.ts to capture
 * (1200×630): the wordmark, the tagline, the description and a line of
 * facts, beside the animated mark. Dark, like the app icons, so it reads in
 * any feed. Fonts are the site's own, inlined.
 *
 * Everything moves with CSS animations on one clock, replaying the site's
 * intro: the flask draws and fills, and the copy comes in word by word. No
 * 人 bubbles: the card is plainer than the page. The script steps that clock
 * frame by frame, so the frames are exact, not a screen recording.
 */
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"

import {
  COLORS,
  FLASK,
  INSIDE,
  RIM,
  STROKE,
  WAVELENGTH,
  wave,
} from "../src/lib/mark.ts"
import { site } from "../src/lib/site.ts"

const require = createRequire(import.meta.url)

function font(pkg: string, file: string) {
  const path = require.resolve(`${pkg}/files/${file}`)
  return `data:font/woff2;base64,${readFileSync(path).toString("base64")}`
}

export const OG = { width: 1200, height: 630 } as const

/** When the intro has finished and the card is complete, in seconds. */
export const SETTLED = 3.2

const MUTED = "#a3a3a3"

function animatedMark() {
  return `<svg class="mark" viewBox="0 0 24 24">
  <clipPath id="inside"><path d="${INSIDE}"/></clipPath>
  <g clip-path="url(#inside)">
    <g class="bob"><g class="rise" style="--i:2">
      <path class="wave" d="${wave()}" fill="${COLORS.amber}"/>
    </g></g>
  </g>
  <g fill="none" stroke="${COLORS.paper}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round">
    <path class="draw" style="--i:0" pathLength="1" d="${FLASK}"/>
    <path class="draw" style="--i:1.3" pathLength="1" d="${RIM}"/>
  </g>
</svg>`
}

/** Word by word, as the site's tagline comes in. */
function words(text: string) {
  return text
    .split(" ")
    .map((w, i) => `<span class="reveal" style="--r:${i}">${w}</span>`)
    .join(" ")
}

export function ogHtml() {
  const count = site.tagline.split(" ").length
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(${font("@fontsource-variable/inter", "inter-latin-wght-normal.woff2")}) format("woff2"); font-weight: 100 900; }
@font-face { font-family: Mono; src: url(${font("@fontsource-variable/jetbrains-mono", "jetbrains-mono-latin-wght-normal.woff2")}) format("woff2"); font-weight: 100 800; }
* { box-sizing: border-box; margin: 0; }
body { width: ${OG.width}px; height: ${OG.height}px; background: ${COLORS.ink}; color: ${COLORS.paper}; font-family: Inter; overflow: hidden; position: relative; }

.text { position: absolute; left: 88px; top: 50%; translate: 0 -50%; width: 700px; }
.brand { font-family: Mono; font-size: 40px; font-weight: 500; letter-spacing: -0.01em; }
.accent { color: ${COLORS.amber}; }
h1 { margin-top: 34px; font-size: 72px; font-weight: 600; letter-spacing: -0.035em; line-height: 1.04; }
.description { margin-top: 28px; font-size: 25px; line-height: 1.45; color: ${MUTED}; }
.facts { margin-top: 30px; font-family: Mono; font-size: 21px; color: ${MUTED}; }
.mark { position: absolute; right: 60px; top: 50%; translate: 0 -50%; width: 340px; height: 340px; }

/* The site's copy reveal (globals.css .reveal), on the same clock */
.reveal { display: inline-block; animation: reveal 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: calc(0.9s + var(--r, 0) * 0.07s); }
@keyframes reveal { from { opacity: 0; transform: translateY(0.4em); filter: blur(6px); } }

/* The mark (globals.css .flask-*) */
.draw { stroke-dasharray: 1 2; animation: draw 0.5s cubic-bezier(0.65, 0, 0.35, 1) both; animation-delay: calc(var(--i) * 0.35s); }
@keyframes draw { from { stroke-dashoffset: 1.05; } to { stroke-dashoffset: 0; } }
.rise { transform-box: fill-box; animation: rise 0.8s cubic-bezier(0.34, 1.4, 0.64, 1) both; animation-delay: calc(var(--i) * 0.35s); }
@keyframes rise { from { transform: translateY(9px); } to { transform: none; } }
.bob { animation: bob 3.2s ease-in-out 2s infinite alternate both; }
@keyframes bob { to { transform: translateY(-0.5px); } }
.wave { animation: wave 3.6s linear infinite; }
@keyframes wave { to { transform: translateX(-${WAVELENGTH}px); } }

/* Between loops, the card fades to ink and back */
.curtain { position: absolute; inset: 0; background: ${COLORS.ink}; opacity: var(--curtain, 0); }
</style></head><body>
<div class="text">
  <div class="brand reveal" style="--r:-4">${site.nameLead}<span class="accent">${site.nameAccent}</span></div>
  <h1>${words(site.tagline)}</h1>
  <p class="description reveal" style="--r:${count + 1}">${site.description}</p>
  <p class="facts reveal" style="--r:${count + 3}">${site.url.replace(/^https:\/\//, "")} · UK-based · Since ${site.founded}</p>
</div>
${animatedMark()}
<div class="curtain"></div>
</body></html>`
}
