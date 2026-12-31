import { useEffect, useId, useRef, useState, type SVGProps } from "react"

import { POP_FOR, stepBubbles, type Bubble } from "@/lib/bubbles"
import { PARTY_FOR, partyEnvelope, subscribeParty } from "@/lib/konami"
import {
  BUBBLE_JIN,
  bubbleTransform,
  JIN_IN_BUBBLE,
  FLASK,
  INSIDE,
  LEVEL,
  RIM,
  STROKE,
  wave,
} from "@/lib/mark"
import { subscribeTilt } from "@/lib/tilt"

type MarkProps = SVGProps<SVGSVGElement>

/*
 * Colours. The outline is `currentColor`, so it follows the text colour and
 * with it the theme. The liquid is the palette's amber rather than
 * `--primary`, so the mark stays the same wherever it sits.
 */
const AMBER = "var(--color-amber)"

const step = (i: number) => ({ "--i": i }) as React.CSSProperties

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: STROKE,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

/** The static mark: header, favicons, anywhere it should simply be there. */
export function MarkIcon(props: MarkProps) {
  const inside = useId()
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <clipPath id={inside}>
        <path d={INSIDE} />
      </clipPath>
      <rect
        clipPath={`url(#${inside})`}
        x="0"
        y={LEVEL}
        width="24"
        height={24 - LEVEL}
        fill={AMBER}
      />
      <path d={FLASK} {...line} />
      <path d={RIM} {...line} />
    </svg>
  )
}

const WAVE = wave()

/*
 * The flask's bubbles are the page liquid's (`@/lib/bubbles`): born at the
 * bottom, rising with a wobble, leaning with the liquid, and popping at the
 * surface. That simulation works in the page's units, a screen height to
 * one, so here SCALE of those make one of the flask's (its 24-unit box):
 * a page bubble's radius, 0.01 to 0.018, is 0.75 to 1.35 units here, room
 * for a small 人. None break through the surface, as there is nowhere in
 * the flask for them to float to.
 */
const SCALE = 75
/** Where bubbles are born across, in the flask's units: the middle of the
 * body, so they stay inside the walls as these close in towards the top. */
const ACROSS = [8.5, 15.5] as const
/** The bottom of the inside, and the surface the bubbles pop at: just
 * under the crests of the waves, as the liquid bobs up to 14.5. */
const FLOOR = 21
const POP_LINE = 14.6
/** Births, against the page's own pace for the flask's narrow width: an
 * extra one now and then, on top of the two always rising. */
const RATE = 5
/** How many are always rising, and the most at once. */
const LEAST = 2
const MOST = 3
/** How far the lowest must have risen, in the flask's units, before the
 * next of the LEAST is born: so they rise at different heights. */
const STAGGER = 2.5
/** Radii, in the flask's units: the top of the page's range, so the 人 is
 * easy to see. */
const RADII = [1.1, 1.35] as const
/** The least gap between two bubbles, in the flask's units: as all rise
 * together, at one speed and one lean, two born apart stay apart. */
const APART = 0.8
/** Rise speed, in the simulation's units: the same for all, so none
 * catches up with another, nor drifts into it when the liquid leans. */
const SPEED = 0.02
/** When the first may be born, in ms after the page starts loading: once
 * the liquid has risen (globals.css). */
const START = 2200

/** How much faster a bubble pops here than in the page: at this size a
 * slow pop lingers. */
const POP_FASTER = 2.5

const WIDTH = (ACROSS[1] - ACROSS[0]) / SCALE
/** The surface the bubbles pop at, in the simulation's units, with the
 * liquid raised by `raise` units (the Konami surge). */
const surfaceFor = (raise: number) => (FLOOR - POP_LINE + raise) / SCALE + 0.012

/** A bubble's place in the flask's units (y down), from the simulation's. */
const toFlask = (b: Bubble) => ({
  x: ACROSS[0] + b.x * SCALE,
  y: FLOOR - b.y * SCALE,
  r: b.r * SCALE,
})

/** The shine, as in the page's shader: an arc just inside the rim, tapering
 * at both ends, in segments whose colours run along it like a soap film's
 * and drift with time. */
const SHINE_SEGMENTS = 8

