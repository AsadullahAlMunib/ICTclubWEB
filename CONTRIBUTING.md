# Contributing

- One HTML file per page; role pages live in their role folder.
- Shared sidebar/topbar comes from `assets/js/layout.js` — add menu items
  there, not by copying markup into pages.
- Design: solid colours only, no gradients. One blue primary, one orange
  accent, neutral greys. Check light and dark, phone and desktop.
- Demo data must stay clearly labelled until the API replaces it.
- Never put real member phone numbers, emails or passwords in the repo.
- Backend: every private route checks auth (401) then permission (403)
  on the server. Add a test for each new permission path.
