import { describe, expect, it } from "vitest"

import { PARTY_FOR, partyEnvelope } from "./konami"

describe("partyEnvelope", () => {
  it("is off before and after, and full in the middle", () => {
    expect(partyEnvelope(-1)).toBe(0)
    expect(partyEnvelope(0)).toBe(0)
    expect(partyEnvelope(PARTY_FOR)).toBe(0)
    expect(partyEnvelope(PARTY_FOR * 0.4)).toBe(1)
  })

  it("drains smoothly", () => {
    const late = [0.7, 0.8, 0.9].map((p) => partyEnvelope(PARTY_FOR * p))
    expect(late[0]).toBeGreaterThan(late[1])
    expect(late[1]).toBeGreaterThan(late[2])
  })
})
