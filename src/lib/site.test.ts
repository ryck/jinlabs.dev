import { describe, expect, it } from "vitest"

import { homeUrl, mailto, organizationJsonLd, site } from "./site"

describe("mailto", () => {
  it("addresses the company inbox with an encoded subject", () => {
    expect(mailto()).toBe("mailto:info@jinlabs.dev?subject=Hello%2C%20Jinlabs")
  })

  it("takes another address and subject", () => {
    expect(mailto("a@b.c", "Hi & bye")).toBe(
      "mailto:a@b.c?subject=Hi%20%26%20bye"
    )
  })

  it("keeps the wordmark halves in step with the name", () => {
    expect(site.nameLead + site.nameAccent).toBe(site.name)
  })
})

describe("organizationJsonLd", () => {
  it("describes the company with absolute URLs", () => {
    const ld = organizationJsonLd()
    expect(ld["@type"]).toBe("Organization")
    expect(ld.url).toBe(homeUrl)
    expect(ld.logo.startsWith(site.url)).toBe(true)
    expect(ld.email).toBe(site.email)
  })

  it("says where and when it was founded", () => {
    const ld = organizationJsonLd()
    expect(ld.foundingDate).toBe("2012")
    expect(ld.address.addressCountry).toBe("GB")
  })
})
