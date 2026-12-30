import { useEffect, useId, useRef, type SVGProps } from "react"

import {
  BUBBLE_JIN,
  BUBBLES,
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

/** A bubble as in the page liquid: a gap in the liquid, the page showing
 * through, with a fine rim; and a small 人 in it. Both in the theme's ink:
 * white on dark, black on light. */
/** The droplets a pop throws out, as in the page liquid: six, evenly
 * round, starting a little off the upright. */
const DROPLETS = Array.from({ length: 6 }, (_, i) => {
  const angle = 0.3 + (i * Math.PI) / 3
  return { x: Math.cos(angle), y: Math.sin(angle) }
})
/** How far the droplets fly, against the bubble's radius. */
const DROPLET_REACH = 2.2

function Bubble({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      {/* The bubble itself, gone the moment it pops */}
      <g className="flask-bubble-body">
        <circle cx={x} cy={y} r={r} fill="var(--background)" />
        <g transform={bubbleTransform(x, y, r * JIN_IN_BUBBLE)}>
          {BUBBLE_JIN.outlines.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </g>
      {/* Its rim, which swells and fades as it pops */}
      <circle
        className="flask-bubble-ring"
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={0.3}
      />
      {DROPLETS.map((d) => (
        <circle
          key={`${d.x}-${d.y}`}
          className="flask-bubble-drop"
          cx={x}
          cy={y}
          r={0.22}
          style={
            {
              "--dx": `${(d.x * r * DROPLET_REACH).toFixed(2)}px`,
              "--dy": `${(-d.y * r * DROPLET_REACH).toFixed(2)}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </>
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
          {BUBBLES.map(([x, y, r], b) => (
            <g
              key={`${x}-${y}`}
              className="flask-bubble"
              style={{ "--b": b } as React.CSSProperties}
            >
              <Bubble x={x} y={y} r={r} />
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
