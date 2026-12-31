import { Link } from "@tanstack/react-router"
import { CircleLetterCIcon, HeartIcon, LockIcon } from "lucide-react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { textLink } from "@/lib/link"
import { registeredOffice, site } from "@/lib/site"

/** The build year: the page is prerendered, so it is fixed at build time. */
const YEAR = new Date().getFullYear()

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      {/* One line at every width: credit left, year right */}
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-6 py-8 font-mono text-xs whitespace-nowrap text-muted-foreground sm:gap-4">
        <span>
          {/*
            The phrase is the hover target, not the heart: at 12px the icon
            alone is a fiddly thing to land on.
          */}
          <span className="group">
            Made with{" "}
            {/*
              A lucide icon rather than an emoji, so the heart takes the brand
              amber instead of the font's own colour. `fill-primary` wins over
              lucide's `fill="none"` attribute because CSS beats presentation
              attributes. `inline-block` because transforms do not apply to
              inline boxes, so the beat would otherwise do nothing.

              The word is carried by adjacent screen-reader text rather than by
              `role="img"` + `aria-label` on the svg, so this still reads "Made
              with love by ryck.dev" without dressing a decorative glyph up as
              an image.
            */}
            <HeartIcon
              size={12}
              aria-hidden
              className="inline-block fill-primary align-[-0.1em] text-primary group-hover:animate-heartbeat"
            />
            <span className="sr-only">
              {` Registered in ${site.company.registeredIn}, company No. ${site.company.number}. Registered office: ${registeredOffice}.`}
            </span>{" "}
            by{" "}
            <a
              href="https://ryck.dev"
              target="_blank"
              // Who made the site; the JSON-LD names the same person as
              // its founder
              rel="author noreferrer"
              className={textLink}
            >
              ryck.dev
            </a>
          </span>
        </span>

        <span>
          {/*
            The copyright line is the trigger for the company details a UK company's
            website must show: behind it rather than on a line of their own,
            so the page still fits on a phone's screen. It opens on hover,
            and on tap or click where there is no hover.
          */}
          <Popover>
            <PopoverTrigger
              openOnHover
              delay={100}
              closeDelay={200}
              aria-label={`© ${site.founded}–${YEAR} ${site.company.name}: company details`}
              className="relative cursor-help rounded-sm transition-colors after:absolute after:-inset-y-2 after:content-[''] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background focus-visible:outline-none data-popup-open:text-foreground"
            >
              <CircleLetterCIcon
                size={12}
                aria-hidden
                className="inline-block align-[-0.1em]"
              />{" "}
              {site.founded}–{YEAR}{" "}
              <span className="p-org">{site.company.name}</span>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="end"
              sideOffset={8}
              className="w-auto gap-1 font-mono text-xs whitespace-nowrap"
            >
              <p>Registered in {site.company.registeredIn}</p>
              <p>Company No. {site.company.number}</p>
              <p className="mt-1">Registered office:</p>
              <p>{registeredOffice}</p>
              <p className="mt-1 text-right">
                <Link to="/privacy" className={textLink}>
                  <LockIcon
                    size={12}
                    aria-hidden
                    className="mr-1 inline-block align-[-0.1em]"
                  />
                  Privacy
                </Link>
              </p>
            </PopoverContent>
          </Popover>
          {/*
            The same details as text, out of sight: the popover is drawn
            only when opened, so without this they would be missing from the
            prerendered page, for search engines and for screen readers
            that read the page through
          */}
          <span className="sr-only">
            {" "}
            Registered in {site.company.registeredIn}, company No.{" "}
            {site.company.number}. Registered office: {registeredOffice}.
          </span>
          {/*
            The rest of the company's h-card, not shown: its name (the
            wordmark is lowercase), logo, and registered office (the popover
            is drawn only when opened, so it isn't in the prerendered page)
          */}
          <span hidden>
            <data className="p-name" value="Jinlabs" />
            <data className="u-logo" value={`${site.url}/icon-512.png`} />
            <span className="p-adr h-adr">
              <data
                className="p-street-address"
                value={site.company.office.street}
              />
              <data
                className="p-locality"
                value={site.company.office.locality}
              />
              <data
                className="p-postal-code"
                value={site.company.office.postcode}
              />
              <data className="p-country-name" value={site.country} />
            </span>
          </span>
        </span>
      </div>
    </footer>
  )
}
