/** Canonical names, links and copy, so nothing drifts between the page, meta and OG card. */
/** The description, in its three sentences: on phones the page shows only
 * the first, so it all fits on one screen. */
const INTRO = [
  "Jinlabs Ltd is a UK-based software consultancy, established in 2012, specialising in front-end engineering and React.",
  "It builds websites, web applications and the tools behind them.",
  "Got a project in mind? Say hello.",
] as const

export const site = {
  name: "jinlabs",
  /** Split for the wordmark: the tail takes the brand colour. */
  nameLead: "jin",
  nameAccent: "labs",
  url: "https://jinlabs.dev",
  email: "info@jinlabs.dev",
  /** Incorporated in the UK in this year. */
  founded: 2012,
  country: "United Kingdom",
  countryCode: "GB",
  tagline: "Thoughtful front-end engineering",
  intro: INTRO,
  description: INTRO.join(" "),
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
    foundingDate: String(site.founded),
    address: { "@type": "PostalAddress", addressCountry: site.countryCode },
    areaServed: "Worldwide",
  }
}
