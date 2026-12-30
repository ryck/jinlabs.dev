import { Link } from "@tanstack/react-router"

import { ThemeToggle } from "./theme-toggle"
import { Wordmark } from "./wordmark"

export function SiteHeader() {
  return (
    <header className="relative z-10">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center text-sm text-foreground">
          <Wordmark />
        </Link>
        <ThemeToggle />
      </div>
    </header>
  )
}
