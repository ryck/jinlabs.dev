import { createFileRoute } from "@tanstack/react-router"
import { MailIcon } from "lucide-react"
import { Fragment, useRef, type CSSProperties } from "react"

import { buttonVariants } from "@/components/ui/button"

import { CopyEmail } from "@/components/copy-email"
import { LiquidBackground } from "@/components/liquid-background"
import { AnimatedMark } from "@/components/mark"
import { SiteShell } from "@/components/site-shell"
import { useMagnet } from "@/lib/magnet"
import { homeUrl, mailto, site } from "@/lib/site"

// Canonical per page, not in __root, as in the sibling sites.
export const Route = createFileRoute("/")({
  head: () => ({ links: [{ rel: "canonical", href: homeUrl }] }),
  component: Home,
})

/** The tagline's words, keyed by position: the sentence is fixed. */
const WORDS = site.tagline
  .split(" ")
  .map((word, step) => ({ word, step, key: `${step}-${word}` }))

/** The reveal's place in the sequence: see `.reveal` in globals.css. */
function reveal(step: number) {
  return { "--r": step } as CSSProperties
}

function Home() {
  // The liquid's surface settles just under the email button
  const cta = useRef<HTMLDivElement>(null)
  const magnet = useMagnet<HTMLAnchorElement>()

  return (
    <SiteShell>
      {/* Full width and `isolate`, so the liquid behind spans the page and
          stops at the footer, under the content but above the page. */}
      <main className="relative isolate flex flex-1 flex-col">
        <LiquidBackground below={cta} />
        {/* Compact and centred in the space above the liquid, so the hero
            sits clear of it: tight gaps, the tagline on one line. */}
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 pt-1 pb-2 text-center">
          {/* Smaller on phones, smallest on the narrowest (iPhone SE, mini),
              so the page fits on one screen */}
          <AnimatedMark className="size-20 min-[380px]:size-28 sm:size-40" />
          {/* One line from `sm` up, sized to the viewport so it fits; phones
              wrap it, balanced. */}
          <h1 className="mt-7 font-heading text-[2rem] leading-tight font-medium tracking-tight text-balance sm:text-[clamp(2rem,4.6vw,3rem)] sm:whitespace-nowrap">
            {/* Word by word, as the mark's liquid rises. Spaces stay between
                the spans, so it still reads and wraps as one sentence. */}
            {WORDS.map(({ word, step, key }) => (
              <Fragment key={key}>
                {step > 0 && " "}
                <span className="reveal inline-block" style={reveal(step)}>
                  {word}
                </span>
              </Fragment>
            ))}
          </h1>
          <p
            style={reveal(WORDS.length + 1)}
            className="p-note reveal mt-4 max-w-lg text-base leading-relaxed text-pretty text-muted-foreground"
          >
            {site.intro[0]}
            {/* Left out on phones, so the page fits on one screen */}
            <span className="hidden sm:inline">
              {" "}
              {site.intro[1]} {site.intro[2]}
            </span>
          </p>
          {/* Measured, not transformed: the liquid settles under this box,
              so the reveal moves the link inside it */}
          <div ref={cta} className="relative mt-7">
            {/* Drawn towards a nearby cursor; its contents a little more */}
            <a
              ref={magnet}
              href={mailto()}
              style={reveal(WORDS.length + 3)}
              className={`reveal [&>*]:[translate:var(--magnet-x,0)_var(--magnet-y,0)] ${buttonVariants({ size: "lg" })}`}
            >
              <MailIcon />
              <span>{site.email}</span>
            </a>
            {/* For the h-card: the address, without the link's subject */}
            <data className="u-email" value={`mailto:${site.email}`} />
            <CopyEmail
              email={site.email}
              style={reveal(WORDS.length + 4)}
              className="reveal absolute top-0 left-full ml-3"
            />
          </div>
        </div>
        {/* Room for the liquid below the button: a tenth of the screen on
            phones, so it all fits, a fifth above */}
        <div aria-hidden className="h-[10svh] shrink-0 sm:h-[20svh]" />
      </main>
    </SiteShell>
  )
}
