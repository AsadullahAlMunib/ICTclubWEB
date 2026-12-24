# Architecture

```
Browser (static site, this repo root)
  index.html + public pages
  admin/ moderator/ teacher/ member/ alumni/ guest/   one file per page
  assets/css/app.css        design system (solid colours, light/dark)
  assets/js/layout.js       one menu config per role -> sidebar + topbar
  assets/js/demo-data.js    labelled demo data (replaced by API calls)
  assets/js/vendor/         Tailwind v4.3.5, Alpine.js, Lucide (local, offline)
        |
        |  fetch() JSON, session cookie
        v
Cloudflare Worker (backend/src/index.js)
  auth (PBKDF2 + hashed session tokens)
  permission checks (backend/src/permissions.js)
        |
        v
Cloudflare D1 (SQLite)  backend/migrations/0001_init.sql
Cloudflare R2           resource/certificate files (when enabled)
```

Decisions:

- Static-first: the whole design preview works without a server and can be
  hosted free on GitHub Pages or Cloudflare Pages.
- One Worker + one database: small enough to maintain from a phone.
- Times stored in UTC, shown in Asia/Dhaka. Money stored as integer paisa.
- Soft states (pending/draft/archived/suspended) instead of hard deletes.
- No new Cloudflare cron triggers are assumed — the account's free cron
  slots are used by the auto-poster tools; timed work is checked at
  request time instead.
