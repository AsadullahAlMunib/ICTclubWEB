# ICT Club Website & Dashboard

Static website and role-based dashboard for ICT Club, hosted free on
GitHub Pages: https://asadullahalmunib.github.io/ICTclubWEB/

No backend: data lives in `data/*.json`, and interactive changes
(CRUD edits, form submissions, tickets, certificates, quiz scores)
are saved in the visitor's browser via localStorage.

## Structure

- `src/` — Eleventy templates (source of truth); built HTML is synced
  to the repo root for GitHub Pages
- `admin/`, `moderator/`, `teacher/`, `member/`, `alumni/`, `guest/` —
  one folder per role, one HTML file per page
- `events/`, `blog/`, `projects/`, `members/` — detail pages
- `data/*.json` — all site data (members, events, projects, blog,
  notices, courses, quiz, gallery, committee, FAQ, finance, attendance)
- `assets/css/` — design system, built Tailwind, embedded subset fonts
- `assets/js/` — layout/menus, CRUD, forms, i18n, Ctrl+K search, QR
- `assets/js/vendor/` — local libraries (Alpine, Lucide subset, QR,
  Markdown). No CDN needed; works offline as a PWA.

## Design

Cloudflare-style minimal, solid colours only (no gradients), Indigo
Violet palette, light and dark themes, Bangla/English toggle, fully
responsive. Lighthouse: Performance 95, Accessibility 100,
Best Practices 100, SEO 100.

## Login

Open `login.html`, pick a role, and enter that role's dashboard.
This is a front-end system; there are no real accounts.

Old PHP site is preserved on branch `backup/old-php-site-2026-12-24`.

## Build

Eleventy + Tailwind build; see [docs/BUILD.md](docs/BUILD.md).
Run `npm install` then `npm run build`.
