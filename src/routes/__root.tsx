import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router"
import { Analytics } from "@vercel/analytics/react"

import appCss from "@/styles/globals.css?url"

import { NotFound, notFoundMeta } from "@/components/not-found"
import { themeScript } from "@/components/theme-toggle"
import { homeUrl, organizationJsonLd, site } from "@/lib/site"

const TITLE = `Jinlabs — ${site.tagline}`
const DESCRIPTION = site.description

export const Route = createRootRoute({
  head: ({ matches }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Jinlabs" },
      // British English, as the copy is
      { property: "og:locale", content: "en_GB" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: homeUrl },
      // Animated: the mark draws and fills, the copy comes in
      { property: "og:image", content: `${site.url}/og.gif` },
      { property: "og:image:type", content: "image/gif" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: TITLE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: `${site.url}/og.gif` },
      // The same, as a video: Telegram shows only a GIF's first frame
      { property: "og:video", content: `${site.url}/og.mp4` },
      // The same URL, for apps that read only the HTTPS one
      { property: "og:video:secure_url", content: `${site.url}/og.mp4` },
      { property: "og:video:type", content: "video/mp4" },
      { property: "og:video:width", content: "1200" },
      { property: "og:video:height", content: "630" },
      { name: "theme-color", content: "#0a0a0a" },
      // Nothing but the root matched: the address is missing. Later
      // entries win, so this replaces the title
      ...(matches.length === 1 ? notFoundMeta : []),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // The ICO for what can't show SVG; `sizes` keeps browsers that can on
      // the SVG, which follows the OS theme
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.json" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(organizationJsonLd()),
      },
    ],
  }),
  notFoundComponent: NotFound,
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <Analytics />
        <Scripts />
      </body>
    </html>
  )
}
