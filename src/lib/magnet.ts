import { useEffect, useRef } from "react"

/** How far past its edges the button starts to pull, in px. */
const REACH = 70
/** The furthest it moves towards the pointer, in px, across and down. */
const MAX = { x: 5, y: 4 }
/** How much of the gap to the pointer it closes, at full pull. */
const PULL = 0.3
/** How much further the contents move than the button, for a hint of
 * depth. */
const DEPTH = 0.5

/**
 * The pull a pointer at (dx, dy) from an element's centre exerts on it: none
 * beyond REACH past its edges, growing (eased) towards the centre, and
 * capped at MAX. Pure, for the tests.
 */
export function magnetPull(
  dx: number,
  dy: number,
  half: { x: number; y: number }
) {
  const outside = Math.hypot(
    Math.max(0, Math.abs(dx) - half.x),
    Math.max(0, Math.abs(dy) - half.y)
  )
  const near = Math.max(0, 1 - outside / REACH)
  const strength = near * near * PULL
  return {
    x: Math.max(-MAX.x, Math.min(MAX.x, dx * strength)),
    y: Math.max(-MAX.y, Math.min(MAX.y, dy * strength)),
  }
}

/**
 * Makes an element drift towards a nearby pointer and spring back when it
 * leaves. Moves it with `translate`, so it composes with any `transform`
 * animation on it, and sets `--magnet-x`/`--magnet-y` for its contents
 * (`[&>*]:translate-[…]`) to move further. Mouse and trackpad only, and not
 * under reduced motion.
 */
export function useMagnet<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)")
    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (!el || !fine.matches || still.matches) return

    const target = { x: 0, y: 0 }
    const now = { x: 0, y: 0 }
    let frame = 0

    const paint = () => {
      now.x += (target.x - now.x) * 0.18
      now.y += (target.y - now.y) * 0.18
      const settled =
        Math.abs(target.x - now.x) < 0.05 && Math.abs(target.y - now.y) < 0.05
      if (settled) Object.assign(now, target)
      el.style.translate = `${now.x.toFixed(2)}px ${now.y.toFixed(2)}px`
      el.style.setProperty("--magnet-x", `${(now.x * DEPTH).toFixed(2)}px`)
      el.style.setProperty("--magnet-y", `${(now.y * DEPTH).toFixed(2)}px`)
      frame = settled ? 0 : requestAnimationFrame(paint)
    }
    const aim = (x: number, y: number) => {
      target.x = x
      target.y = y
      frame ||= requestAnimationFrame(paint)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      // Where it would be without the pull, so it doesn't chase itself
      const rect = el.getBoundingClientRect()
      const cx = rect.left + rect.width / 2 - now.x
      const cy = rect.top + rect.height / 2 - now.y
      const pull = magnetPull(e.clientX - cx, e.clientY - cy, {
        x: rect.width / 2,
        y: rect.height / 2,
      })
      aim(pull.x, pull.y)
    }
    const onLeave = () => aim(0, 0)

    window.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
    }
  }, [])

  return ref
}
