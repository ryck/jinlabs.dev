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
  /** What it knows, for search engines. */
  topics: [
    "Front-end engineering",
    "React",
    "TypeScript",
    "Web applications",
    "Accessibility",
  ],
  /** Who runs it: the person ryck.dev describes, by the same id, so the
   * two sites' data join up. */
  founder: {
    id: "https://ryck.dev/#person",
    name: "Ricardo Gonzalez",
    url: "https://ryck.dev",
  },
  description: INTRO.join(" "),
  /** What the Companies (Trading Disclosures) Regulations 2008 require on a
   * company's website: registered name, number, place of registration and
   * registered office. */
  company: {
    name: "Jinlabs Ltd",
    number: "07928306",
    /** Its page on the public register, which shows it is real. */
    register:
      "https://find-and-update.company-information.service.gov.uk/company/07928306",
    registeredIn: "England and Wales",
    office: {
      street: "17 Jolly Mews",
      locality: "London",
      postcode: "SW16 5FP",
    },
  },
} as const

/** The home page's own URL, with the slash, as browsers and the sitemap
 * write it: the canonical URL. `site.url` is the origin, for joining. */
export const homeUrl = `${site.url}/`

/** The registered office on one line. */
export const registeredOffice = [
  site.company.office.street,
  site.company.office.locality,
  site.company.office.postcode,
].join(", ")

/** The contact link, with a subject so the message is easy to spot. */
export function mailto(email: string = site.email, subject = "Hello, Jinlabs") {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`
}

/** schema.org Organization, for the JSON-LD in the document head. */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    // So other sites' data (ryck.dev's) can point to it
    "@id": `${homeUrl}#organization`,
    name: "Jinlabs",
    legalName: site.company.name,
    url: homeUrl,
    logo: `${site.url}/icon-512.png`,
    email: site.email,
    description: site.description,
    foundingDate: String(site.founded),
    founder: {
      "@type": "Person",
      "@id": site.founder.id,
      name: site.founder.name,
      url: site.founder.url,
    },
    identifier: {
      "@type": "PropertyValue",
      propertyID: "Companies House company number",
      value: site.company.number,
    },
    sameAs: [site.company.register],
    knowsAbout: site.topics,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "enquiries",
      email: site.email,
      availableLanguage: "English",
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: site.company.office.street,
      addressLocality: site.company.office.locality,
      postalCode: site.company.office.postcode,
      addressCountry: site.countryCode,
    },
    areaServed: "Worldwide",
  }
}
