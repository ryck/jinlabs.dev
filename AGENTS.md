# Agents guidelines

Landing page for Jinlabs, served at https://jinlabs.com.

- Stack: TanStack Start (prerendered, static `dist/client`), React 19, Tailwind v4, shadcn/ui `base-nova` on Base UI. pnpm. Same stack and chrome as the sibling sites (trmnl-x.ryck.dev, dotfiles.ryck.dev): keep `src/lib/link.ts`, `src/components/theme-toggle.tsx`, `site-footer.tsx` and the palette in `src/styles/globals.css` in step with them.
- One deliberate difference from the siblings: `--primary` is the bright amber in both themes, not bronze in light. Amber is ~2:1 on white, so never use it for small text.
- The mark (a conical flask of amber with a brush 人 submerged in it) has one source, `src/lib/mark.ts`. `src/components/mark.tsx` renders it (`MarkIcon` static, `AnimatedMark` CSS-animated, styles in globals.css), and `pnpm images` writes `public/logo.svg`, `public/favicon.svg` and the PNG icons from it. Never edit those files by hand; change `mark.ts` and rerun `pnpm images`.
- Copy and links live in `src/lib/site.ts`.
- Navigating elements are links: use `buttonVariants` on `<Link>`/`<a>`.
- Before committing: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build`.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`). Commits and PRs are authored by the owner alone: no `Co-Authored-By` trailers and no "Generated with" lines.