function film(hue: number) {
  const channel = (shift: number) =>
    Math.round(255 * (0.55 + 0.45 * Math.cos(2 * Math.PI * (hue + shift))))
  return `rgb(${channel(0)} ${channel(0.33)} ${channel(0.67)})`
}

function Shine({ b, time }: { b: Bubble; time: number }) {
  const { x, y, r } = toFlask(b)
  const ring = 0.64 * r
  const half = 0.5 * b.sweep
  const segment = (2 * half) / SHINE_SEGMENTS
  return Array.from({ length: SHINE_SEGMENTS }, (_, i) => {
    const from = -half + i * segment
    const mid = from + segment / 2
    // As the shader's taper: whole up to a fifth of the sweep from the
    // middle, gone by half of it
    const along =
      1 -
      Math.min(
        1,
        Math.max(0, (Math.abs(mid) - 0.2 * b.sweep) / (0.3 * b.sweep))
      )
    // Angles run anticlockwise with y up; the flask's y runs down
    const point = (angle: number) =>
      `${(x + ring * Math.cos(b.shine + angle)).toFixed(3)} ${(y - ring * Math.sin(b.shine + angle)).toFixed(3)}`
    return (
      <path
        key={i}
        d={`M${point(from)} A${ring.toFixed(3)} ${ring.toFixed(3)} 0 0 0 ${point(from + segment)}`}
        fill="none"
        stroke={film(mid / b.sweep + time * 0.15 + b.shine)}
        strokeWidth={0.22}
        opacity={along}
      />
    )
  })
}

/** The droplets a pop throws out, as in the page's shader: six, evenly
 * round, starting a little off the upright. */
const DROPLETS = Array.from({ length: 6 }, (_, i) => 0.3 + (i * Math.PI) / 3)

/** How much of the liquid shows inside a bubble, as in the page's shader. */
const INSIDE_LIQUID = 0.1
/** The rim's width, in the flask's units. */
const RIM_WIDTH = 0.15

