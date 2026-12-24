# Build system (Phase 2, 2026-12-24)

Source of truth is now `src/` (Eleventy templates). The HTML files at
the repo root are build output, kept because GitHub Pages currently
deploys from the branch root.

## Commands
- `npm install` — Eleventy 3.0.0 + Tailwind CLI 4.3.5 (pinned)
- `npm run build` — Tailwind CSS (minified, ~58 KB, replaces the
  287 KB browser runtime), data seed, Eleventy, sync HTML to root
- `npm run serve` — local dev server
- `npm test` — backend tests

## Structure
- `src/_includes/layouts/` — public, dashboard and bare layouts
- `src/_includes/partials/` — head, scripts, public header/footer
- `src/<role>/*.html`, `src/*.html` — page templates, URLs unchanged
- `data/*.json` — editable club data; `data/build-seed.mjs` generates
  `assets/js/demo-data.js`; `assets/js/data-layer.js` is the runtime
  interface (seed today, API later via `window.CLUB_API_BASE`)
- `assets/css/tailwind-input.css` — Tailwind source; output
  `assets/css/tailwind.css` is committed so Pages works without CI
- Repeated inline styles were extracted to component classes in
  `assets/css/app.css` (3,717 -> 1,286 inline styles)

## Fonts
Inter + Noto Sans Bengali are subset woff2 embedded as base64 in
`assets/css/fonts.css` with `font-display: swap`. Separate font files
were prepared and subset (Inter 48 KB -> 38 KB) but binary files
cannot be pushed through the current GitHub connector, so the
embedded CSS stays until the files are uploaded through the GitHub
web UI; then switch the `@font-face` URLs to `../fonts/*.woff2`.

## GitHub Actions deploy
`.github/workflows/pages.yml` builds with Eleventy and deploys
`_site`. It must be added by the repo owner (the connector has no
Workflows permission) and Pages source switched to GitHub Actions.
Until then, branch deploy from root keeps working.
