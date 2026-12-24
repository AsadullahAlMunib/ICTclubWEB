# Architecture

Static-only, by the owner's decision (2026-12-24): the site stays on
GitHub Pages with no backend.

```
Browser (GitHub Pages)
  src/ Eleventy templates -> built HTML at repo root
  admin/ moderator/ teacher/ member/ alumni/ guest/   one file per page
  events/ blog/ projects/ members/                    detail pages
  data/*.json           all site data, seed built to demo-data.js
  assets/js/crud.js     table CRUD, persisted in localStorage
  assets/js/forms.js    join/contact/register, saved on-device
  assets/js/qr.js       QR tickets, certificates, blog editor, lending
  assets/js/i18n.js     Bangla/English toggle
  assets/js/palette.js  Ctrl+K search
  sw.js                 PWA offline cache
```

- Interactive state lives in the visitor's browser (localStorage).
- The earlier Cloudflare Worker + D1 backend was removed from the repo;
  a copy is archived outside it if a real system is ever wanted.
- Times shown in Asia/Dhaka. Money in taka in the UI.