function FlaskBubble({ b, time }: { b: Bubble; time: number }) {
  const { x, y, r } = toFlask(b)
  if (b.pop === null) {
    return (
      <g data-flask-bubble>
        {/* As in the page: nearly empty, the liquid showing through
            faintly, with a rim of the liquid's amber */}
        <circle cx={x} cy={y} r={r} fill="var(--background)" />
        <circle cx={x} cy={y} r={r} fill={AMBER} opacity={INSIDE_LIQUID} />
        {/* The 人 in the theme's ink, like the outline */}
        <g
          fill="currentColor"
          transform={bubbleTransform(x, y, r * JIN_IN_BUBBLE)}
        >
          {BUBBLE_JIN.outlines.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <Shine b={b} time={time} />
        <circle
          cx={x}
          cy={y}
          r={r}
          fill="none"
          stroke={AMBER}
          strokeWidth={RIM_WIDTH}
        />
      </g>
    )
  }
  // Popping, as in the page: the inside fills back in with the liquid, the
  // rim swells and fades, and six droplets fly out
  const pop = b.pop
  const fade = 1 - pop
  return (
    <g fill={AMBER}>
      <circle cx={x} cy={y} r={r} fill="var(--background)" opacity={fade} />
      <circle
        cx={x}
        cy={y}
        r={r * (1 + 0.8 * pop)}
        fill="none"
        stroke={AMBER}
        strokeWidth={RIM_WIDTH}
        opacity={fade}
      />
      {DROPLETS.map((angle) => {
        const reach = r * (1.2 + 1.8 * pop)
        return (
          <circle
            key={angle}
            cx={x + reach * Math.cos(angle)}
            cy={y - reach * Math.sin(angle)}
            r={0.12 * (1 + fade)}
            opacity={fade}
          />
        )
      })}
    </g>
  )
}

/** Each bubble's key, as the simulation's bubbles carry no id. */
const keys = new WeakMap<Bubble, number>()
let nextKey = 0
const keyOf = (b: Bubble) => {
  let key = keys.get(b)
  if (key === undefined) {
    key = nextKey++
    keys.set(b, key)
  }
  return key
}

type Frame = {
  time: number
  /** A copy of each bubble as it is this frame, with its key. */
  bubbles: { key: number; b: Bubble }[]
}

/**
 * The flask's bubbles, run by the page liquid's simulation once hydrated;
 * none in the prerendered page, nor under `prefers-reduced-motion`. `lean`
 * is the flask's liquid's lean, rise over run, which the bubbles rise
 * square to.
 */
function FlaskBubbles({
  lean,
  raised,
}: {
  lean: React.RefObject<number>
  /** How far the Konami surge has raised the liquid, in the flask's units. */
  raised: React.RefObject<number>
}) {
  const [frame, setFrame] = useState<Frame>({ time: 0, bubbles: [] })

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const bubbles: Bubble[] = []
    let request = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (now >= START) {
        // Fewer than LEAST rising, and the lowest well on its way: one is
        // born now
        const whole = bubbles.filter((b) => b.pop === null)
        const lowest = Math.min(...whole.map((b) => b.y))
        const due = whole.length < LEAST && lowest * SCALE >= STAGGER
        stepBubbles(bubbles, {
          dt,
          time: now / 1000,
          width: WIDTH,
          surface: surfaceFor(raised.current),
          slope: lean.current,
          // High enough that a birth is certain
          rate: due ? Infinity : RATE,
        })
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i]
          // Nowhere in the flask to float to: every one pops at the
          // surface, and all rise together
          b.free = false
          b.speed = SPEED
          // And pops faster than in the page
          if (b.pop === null) continue
          b.pop += ((POP_FASTER - 1) * dt) / POP_FOR
          if (b.pop >= 1) bubbles.splice(i, 1)
        }
        // A bubble just born (the last): bigger than the page's, and it
        // stays only if there is room for it
        const newborn = bubbles.at(-1)
        if (newborn && newborn.y < 0 && !keys.has(newborn)) {
          newborn.r = (RADII[0] + Math.random() * (RADII[1] - RADII[0])) / SCALE
          newborn.y = -newborn.r
          const others = bubbles.slice(0, -1)
          const crowded =
            others.filter((b) => b.pop === null).length >= MOST ||
            others.some(
              (b) =>
                Math.hypot(b.home - newborn.home, b.y - newborn.y) * SCALE <
                (b.r + newborn.r) * SCALE + APART
            )
          if (crowded) bubbles.pop()
        }
      }
      setFrame({
        time: now / 1000,
        bubbles: bubbles.map((b) => ({ key: keyOf(b), b: { ...b } })),
      })
      request = requestAnimationFrame(loop)
    }
    request = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(request)
  }, [lean, raised])

  return (
    <g className="flask-bubbles">
      {frame.bubbles.map(({ key, b }) => (
        <FlaskBubble key={key} b={b} time={frame.time} />
      ))}
    </g>
  )
}

/**
 * The mark, animated: the flask draws, the rim follows, the liquid rises to
 * halfway, then its surface waves, its level bobs gently and small 人 drift
 * up through it, so the mark is never quite still. The drawing and the
 * liquid are CSS (globals.css), so they start with the first paint of the
 * prerendered page; the bubbles, the page liquid's own, come with
 * JavaScript. The last frame matches `MarkIcon`. Under
 * `prefers-reduced-motion` it is `MarkIcon` from the start, with the 人
 * hidden.
 *
 * Once hydrated, its liquid also leans with the page's liquid (see
 * `@/lib/tilt`), turning about the middle of its surface so it stays level
 * with the ground. The pointer's lean is slight on a page this wide, so the
 * mark takes it POINTER_GAIN times over, or it would not show at this size.
 */
const POINTER_GAIN = 4
/** Most the mark's liquid turns, in degrees. */
const MAX_TURN = 24

/** How far the Konami party raises the liquid, in the flask's units: from
 * halfway up (15) almost to the top of the neck (2). */
const SURGE = 11
/** The party's rainbow: one band's width, in the flask's units, its
 * colours (as the shader's, round the wheel and back) and how fast it
 * drifts, in units a second. */
const BAND = 14
const RAINBOW = Array.from({ length: 7 }, (_, i) => film(i / 6 + 0.5))
const BANDS_SPEED = 6
/** How far across the bands repeat. They run down and across (x2 = BAND,
 * y2 = BAND / 2), so further than BAND: the gradient's length squared,
 * over its run across. Drifting by any other step, they jump back. */
