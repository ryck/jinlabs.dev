/** Canonical names, links and copy, so nothing drifts between the page, meta and OG card. */
export const site = {
  name: "jinlabs",
  /** Split for the wordmark: the tail takes the brand colour. */
  nameLead: "jin",
  nameAccent: "labs",
  url: "https://jinlabs.com",
  email: "info@jinlabs.com",
  // Placeholder copy until the final wording is chosen.
  tagline: "A tiny lab for well-made software.",
  description:
    "Jinlabs is an independent studio building small, careful tools for the web. Got something worth making? Say hello.",
} as const

/** The contact link, with a subject so the message is easy to spot. */
export function mailto(email: string = site.email, subject = "Hello, Jinlabs") {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`
}

/** schema.org Organization, for the JSON-LD in the document head. */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Jinlabs",
    url: site.url,
    logo: `${site.url}/icon-512.png`,
    email: site.email,
    description: site.description,
  }
}
