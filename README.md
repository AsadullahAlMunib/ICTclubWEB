# ICT Club Website & Dashboard

Static front-end for the ICT Club website and role-based management dashboard.
Design preview with clearly labelled demo data — backend comes next.

## Structure

- `index.html` — public home page; other public pages beside it
  (about, committee, events, projects, blog, notices, gallery, alumni,
  members, join, contact, FAQ, login, register)
- `admin/`, `moderator/`, `teacher/`, `member/`, `alumni/`, `guest/` —
  one folder per role, one HTML file per page
- `assets/css/` — design system (`app.css`) and embedded fonts (`fonts.css`)
- `assets/js/` — shared layout/menu config (`layout.js`), demo data
  (`demo-data.js`), small behaviours (`app.js`)
- `assets/js/vendor/` — local libraries: Tailwind CSS v4.3.5 (browser build),
  Alpine.js, Lucide icons. No CDN needed; works offline.

## Design

Cloudflare-style minimal, solid colours only (no gradients), light and dark
themes, fully responsive, English interface.

## Demo login

Open `login.html`, pick a role, and enter that role's dashboard.
This is a design preview — real sign-in starts when the backend is connected.

Old PHP site is preserved on branch `backup/old-php-site-2026-12-24`.


## Build

Eleventy + Tailwind build; see [docs/BUILD.md](docs/BUILD.md). Run `npm install` then `npm run build`.
