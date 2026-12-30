/**
 * The page liquid's lean, shared with the mark so the two move as one. The
 * liquid background owns the physics (sensor, pointer, spring) and publishes
 * each frame it changes; the mark listens and turns its own liquid to match.
 * Plain callbacks rather than React state: it changes every frame, and the
 * listeners write straight to the DOM.
 */

export type Tilt = {
  /** The surface's slope, rise over run: positive rises to the right. */
  slope: number
  /** Whether a motion sensor drives it (true) or the pointer stands in. */
  sensor: boolean
}

type Listener = (tilt: Tilt) => void

const listeners = new Set<Listener>()

export function publishTilt(tilt: Tilt) {
  for (const listener of listeners) listener(tilt)
}

/** Listens for the lean; returns the function that stops listening. */
export function subscribeTilt(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
