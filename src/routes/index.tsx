import { createFileRoute } from "@tanstack/react-router"
import { MailIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

import { AnimatedMark } from "@/components/mark"
import { SiteShell } from "@/components/site-shell"
import { mailto, site } from "@/lib/site"

// Canonical per page, not in __root, as in the sibling sites.
export const Route = createFileRoute("/")({
  head: () => ({ links: [{ rel: "canonical", href: site.url }] }),
  component: Home,
})

/** Placeholder layout: the boutique landing page is the next phase. */
function Home() {
  return (
    <SiteShell>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <AnimatedMark className="size-40 sm:size-52" />
        <h1 className="mt-10 font-heading text-4xl font-medium tracking-tight text-balance sm:text-5xl">
          {site.tagline}
        </h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-pretty text-muted-foreground">
          {site.description}
        </p>
        <a
          href={mailto()}
          className={`mt-10 ${buttonVariants({ size: "lg" })}`}
        >
          <MailIcon />
          {site.email}
        </a>
      </main>
    </SiteShell>
  )
}
