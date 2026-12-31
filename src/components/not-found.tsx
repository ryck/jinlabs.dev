import { Link } from "@tanstack/react-router"
import { HomeIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"

import { SiteShell } from "./site-shell"

export function NotFound() {
  return (
    <SiteShell>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start justify-center px-6 py-24">
        <p className="font-mono text-xs tracking-[0.2em] text-primary uppercase">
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
