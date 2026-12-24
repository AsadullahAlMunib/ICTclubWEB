# Changelog

## [0.5.0] - 2026-12-24

Phase 3 design (direction A, Showcase first, chosen by the owner):

- Homepage hero now features a real club project instead of a fake
  dashboard mockup, with a live countdown to the next published event.
- Real SVG logo (circuit nodes + code brackets) replaces the "I"
  letter in header, sidebar, login, favicon and OG image; PNG icon
  and 1200x630 OG renders prepared for owner upload (binary limit).
- Mobile tables become labelled card lists under 640px.
- Loading/empty/error/success state styles added; reduced-motion
  respected; hover animation reduced.
- WCAG 2.2 AA work: skip link, label-input association
  (2 -> 76 explicit `for`, rest are wrapping checkbox labels),
  visible keyboard focus, contrast-verified palette.
- Open Graph meta tags on every page.

## [0.4.0] - 2026-12-24

Phase 2 code foundation:

- Eleventy 3.0.0 templates in `src/` with public/dashboard/bare
  layouts and shared partials; all 196 URLs unchanged.
- Browser-runtime Tailwind replaced by built minified CSS
  (287 KB runtime -> 58 KB stylesheet).
- Repeated inline styles extracted to component classes
  (3,717 -> 1,286).
- Data layer: editable `data/*.json`, generated seed, runtime
  `ClubData` interface ready for the API.
- Fonts: subset woff2 prepared; embedded base64 CSS kept because
  binary files cannot be pushed through the connector (see
  docs/BUILD.md).
- GitHub Actions Pages workflow prepared (owner adds it; branch
  deploy keeps working meanwhile).

## [0.3.0] - 2026-12-24

Phase 1 urgent bugs and security:

- Public pages get an accessible mobile menu drawer; login panel
  heading contrast fixed; dashboard widgets are role-specific now.
- Public home and events show published events only.
- "Demo/Sample/Preview" wording removed from the interface.
- Theme is applied in `<head>` — no dark-mode white flash.
- Backend: PBKDF2 lowered to 100,000 iterations (Workers cap), login
  rate limit with 15-minute lockout after 5 failures, role-based
  audience filtering for events/notices and registration, atomic
  seat booking, last-admin demotion guard, CORS + bearer-token auth
  for the GitHub Pages front-end, email-verification design with an
  enforcement switch (provider not connected yet).
- Teacher/Moderator `event:register` reconciled between docs and code.
- Backend tests: 12 passing.

## 0.2.0 — 2026-12-24
- All pages built: 22 public pages and every role dashboard page
  (admin, moderator, teacher, member, alumni, guest) — 134 HTML pages.
- English interface, calm solid-colour design (no gradients), light/dark.
- Backend foundation: Cloudflare Worker API, D1 schema, permission matrix,
  auth with PBKDF2 + hashed sessions, tests.
- Docs: architecture, permissions, API, deployment.

## 0.1.0 — 2026-12-24
- Design system, home page, login with demo role picker, 6 role dashboards.
- Old PHP site preserved on branch `backup/old-php-site-2026-12-24`.
