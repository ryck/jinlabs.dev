import { createFileRoute } from "@tanstack/react-router"

import { SiteShell } from "@/components/site-shell"
import { textLink } from "@/lib/link"
import { mailto, registeredOffice, site } from "@/lib/site"

const TITLE = "Privacy · Jinlabs"
const DESCRIPTION =
  "How Jinlabs Ltd handles the little data jinlabs.dev and its email touch."
const PAGE = `${site.url}/privacy`
/** When the notice last changed, in words and for `<time>`. */
const UPDATED = { text: "31 December 2026", iso: "2026-12-31" }

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: PAGE },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: PAGE }],
  }),
  component: Privacy,
})

const heading = "mt-10 font-heading text-xl font-medium tracking-tight"
const paragraph = "mt-3 leading-relaxed text-muted-foreground"

function Email() {
  return (
    <a href={mailto(site.email, "Privacy")} className={textLink}>
      {site.email}
    </a>
  )
}

function Privacy() {
  return (
    <SiteShell>
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16 text-base">
        <h1 className="font-heading text-3xl font-medium tracking-tight sm:text-4xl">
          Privacy
        </h1>
        <p className={paragraph}>
          {site.company.name}, {registeredOffice}, {site.country}, is the data
          controller for jinlabs.dev. For anything about your data, email{" "}
          <Email />.
        </p>

        <h2 className={heading}>When you visit</h2>
        <p className={paragraph}>
          The site sets no cookies and has no advertising or cross-site
          tracking.
        </p>
        <p className={paragraph}>
          Vercel hosts it, and processes the basic details of each request, such
          as your IP address and browser, to serve the site and keep it secure.
          Its request logs expire after a short time.
        </p>
        <p className={paragraph}>
          Vercel Web Analytics counts visits: pages viewed, where visitors came
          from, and their broad device type and country. It uses no cookies, and
          tells visits apart by a hash of the request that is discarded within a
          day, so it can’t recognise you on another day or on another site.
        </p>
        <p className={paragraph}>
          Your light or dark choice is saved in your browser, and the liquid on
          the home page reads your device’s motion sensors to tilt. Neither
          leaves your device.
        </p>

        <h2 className={heading}>When you email us</h2>
        <p className={paragraph}>
          Email to <Email /> is forwarded by ImprovMX to a Google mailbox. We
          use your name, email address and message to reply, and keep them only
          as long as we need to deal with your enquiry, or as the law requires.
        </p>

        <h2 className={heading}>Legal basis and sharing</h2>
        <p className={paragraph}>
          We rely on our legitimate interests in running a secure website,
          knowing how many people visit it, and answering the people who contact
          us. Only our hosting, analytics and email providers handle this data
          for us. Some are in the United States, and rely on safeguards
          recognised in UK law, such as the UK Extension to the EU–US Data
          Privacy Framework.
        </p>

        <h2 className={heading}>Your rights</h2>
        <p className={paragraph}>
          You can ask for a copy of your data, have it corrected or deleted, or
          object to or restrict its use. Email us to do this, or to make a
          complaint, and we will reply within a month. You can also complain to
          the{" "}
          <a href="https://ico.org.uk/make-a-complaint/" className={textLink}>
            Information Commissioner’s Office
          </a>
          .
        </p>

        <p className="mt-10 font-mono text-xs text-muted-foreground">
          Last updated <time dateTime={UPDATED.iso}>{UPDATED.text}</time>
        </p>
      </main>
    </SiteShell>
  )
}
