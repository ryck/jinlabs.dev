import { createFileRoute } from "@tanstack/react-router"

import { homeUrl, registeredOffice, site } from "@/lib/site"

// A plain-text guide to the site for AI tools, in the llms.txt format
// (https://llmstxt.org): a title, a summary, then sections of links, with
// the less important ones under "Optional". From the same data as the
// page, so it never goes stale; prerendered to a static file

const link = (title: string, url: string, note?: string) =>
  `- [${title}](${url})${note ? `: ${note}` : ""}`

export function llmsTxt() {
  const { company } = site
  return [
    "# Jinlabs",
    `> ${site.tagline}. ${site.intro[0]}`,
    site.intro[1],
    "## Work",
    site.topics.map((topic) => `- ${topic}`).join("\n"),
    "## Contact",
    [
      link("Email", `mailto:${site.email}`, site.email),
      link("Website", homeUrl),
      link(site.founder.name, site.founder.url, "founder"),
    ].join("\n"),
    "## Company",
    [
      `- ${company.name}, registered in ${company.registeredIn}, company number ${company.number}`,
      `- Founded in ${site.founded}`,
      `- Registered office: ${registeredOffice}`,
    ].join("\n"),
    "## Optional",
    [
      link("Companies House", company.register, "the company's public record"),
      link(
        "Privacy",
        `${site.url}/privacy`,
        "what the site and its email do with your data"
      ),
    ].join("\n"),
  ].join("\n\n")
}

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(`${llmsTxt()}\n`, {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        }),
    },
  },
})
