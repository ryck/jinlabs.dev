# Agents guidelines

Landing page for Jinlabs, served at https://jinlabs.dev (jinlabs.com will redirect to it). The email is info@jinlabs.dev, forwarded by ImprovMX (MX and SPF records on Vercel DNS).

- Stack: TanStack Start (prerendered, static `dist/client`), React 19, Tailwind v4, shadcn/ui `base-nova` on Base UI. pnpm. Same stack and chrome as the sibling sites (trmnl-x.ryck.dev, dotfiles.ryck.dev): keep `src/lib/link.ts`, `src/components/theme-toggle.tsx`, `site-footer.tsx` and the palette in `src/styles/globals.css` in step with them.
- One deliberate difference from the siblings: `--primary` is the bright amber in both themes, not bronze in light. Amber is ~2:1 on white, so never use it for small text.
- The mark (Lucide's conical flask, half full of amber; animated, small brush 人 rise in it as bubbles) has one source, `src/lib/mark.ts`. `src/components/mark.tsx` renders it (`MarkIcon` static, `AnimatedMark` CSS-animated, `.flask-*` styles in globals.css), and `pnpm images` writes `public/logo.svg`, `public/favicon.svg`, `public/favicon.ico` and the PNG icons from it. Never edit those files by hand; change `mark.ts` and rerun `pnpm images`.
- The classic mark (big flask, brush 人 submerged) is kept, unused, in `src/lib/mark-classic.ts` and `src/components/mark-classic.tsx` (`.mark-*` styles). Don't delete it.
- Copy and links live in `src/lib/site.ts`.
- Security headers are in `vercel.json`, as ryck.dev's: no framing, `nosniff`, HSTS with subdomains, a referrer policy, and a `Permissions-Policy` that turns off what the site doesn't use. It leaves the motion sensors (the liquid's tilt) and the clipboard (the copy button) allowed. The CSP only stops framing: the inline scripts (theme, TanStack's) would need per-build hashes.
- Navigating elements are links: use `buttonVariants` on `<Link>`/`<a>`.
- Before committing: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e`.
- `pnpm test:e2e` runs the Playwright tests in `e2e/` against the production build, in the installed Chrome (as on ryck.dev); CI runs them too. They can't see into the liquid's canvas, so under automation (`navigator.webdriver`) the liquid exposes `window.liquidProbe` (bubble positions, party strength, frames drawn) and renders at a quarter of its resolution, as CI's runners draw WebGL in software: keep the probe in step if the bubbles change.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`). Commits and PRs are authored by the owner alone: no `Co-Authored-By` trailers and no "Generated with" lines.
