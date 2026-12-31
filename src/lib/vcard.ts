/**
 * The company's contact card (vCard 3.0, RFC 2426), from the same data as
 * the page, so it never goes stale. Served as /jinlabs.vcf.
 */
import { homeUrl, site } from "./site.ts"

/** Escapes a value: backslashes, commas, semicolons and line breaks. */
export function escape(value: string) {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;")
    .replaceAll("\n", "\\n")
}

/** Folds a line at 75 characters, continuing with a space, as the format
 * asks. The card is ASCII apart from the logo's base64, which is too. */
export function fold(line: string) {
  const parts = [line.slice(0, 75)]
  for (let i = 75; i < line.length; i += 74)
    parts.push(` ${line.slice(i, i + 74)}`)
  return parts.join("\r\n")
}

/** The card. `logo` is the PNG to show with it, in base64. */
export function vcard(logo?: string) {
  const { company } = site
  const { office } = company
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:;;;;",
    `FN:${escape(company.name)}`,
    `ORG:${escape(company.name)}`,
    // Apple's contacts show it as a company, not a person
    "X-ABShowAs:COMPANY",
    `EMAIL;TYPE=INTERNET,WORK:${site.email}`,
    `URL:${homeUrl}`,
    `ADR;TYPE=WORK:;;${[office.street, office.locality, "", office.postcode, site.country].map(escape).join(";")}`,
    `NOTE:${escape(`${site.tagline}. Registered in ${company.registeredIn}, company number ${company.number}.`)}`,
    ...(logo ? [`PHOTO;ENCODING=b;TYPE=PNG:${logo}`] : []),
    "END:VCARD",
  ]
  return `${lines.map(fold).join("\r\n")}\r\n`
}
