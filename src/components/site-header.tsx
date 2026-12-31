import { Link } from "@tanstack/react-router"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import { ThemeToggle } from "./theme-toggle"
import { Wordmark } from "./wordmark"

export function SiteHeader() {
  return (
    <header className="relative z-10">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        {/* The name, explained, as yonks explains its own: jin is 人, the
            character that rises in the flask's bubbles */}
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                to="/"
                className="u-url flex items-center text-sm text-foreground"
              />
            }
          >
            <Wordmark />
          </TooltipTrigger>
          <TooltipContent side="bottom" align="start" className="block">
            <span className="font-mono font-semibold">jin</span>{" "}
            <span className="opacity-70">人 /dʒɪn/ · Japanese</span>
            <span className="mt-1 block">
              A person, people: the 人 rising in the flask.
            </span>
          </TooltipContent>
        </Tooltip>
        <ThemeToggle />
      </div>
    </header>
  )
}
