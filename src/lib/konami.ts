/**
 * The Konami code (↑ ↑ ↓ ↓ ← → ← → B A), as an easter egg, typed through
 * TanStack Hotkeys as on ryck.dev, or swiped on a touch screen (the arrows
 * only, lib/swipes): the page liquid surges and turns every colour for a
 * moment (components/liquid-background). The mark stays out of it.
 */

import type { Swipe } from "./swipes"

export const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "B",
  "A",
] as const

/** The code's arrows, swiped: a phone has no B or A. */
export const KONAMI_SWIPES = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
] as const satisfies readonly Swipe[]

/** How long the party lasts, in seconds. */
export const PARTY_FOR = 5

const ease = (x: number) => x * x * (3 - 2 * x)

/** How strong the party is, 0 to 1, `elapsed` seconds in: it comes on fast,
 * holds, then drains away over the last third. */
export function partyEnvelope(elapsed: number) {
  const p = elapsed / PARTY_FOR
  if (p <= 0 || p >= 1) return 0
  return (
    ease(Math.min(1, p / 0.12)) * (1 - ease(Math.max(0, (p - 0.68) / 0.32)))
  )
}

type PartyListener = (at: number) => void
const partyListeners = new Set<PartyListener>()

/** Tells the mark a party has started, at `at` seconds on the page clock
 * (`performance.now() / 1000`), so its liquid can join in. */
export function announceParty(at: number) {
  for (const listener of partyListeners) listener(at)
}

/** Listens for parties; returns the function that stops listening. */
export function subscribeParty(listener: PartyListener) {
  partyListeners.add(listener)
  return () => {
    partyListeners.delete(listener)
  }
}
