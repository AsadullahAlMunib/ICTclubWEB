# Changelog

## 1.2.0 - 2026-12-24
- Premium design P3: activity feed with filters (derived from JSON),
  searchable/filterable resource library with real file downloads,
  support conversation UI and star-rating feedback (both clearly
  on-device only). Full audit: 154 page-views at 375/1280 light/dark,
  zero overflow, zero page errors, zero broken links.

## 1.1.0 - 2026-12-24
- Premium design P2: topbar notification/profile panels, theme
  slide-over (appearance, accent, density; persisted), gallery
  lightbox (keyboard + touch swipe), interactive calendar month view
  with event details, 3-step Join wizard with validation, review and
  saved-application success. Trend chips now compare against the
  previous 3-month average; balance sparkline shows cumulative balance.

## 1.0.0 - 2026-12-24
- Premium design P1: data-computed role dashboards (sparkline metric
  cards, progress rings, timelines, membership card), sidebar count
  badges + collapsible rail, breadcrumbs, numbered pagination with
  entries selector, design system doc. Fixed Lucide subset icon shim.

## [0.9.0] - 2026-12-24

Static-only decision: the site stays on GitHub Pages, so the
Cloudflare Worker + D1 backend was removed from the repo (archived
outside it). Menu pruning done (13 unrealistic admin pages removed).
Lighthouse 95/100/100/100 after icon subsetting and lazy loading.

## [0.8.0] - 2026-12-24

Remaining items 1-2: data volumes and Lighthouse.

- Seed data at brief volumes: 60 members, 15 alumni, 12 events,
  10 projects, 15 blog posts, 10 notices, 8 courses, 30 quiz
  questions, 24 gallery items, committee, FAQ, 12 months of
  attendance and finance. UI numbers reconciled (60/15/10/12).
- Detail pages generated for every new event/blog/project (239 pages).
- Lighthouse: accessibility 100, best practices 100, SEO 100.
  Heavy vendor libraries lazy-load only where needed; scripts defer;
  fonts load non-blocking. Performance is measured on the live
  (gzipped) site.

## [0.7.0] - 2026-12-24

Phase 5 features (static-first):

- Bangla/English toggle in the public header (navigation + common
  strings, persisted).
- Event registration issues a QR ticket; QR attendance page scans
  with the camera or accepts a ticket ID manually.
- Certificates open as a printable sheet with a unique ID and QR;
  public verify page checks ticket/certificate IDs.
- Ctrl+K global search over pages, events, blog and projects.
- Practice quiz: 30 questions, 10-minute timer, instant score.
- Programming practice problems with on-device checks.
- Member portfolio pages (no phone/roll; consent-based contact).
- Markdown blog editor with sanitized preview (marked + DOMPurify),
  submitting into the approval queue.
- Equipment lending requests from the inventory page.
- PWA: service worker caches core assets for offline/install;
  push notifications designed in docs/PWA-PUSH.md (needs backend).
- SEO: canonical URLs and Organization JSON-LD on every page.
- CREDITS.md added; all imagery is original SVG.

## [0.6.0] - 2026-12-24

Phase 4, static-first (site stays on GitHub Pages):

- Generic CRUD for every table: search, status filter, column sort,
  pagination, bulk delete, CSV export, add/edit/view/delete/approve
  in a modal. Rows persist in localStorage until the API connects.
- Join/contact/forgot forms validate and save on-device; register
  enforces 8+ character passwords; join interest tags are selectable.
- Separate detail pages for each published event, blog post and
  project; cards link to them.
- Settings toggles and theme colours persist and apply immediately.
- Menu pruning proposal written (docs/MENU-PRUNING-PROPOSAL.md);
  nothing removed without the owner's decision.
- Backend modules added with tests: courses + enrolment, projects,
  blog with approval flow, resources (audience-filtered), attendance,
  exams list, finance summary + admin-only payment recording.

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
