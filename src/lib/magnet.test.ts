import { describe, expect, it } from "vitest"

import { magnetPull } from "./magnet"

const half = { x: 80, y: 18 }

describe("magnetPull", () => {
  it("does nothing out of reach", () => {
    expect(magnetPull(80 + 71, 0, half)).toEqual({ x: 0, y: 0 })
  })

  it("pulls towards the pointer, more the closer it is", () => {
    const far = magnetPull(80 + 50, 0, half)
    const near = magnetPull(80 + 10, 0, half)
    expect(far.x).toBeGreaterThan(0)
    expect(near.x).toBeGreaterThan(far.x)
    expect(magnetPull(-90, 0, half).x).toBeLessThan(0)
  })

  it("never moves more than a few pixels", () => {
    const pull = magnetPull(79, 17, half)
    expect(pull.x).toBeLessThanOrEqual(5)
    expect(pull.y).toBeLessThanOrEqual(4)
  })
})