const BANDS_REPEAT = (BAND ** 2 + (BAND / 2) ** 2) / BAND

export function AnimatedMark(props: MarkProps) {
  const inside = useId()
  const tilt = useRef<SVGGElement>(null)
  const bubbleLean = useRef(0)
  const rainbow = useId()
  const waveShape = useId()
  const surge = useRef<SVGGElement>(null)
  const colours = useRef<SVGRectElement>(null)
  const bands = useRef<SVGLinearGradientElement>(null)
  const raised = useRef(0)

  // The Konami party, as in the page liquid: the amber gives way to bands
  // of every colour, and the liquid surges almost to the top. Under reduced
  // motion, only the colour, as in the page
  useEffect(() => {
    let request = 0
    let at = -Infinity
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const loop = (now: number) => {
      const t = now / 1000
      const party = partyEnvelope(t - at)
      raised.current = still ? 0 : SURGE * party
      surge.current?.style.setProperty(
        "translate",
        `0 ${(-raised.current).toFixed(3)}px`
      )
      colours.current?.setAttribute("opacity", party.toFixed(3))
      bands.current?.setAttribute(
        "gradientTransform",
        `translate(${((t * BANDS_SPEED) % BANDS_REPEAT).toFixed(3)} 0)`
      )
      // Until the party is over. Not while it is above 0: a frame's time is
      // when the frame began, which can be just before the party did
      request = t - at < PARTY_FOR ? requestAnimationFrame(loop) : 0
    }
    const stop = subscribeParty((start) => {
      at = start
      if (!request) request = requestAnimationFrame(loop)
    })
    return () => {
      stop()
      cancelAnimationFrame(request)
    }
  }, [])

  useEffect(
    () =>
      subscribeTilt(({ slope, sensor }) => {
        const lean = sensor ? slope : slope * POINTER_GAIN
        // SVG turns clockwise, which drops the right end: the other way
        const degrees = (-Math.atan(lean) * 180) / Math.PI
        const turn = Math.max(-MAX_TURN, Math.min(MAX_TURN, degrees))
        tilt.current?.style.setProperty("rotate", `${turn.toFixed(2)}deg`)
        // The bubbles lean with it: SVG turns clockwise, y down
        bubbleLean.current = Math.tan((-turn * Math.PI) / 180)
      }),
    []
  )

  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <clipPath id={inside}>
        <path d={INSIDE} />
      </clipPath>
      {/* The party's colours: bands across and down, as in the page's
          shader, drifting sideways */}
      <linearGradient
        ref={bands}
        id={rainbow}
        gradientUnits="userSpaceOnUse"
        spreadMethod="repeat"
        x1="0"
        y1="0"
        x2={BAND}
        y2={BAND / 2}
      >
        {RAINBOW.map((colour, i) => {
          const offset = i / (RAINBOW.length - 1)
          return <stop key={offset} offset={offset} stopColor={colour} />
        })}
      </linearGradient>
      <g clipPath={`url(#${inside})`}>
        {/* Three layers, so the lean, the idle bob and the rise don't fight
            over `transform`: the lean uses `rotate`, which composes */}
        <g ref={tilt} className="flask-tilt">
          <g ref={surge} data-flask-surge>
            <g className="flask-bob">
              <g className="flask-rise" style={step(2)}>
                <path className="flask-wave" d={WAVE} fill={AMBER} />
                {/* The rainbow on a still rectangle, cut to the wave by a
                    mask: painted on the wave itself, the bands would slide
                    with it and snap back each time the wave loops */}
                <mask id={waveShape}>
                  <path className="flask-wave" d={WAVE} fill="white" />
                </mask>
                <rect
                  ref={colours}
                  mask={`url(#${waveShape})`}
                  x={-14}
                  y={0}
                  width={56}
                  height={40}
                  fill={`url(#${rainbow})`}
                  opacity={0}
                />
              </g>
            </g>
          </g>
        </g>
        <FlaskBubbles lean={bubbleLean} raised={raised} />
      </g>
      <path
        className="flask-draw"
        style={step(0)}
        pathLength={1}
        d={FLASK}
        {...line}
      />
      <path
        className="flask-draw"
        style={step(1.3)}
        pathLength={1}
        d={RIM}
        {...line}
      />
    </svg>
  )
}
