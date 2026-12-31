import { Link } from "@tanstack/react-router"
import { HomeIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

import { SiteShell } from "./site-shell"

/** The 404 page's title, and kept out of search results: for the root
 * route when nothing else matches, and for the /404 page built to 404.html. */
export const notFoundMeta = [
  { title: "Page not found · Jinlabs" },
  { name: "robots", content: "noindex" },
]

export function NotFound() {
  return (
    <SiteShell>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start justify-center px-6 py-24">
        {/* Bronze in light: amber is too faint on white for text this size */}
        <p className="font-mono text-xs tracking-[0.2em] text-bronze uppercase dark:text-primary">
          404
        </p>
        <h1 className="mt-4 font-heading text-3xl leading-tight font-semibold text-balance sm:text-4xl">
          This experiment didn’t pan out.
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
          There’s nothing at this address.
        </p>
        {/* `buttonVariants` on a link: it navigates, so it stays a real link. */}
        <Link to="/" className={`mt-8 ${buttonVariants({ size: "sm" })}`}>
          <HomeIcon aria-hidden />
          Home
        </Link>
      </main>
    </SiteShell>
  )
}
