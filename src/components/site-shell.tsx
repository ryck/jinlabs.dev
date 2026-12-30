import { SiteFooter } from "./site-footer"
import { SiteHeader } from "./site-header"

/** Chrome for every page: the landing page and the 404. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter />
    </div>
  )
}
