# ICT Club API (backend)

Cloudflare Worker + D1. Free tier friendly. The static site in the repo root
talks to this API; until it is deployed, the site runs on labelled demo data.

## Run locally

```bash
cd backend
npm install
npx wrangler d1 create ict-club-db        # once; paste database_id into wrangler.toml
npm run db:migrate:local
npm run dev
npm test
```

## Deploy

```bash
npm run db:migrate:remote
npm run deploy
```

## Security notes

- Passwords: PBKDF2-HMAC-SHA256, 210k iterations, per-user salt.
- Sessions: opaque random tokens, stored hashed, HttpOnly + Secure +
  SameSite=Lax cookie, 30-day expiry, revoked on role change.
- Every private route checks authentication (401) then permission (403)
  on the server. Hiding buttons in the UI is only a hint.
- First admin: register normally, then promote once in D1:
  `UPDATE users SET role='admin', status='active' WHERE email='you@example.com';`
- Before public launch: add rate limiting on login/register/applications
  and remove any test accounts.

See `../docs/API.md` and `../docs/PERMISSIONS.md`.
