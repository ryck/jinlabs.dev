import { describe, expect, it } from "vitest"

import {
  bubbleAt,
  burstBubbles,
  MAX_BUBBLES,
  POP_FOR,
  packBubbles,
  packShines,
  popAt,
  seedBubbles,
  stepBubbles,
  type Bubble,
} from "./bubbles"

const bubble = (over: Partial<Bubble> = {}): Bubble => ({
  home: 0.5,
  x: 0.5,
  y: 0.1,
  r: 0.01,
  speed: 0.02,
  phase: 0,
  shine: 2.4,
  sweep: 1,
  free: false,
  pop: null,
  ...over,
})

describe("stepBubbles", () => {
  it("rises, faster when shaken", () => {
    const calm = [bubble()]
    const shaken = [bubble()]
    const step = { dt: 1, time: 0, width: 1, surface: 1, rate: 0 }
    stepBubbles(calm, step)
    stepBubbles(shaken, { ...step, speedUp: 3 })
    expect(calm[0].y).toBeCloseTo(0.12)
    expect(shaken[0].y).toBeCloseTo(0.16)
  })

  it("pops at the surface, and is gone once the pop is over", () => {
    const bubbles = [bubble({ y: 0.28 })]
    const step = { dt: 0.01, time: 0, width: 1, surface: 0.3, rate: 0 }
    stepBubbles(bubbles, step)
    expect(bubbles[0].pop).toBe(0)
    stepBubbles(bubbles, { ...step, dt: POP_FOR })
    expect(bubbles).toHaveLength(0)
  })

  it("breaks through the surface when free, and is gone past the top", () => {
    const bubbles = [bubble({ y: 0.28, free: true })]
    const step = { dt: 0.01, time: 0, width: 1, surface: 0.3, rate: 0 }
    stepBubbles(bubbles, step)
    expect(bubbles[0].pop).toBeNull()
    stepBubbles(bubbles, { ...step, dt: 10 })
    expect(bubbles[0].y).toBeGreaterThan(0.3)
    expect(bubbles[0].pop).toBeNull()
    stepBubbles(bubbles, { ...step, dt: 26, ceiling: 1 })
    expect(bubbles[0].y + bubbles[0].r).toBeGreaterThan(1)
    expect(bubbles[0].pop).toBeNull()
    stepBubbles(bubbles, { ...step, dt: 10, ceiling: 1 })
    expect(bubbles).toHaveLength(0)
  })

  it("rises square to a tilted surface, towards its raised edge", () => {
    const level = [bubble()]
    const tilted = [bubble()]
    const step = { dt: 1, time: 0, width: 1, surface: 1, rate: 0 }
    stepBubbles(level, step)
    stepBubbles(tilted, { ...step, slope: 0.3 })
    expect(level[0].home).toBeCloseTo(0.5)
    // The surface rises to the right, so up is up and to the left
    expect(tilted[0].home).toBeCloseTo(0.5 - 0.3 * 0.02)
  })

  it("is carried by a slosh, and lost off the side", () => {
    const bubbles = [bubble({ home: 0.95 })]
    const step = { dt: 0.1, time: 0, width: 1, surface: 1, rate: 0 }
    stepBubbles(bubbles, { ...step, carry: 0.2 })
    expect(bubbles[0].home).toBeCloseTo(0.97)
    stepBubbles(bubbles, { ...step, carry: 1 })
    expect(bubbles).toHaveLength(0)
  })

  it("lets about a third through", () => {
    let seed = 1
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    const many = Array.from({ length: 30 }, () => seedBubbles(4, 0.3, random))
    const free = many.flat().filter((b) => b.free).length / many.flat().length
    expect(free).toBeGreaterThan(0.25)
    expect(free).toBeLessThan(0.42)
  })

  it("is born at the bottom, up to the slots there are", () => {
    const bubbles: Bubble[] = []
    const step = { dt: 1, time: 0, width: 100, surface: 1 }
    stepBubbles(bubbles, step, () => 0)
    expect(bubbles).toHaveLength(1)
    expect(bubbles[0].y).toBeLessThan(0)
    const full = seedBubbles(100, 0.3)
    expect(full).toHaveLength(MAX_BUBBLES)
    stepBubbles(full, step, () => 0)
    expect(full.length).toBeLessThanOrEqual(MAX_BUBBLES)
  })
})

describe("burstBubbles", () => {
  it("fills every slot, below the surface", () => {
    const bubbles = [bubble()]
    burstBubbles(bubbles, 2, 0.5)
    expect(bubbles).toHaveLength(MAX_BUBBLES)
    expect(bubbles.every((b) => b.y < 0.5)).toBe(true)
  })
})

describe("bubbleAt", () => {
  it("finds the whole bubble under a point, and leaves it whole", () => {
    const bubbles = [bubble(), bubble({ x: 0.8 })]
    expect(bubbleAt(bubbles, 0.2, 0.1, 0.01)).toBeNull()
    expect(bubbleAt(bubbles, 0.805, 0.1)).toBe(bubbles[1])
    expect(bubbles[1].pop).toBeNull()
  })
})

describe("popAt", () => {
  it("pops the bubble under the tap, with some reach", () => {
    const bubbles = [bubble(), bubble({ x: 0.8 })]
    expect(popAt(bubbles, 0.2, 0.1, 0.01)).toBe(false)
    expect(popAt(bubbles, 0.515, 0.1, 0.01)).toBe(true)
    expect(bubbles.map((b) => b.pop)).toEqual([0, null])
  })

  it("leaves a bubble that is already popping", () => {
    const bubbles = [bubble({ pop: 0.5 })]
    expect(popAt(bubbles, 0.5, 0.1)).toBe(false)
  })
})

describe("packShines", () => {
  it("fills a slot per bubble with its shine", () => {
    const out = packShines(
      [bubble()],
      new Float32Array(MAX_BUBBLES * 2).fill(9)
    )
    expect(Array.from(out.subarray(0, 2), (v) => +v.toFixed(3))).toEqual([
      2.4, 1,
    ])
    expect(out.slice(2).every((v) => v === 0)).toBe(true)
  })
})

describe("seedBubbles", () => {
  it("lights every bubble from the upper left", () => {
    for (const b of seedBubbles(4, 0.3)) {
      expect(b.shine).toBeGreaterThan(Math.PI / 2 - 0.1)
      expect(b.shine).toBeLessThan(Math.PI + 0.1)
    }
  })
})

describe("packBubbles", () => {
  it("fills a slot per bubble and leaves the rest empty", () => {
    const out = packBubbles(
      [bubble({ pop: 0.25 })],
      new Float32Array(MAX_BUBBLES * 4).fill(9)
    )
    expect(Array.from(out.subarray(0, 4), (v) => +v.toFixed(3))).toEqual([
      0.5, 0.1, 0.01, 0.25,
    ])
    expect(out.slice(4).every((v) => v === 0)).toBe(true)
  })
})
