import { useEffect, useId, useRef, type SVGProps } from "react"

import { BUBBLE_JIN, FLASK, INSIDE, LEVEL, RIM, STROKE } from "@/lib/mark"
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

/*
 * The liquid with a gently waving surface, for the animated mark: a row of
 * soft crests at the liquid line, wide enough to slide one wavelength to the
 * left and loop seamlessly (`.flask-wave`), and deep enough to fill the flask
 * when it tilts. The static mark keeps a flat line.
 */
const WAVELENGTH = 7
const AMPLITUDE = 0.25

function wave(level: number, from = -14, to = 42) {
  const half = WAVELENGTH / 2
  let d = `M${from} ${level} q${half / 2} ${-AMPLITUDE} ${half} 0`
  for (let x = from + half; x < to; x += half) d += ` t${half} 0`
  return `${d} V40 H${from} Z`
}

const WAVE = wave(LEVEL)

/**
 * The bubbles: small 人, rising from near the base and fading out before the
 * surface, on a loop. Where each starts (x, y) and how tall it is.
 */
const BUBBLES = [
  [9, 20.3, 2.5],
  [15, 20.5, 2.8],
] as const

function Bubble({ x, y, size }: { x: number; y: number; size: number }) {
  const { outlines, centre, height } = BUBBLE_JIN
  const scale = size / height
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale}) translate(${-centre.x} ${-centre.y})`}
    >
      {outlines.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  )
}

/**
 * The mark, animated: the flask draws, the rim follows, the liquid rises to
 * halfway, then its surface waves, its level bobs gently and small 人 drift
 * up through it, so the mark is never quite still. CSS only (globals.css),
 * so it starts with the first paint of the prerendered page and needs no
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

export function AnimatedMark(props: MarkProps) {
  const inside = useId()
  const tilt = useRef<SVGGElement>(null)

  useEffect(
    () =>
      subscribeTilt(({ slope, sensor }) => {
        const lean = sensor ? slope : slope * POINTER_GAIN
        // SVG turns clockwise, which drops the right end: the other way
        const degrees = (-Math.atan(lean) * 180) / Math.PI
        const turn = Math.max(-MAX_TURN, Math.min(MAX_TURN, degrees))
        tilt.current?.style.setProperty("rotate", `${turn.toFixed(2)}deg`)
      }),
    []
  )

  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <clipPath id={inside}>
        <path d={INSIDE} />
      </clipPath>
      <g clipPath={`url(#${inside})`}>
        {/* Three layers, so the lean, the idle bob and the rise don't fight
            over `transform`: the lean uses `rotate`, which composes */}
        <g ref={tilt} className="flask-tilt">
          <g className="flask-bob">
            <g className="flask-rise" style={step(2)}>
              <path className="flask-wave" d={WAVE} fill={AMBER} />
            </g>
          </g>
        </g>
        {/* The theme's ink, like the outline: white on dark, black on light */}
        <g fill="currentColor">
          {BUBBLES.map(([x, y, size], b) => (
            <g
              key={`${x}-${y}`}
              className="flask-bubble"
              style={{ "--b": b } as React.CSSProperties}
            >
              <Bubble x={x} y={y} size={size} />
            </g>
          ))}
        </g>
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
