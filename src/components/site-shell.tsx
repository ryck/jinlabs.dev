import { SiteFooter } from "./site-footer"
import { SiteHeader } from "./site-header"

/** Chrome for every page: the landing page and the 404. The whole of it is
 * the company's `h-card` (microformats): its URL in the header, its email
 * and description in the page, and its legal name, with its name, logo
 * and registered office out of sight, in the footer. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-card flex min-h-svh flex-col">
      <SiteHeader />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter />
    </div>
  )
}
