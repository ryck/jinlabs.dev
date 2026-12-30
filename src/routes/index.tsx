import { createFileRoute } from "@tanstack/react-router"
import { MailIcon } from "lucide-react"
import { useRef } from "react"

import { buttonVariants } from "@/components/ui/button"

import { LiquidBackground } from "@/components/liquid-background"
import { AnimatedMark } from "@/components/mark"
import { SiteShell } from "@/components/site-shell"
import { mailto, site } from "@/lib/site"

// Canonical per page, not in __root, as in the sibling sites.
export const Route = createFileRoute("/")({
  head: () => ({ links: [{ rel: "canonical", href: site.url }] }),
  component: Home,
})

function Home() {
  // The liquid's surface settles just under the email button
  const cta = useRef<HTMLDivElement>(null)

  return (
    <SiteShell>
      {/* Full width and `isolate`, so the liquid behind spans the page and
          stops at the footer, under the content but above the page. */}
      <main className="relative isolate flex flex-1 flex-col">
        <LiquidBackground below={cta} />
        {/* Compact and centred in the space above the liquid, so the hero
            sits clear of it: tight gaps, the tagline on one line. */}
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 pt-6 pb-2 text-center">
          <AnimatedMark className="size-32 sm:size-40" />
          {/* One line from `sm` up, sized to the viewport so it fits; phones
              wrap it, balanced. */}
          <h1 className="mt-7 font-heading text-[2rem] leading-tight font-medium tracking-tight text-balance sm:text-[clamp(2rem,4.6vw,3rem)] sm:whitespace-nowrap">
            {site.tagline}
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-pretty text-muted-foreground">
            {site.description}
          </p>
          {/* Measured, not transformed: the liquid settles under this box */}
          <div ref={cta} className="mt-7">
            <a href={mailto()} className={buttonVariants({ size: "lg" })}>
              <MailIcon />
              {site.email}
            </a>
          </div>
        </div>
        {/* Room for the liquid below the button: a fifth of the screen */}
        <div aria-hidden className="h-[20svh] shrink-0" />
      </main>
    </SiteShell>
  )
}
