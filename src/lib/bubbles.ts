/**
 * The bubbles in the page's liquid, kept here rather than made up in the
 * shader so that a tap can find one and pop it. Units are the shader's:
 * height-normalised, y from 0 at the bottom of the liquid upwards.
 *
 * Bubbles are born at the bottom, rise with a slight wobble, and pop when
 * they reach the surface or are tapped. Some (ESCAPE) break through the
 * surface instead and float on up, swaying, behind the header and off the
 * top of the page, where they are dropped without a pop. A pop takes
 * POP_FOR seconds: the ring swells and fades and a spray of droplets flies
 * out (drawn by the shader from `pop`, 0 to 1).
 */

/** The most alive at once: the shader has this many slots. */
export const MAX_BUBBLES = 16
/** How long a pop lasts, in seconds. */
export const POP_FOR = 0.35
/** The share of bubbles that break through the surface and float up. */
const ESCAPE = 1 / 3
/** How far an escaped bubble sways, once well clear of the surface. */
const SWAY = 0.012
/** Bubbles born per second for each unit of width (one screen height). */
const BIRTHS = 0.35
/** The shine: a short arc just inside the rim, as if the light caught it.
 * Centred around the upper left (angles anticlockwise from the right, y
 * up), give or take SHINE_SPREAD, so every bubble is lit from one side; its
 * length is between the two SHINE_SWEEP. Radians. */
const SHINE_AT = (3 * Math.PI) / 4
const SHINE_SPREAD = 0.7
const SHINE_SWEEP = [1.4, 2.4] as const

export type Bubble = {
  /** Where it was born across, and where it is now, with the wobble. */
  home: number
  x: number
  y: number
  r: number
  /** Rise speed, per second. */
  speed: number
  phase: number
  /** Where its shine is centred, and how long the arc is (radians). */
  shine: number
  sweep: number
  /** Whether it breaks through the surface rather than popping there. */
  free: boolean
  /** Null while it is whole; 0 to 1 while it pops. */
  pop: number | null
}

type Random = () => number

function born(width: number, y: number, random: Random): Bubble {
  const home = 0.02 + random() * Math.max(0, width - 0.04)
  return {
    home,
    x: home,
    y,
    r: 0.01 + random() * 0.008,
    speed: 0.012 + random() * 0.018,
    phase: random() * Math.PI * 2,
    shine: SHINE_AT + (random() * 2 - 1) * SHINE_SPREAD,
    sweep: SHINE_SWEEP[0] + random() * (SHINE_SWEEP[1] - SHINE_SWEEP[0]),
    free: random() < ESCAPE,
    pop: null,
  }
}

/** A few bubbles already on their way up, for a still frame. */
export function seedBubbles(
  width: number,
  surface: number,
  random: Random = Math.random
) {
  const count = Math.min(MAX_BUBBLES, Math.round(width * 4))
  return Array.from({ length: count }, () =>
    born(width, random() * surface * 0.85, random)
  )
}

/**
 * Moves the bubbles on by `dt` seconds: they rise (faster by `speedUp`
 * when shaken), wobble, pop at the `surface`, and new ones are born at
 * `rate` times the usual pace. Changes `bubbles` in place.
 */
export function stepBubbles(
  bubbles: Bubble[],
  {
    dt,
    time,
    width,
    surface,
    ceiling = 1,
    slope = 0,
    carry = 0,
    speedUp = 1,
    rate = 1,
  }: {
    dt: number
    time: number
    width: number
    surface: number
    /** The top of the drawing area: an escaped bubble wholly above it is
     * gone. */
    ceiling?: number
    /** The surface's lean, rise over run. Bubbles rise square to it, the
     * way that is really up, so on a tilted phone they drift towards the
     * raised edge. */
    slope?: number
    /** Sideways movement of the liquid, per second, that sweeps the
     * bubbles along with it: a slosh, a jolt. */
    carry?: number
    speedUp?: number
    rate?: number
  },
  random: Random = Math.random
) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i]
    if (b.pop !== null) {
      b.pop += dt / POP_FOR
      if (b.pop >= 1) bubbles.splice(i, 1)
      continue
    }
    const rise = b.speed * speedUp * dt
    b.y += rise
    // The surface where it is, as it leans about the middle
    const here = surface + slope * (b.x - width / 2)
    // Out of the liquid, the slosh no longer sweeps it along
    const aloft = Math.min(1, Math.max(0, (b.y - here) / 0.15))
    b.home += -slope * rise + carry * (1 - aloft) * dt
    // Swept off either side: gone, as if it left the flask's wall
    if (b.home < -b.r || b.home > width + b.r) {
      bubbles.splice(i, 1)
      continue
    }
    // A slight wobble in the liquid; out of it, a slow sway that grows as
    // it floats clear of the surface
    b.x =
      b.home +
      0.003 * Math.sin(time * 2.2 + b.phase) +
      SWAY * aloft * Math.sin(time * 0.9 + b.phase)
    if (b.free) {
      if (b.y - b.r >= ceiling) bubbles.splice(i, 1)
    } else if (b.y + b.r > here - 0.012) {
      // Clear of the waves' crests, so it never pokes out of the top
      b.pop = 0
    }
  }
  const births = BIRTHS * width * rate * dt
  if (bubbles.length < MAX_BUBBLES && random() < births) {
    const b = born(width, 0, random)
    b.y = -b.r
    bubbles.push(b)
  }
}

/** Fills every free slot with a new bubble somewhere below the surface: a
 * burst, for the Konami party. */
export function burstBubbles(
  bubbles: Bubble[],
  width: number,
  surface: number,
  random: Random = Math.random
) {
  while (bubbles.length < MAX_BUBBLES) {
    bubbles.push(born(width, random() * surface * 0.7, random))
  }
}

/**
 * The whole bubble nearest (x, y), if one is within `reach` of its edge:
 * what a click there would pop, and so where the cursor shows a hand.
 */
export function bubbleAt(bubbles: Bubble[], x: number, y: number, reach = 0) {
  let nearest: Bubble | null = null
  let best = Infinity
  for (const b of bubbles) {
    if (b.pop !== null) continue
    const gap = Math.hypot(b.x - x, b.y - y) - b.r
    if (gap <= reach && gap < best) {
      best = gap
      nearest = b
    }
  }
  return nearest
}

/** Pops the bubble at (x, y), as `bubbleAt` finds it. Returns whether one
 * popped. */
export function popAt(bubbles: Bubble[], x: number, y: number, reach = 0) {
  const hit = bubbleAt(bubbles, x, y, reach)
  if (hit) hit.pop = 0
  return hit !== null
}

/** Writes the bubbles into the shader's slots: x, y, r, pop (0 if whole);
 * an empty slot has r = 0. */
export function packBubbles(bubbles: Bubble[], out: Float32Array) {
  out.fill(0)
  bubbles.slice(0, MAX_BUBBLES).forEach((b, i) => {
    out.set([b.x, b.y, b.r, b.pop ?? 0], i * 4)
  })
  return out
}

/** Writes each bubble's shine into its slot: angle, sweep. */
export function packShines(bubbles: Bubble[], out: Float32Array) {
  out.fill(0)
  bubbles.slice(0, MAX_BUBBLES).forEach((b, i) => {
    out.set([b.shine, b.sweep], i * 2)
  })
  return out
}
