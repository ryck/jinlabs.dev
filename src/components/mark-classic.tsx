import { useEffect, useId, useRef, type SVGProps } from "react"

/*
 * The classic mark, kept for reference and not used on the site; the
 * current one is ./mark.tsx. Its animation classes (.mark-*) stay in
 * globals.css alongside the current mark's (.flask-*).
 */
import {
  COLORS,
  FLASK,
  GAP,
  INSIDE,
  JIN,
  LEVEL,
  RIM,
  STROKE,
} from "@/lib/mark-classic"
import { subscribeTilt } from "@/lib/tilt"

type MarkProps = SVGProps<SVGSVGElement>

/*
 * Colours. The outline and rim are `currentColor`, so they follow the text
 * colour and with it the theme. The inside of the flask is fixed: the palette
 * tokens rather than `--primary`, so the mark stays the same wherever it sits.
 */
const AMBER = "var(--color-amber)"
const INK = "var(--color-ink)"
const GAP_COLOR = COLORS.gap

const step = (i: number) => ({ "--i": i }) as React.CSSProperties

function Outline({ animated }: { animated?: boolean }) {
  return (
    <>
      <path
        className={animated ? "mark-draw" : undefined}
        style={animated ? step(0) : undefined}
        pathLength={animated ? 1 : undefined}
        d={FLASK}
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="miter"
      />
      <rect
        className={animated ? "mark-wipe" : undefined}
        style={animated ? step(0.6) : undefined}
        {...RIM}
        fill="currentColor"
      />
    </>
  )
}

/** The static mark: header, favicons, anywhere it should simply be there. */
export function ClassicMarkIcon(props: MarkProps) {
  const inside = useId()
  return (
    <svg viewBox="0 0 64 64" aria-hidden {...props}>
      <clipPath id={inside}>
        <path d={INSIDE} />
      </clipPath>
      <rect
        clipPath={`url(#${inside})`}
        x="0"
        y={LEVEL}
        width="64"
        height={64 - LEVEL}
        fill={AMBER}
      />
      <g
        fill={GAP_COLOR}
        stroke={GAP_COLOR}
        strokeWidth={GAP * 2}
        strokeLinejoin="round"
      >
        {JIN.map((s) => (
          <path key={s.spine} d={s.outline} />
        ))}
      </g>
      <g fill={INK}>
        {JIN.map((s) => (
          <path key={s.spine} d={s.outline} />
        ))}
      </g>
      <Outline />
    </svg>
  )
}

/**
 * A brush stroke revealed along its spine, in stroke order: a mask whose
 * stroke is drawn on with a dash. With `gap`, it paints the white gap.
 */
function Drawn({
  stroke,
  i,
  gap,
}: {
  stroke: (typeof JIN)[number]
  i: number
  gap?: boolean
}) {
  const id = useId()
  return (
    <>
      <mask id={id}>
        <path
          className="mark-draw"
          style={step(i)}
          pathLength={1}
          d={stroke.spine}
          fill="none"
          stroke="white"
          strokeWidth={stroke.max + 3 + GAP * 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
      <path
        d={stroke.outline}
        mask={`url(#${id})`}
        fill={gap ? GAP_COLOR : INK}
        stroke={gap ? GAP_COLOR : undefined}
        strokeWidth={gap ? GAP * 2 : undefined}
        strokeLinejoin="round"
      />
    </>
  )
}

/**
 * The liquid with a gently waving surface, for the animated mark: a row of
 * soft crests at the liquid line, wide enough to slide one wavelength to the
 * left and loop seamlessly (`.mark-wave`). The static mark keeps a flat line.
 */
const WAVELENGTH = 8
const AMPLITUDE = 0.6

/* Deep below the surface, so the body still fills the flask when it tilts */
function wave(level: number, from = -16, to = 88) {
  const half = WAVELENGTH / 2
  let d = `M${from} ${level} q${half / 2} ${-AMPLITUDE} ${half} 0`
  for (let x = from + half; x < to; x += half) d += ` t${half} 0`
  return `${d} V96 H${from} Z`
}

const WAVE = wave(LEVEL)

/** Bubbles drifting up through the liquid once it has risen, forever. */
const BUBBLES = [
  [14, 52, 1.4],
  [47, 53, 1.8],
  [37, 54, 1.1],
] as const

/**
 * The mark, animated: the flask draws, the rim wipes across, 人 is written in
 * stroke order, the liquid rises over it, then its surface
 * waves, its level bobs gently and bubbles
 * drift up, so the mark is never quite still. CSS only
 * (globals.css), so it starts with the first paint of the prerendered page
 * and needs no JavaScript. The last frame is exactly `ClassicMarkIcon`. Under
 * `prefers-reduced-motion` it is `ClassicMarkIcon` from the start.
 *
 * Once hydrated, its liquid also leans with the page's liquid (see
 * `@/lib/tilt`), turning about the middle of its surface so it stays level
 * with the ground. The pointer's lean is slight on a page this wide, so the
 * mark takes it POINTER_GAIN times over, or it would not show at this size.
 */
const POINTER_GAIN = 4
/** Most the mark's liquid turns, in degrees, past which it would show the
 * body's edge. */
const MAX_TURN = 24

export function ClassicAnimatedMark(props: MarkProps) {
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
    <svg viewBox="0 0 64 64" aria-hidden {...props}>
      <clipPath id={inside}>
        <path d={INSIDE} />
      </clipPath>
      <g clipPath={`url(#${inside})`}>
        {/* Two layers, so the rise and the idle bob don't fight over
            `transform`: the rect rises, the group around it bobs after. */}
        {/* `rotate`, not `transform`, so the lean composes with the CSS
            animations rather than replacing them */}
        <g ref={tilt} className="mark-tilt">
          <g className="mark-bob">
            <g className="mark-liquid" style={step(3)}>
              <path className="mark-wave" d={WAVE} fill={AMBER} />
            </g>
          </g>
        </g>
        <g fill={GAP_COLOR}>
          {BUBBLES.map(([cx, cy, r], b) => (
            <circle
              key={`${cx}-${cy}`}
              className="mark-bubble"
              style={{ "--b": b } as React.CSSProperties}
              cx={cx}
              cy={cy}
              r={r}
            />
          ))}
        </g>
      </g>
      {/* Gaps first, then the strokes, or ㇏'s gap cuts across 丿 */}
      {JIN.map((s, i) => (
        <Drawn key={`gap-${s.spine}`} stroke={s} i={1 + i} gap />
      ))}
      {JIN.map((s, i) => (
        <Drawn key={s.spine} stroke={s} i={1 + i} />
      ))}
      <Outline animated />
    </svg>
  )
}
