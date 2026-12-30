import { describe, expect, it } from "vitest"

import { COLORS, JIN, classicMarkSvg as markSvg } from "./mark-classic"

describe("classicMarkSvg", () => {
  it("follows the OS theme by default, for the favicon", () => {
    const svg = markSvg()
    expect(svg).toContain("prefers-color-scheme: dark")
    expect(svg).toContain(COLORS.ink)
    expect(svg).toContain(COLORS.paper)
  })

  it("fixes the outline for an explicit theme", () => {
    const svg = markSvg({ theme: "dark" })
    expect(svg).not.toContain("prefers-color-scheme")
    expect(svg).toContain(`.l{stroke:${COLORS.paper}}`)
  })

  it("draws 人 twice, gap then ink, in stroke order", () => {
    const svg = markSvg()
    for (const stroke of JIN) {
      expect(svg.split(stroke.outline)).toHaveLength(3)
    }
    expect(svg.indexOf(COLORS.gap)).toBeLessThan(
      svg.indexOf(`fill="${COLORS.ink}"`)
    )
  })

  it("pads and backs icons so they are opaque and maskable", () => {
    const svg = markSvg({
      theme: "dark",
      background: COLORS.ink,
      padding: 0.25,
      size: 512,
    })
    expect(svg).toContain('viewBox="-16 -16 96 96"')
    expect(svg).toContain('width="512"')
    expect(svg).toContain(`fill="${COLORS.ink}"/>`)
  })
})
