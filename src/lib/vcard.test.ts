import { describe, expect, it } from "vitest"

import { escape, fold, vcard } from "./vcard.ts"

describe("vcard", () => {
  it("escapes what the format reserves", () => {
    expect(escape("a, b; c\\d\ne")).toBe("a\\, b\\; c\\\\d\\ne")
  })

  it("folds long lines at 75 characters", () => {
    const folded = fold("x".repeat(200)).split("\r\n")
    expect(folded.every((line) => line.length <= 75)).toBe(true)
    expect(folded.slice(1).every((line) => line.startsWith(" "))).toBe(true)
    expect(folded.map((line, i) => (i ? line.slice(1) : line)).join("")).toBe(
      "x".repeat(200)
    )
  })

  it("is the company's card", () => {
    const card = vcard()
    expect(card.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n")).toBe(true)
    expect(card.endsWith("END:VCARD\r\n")).toBe(true)
    expect(card).toContain("\r\nORG:Jinlabs Ltd\r\n")
    expect(card).toContain("\r\nEMAIL;TYPE=INTERNET,WORK:info@jinlabs.dev\r\n")
    expect(card).toContain(
      "\r\nADR;TYPE=WORK:;;17 Jolly Mews;London;;SW16 5FP;United Kingdom\r\n"
    )
    expect(card).not.toContain("PHOTO")
  })

  it("carries the logo when given", () => {
    expect(vcard("AAAA")).toContain("\r\nPHOTO;ENCODING=b;TYPE=PNG:AAAA\r\n")
  })
})
