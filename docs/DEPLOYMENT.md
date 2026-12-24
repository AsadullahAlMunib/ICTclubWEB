# Deployment

## 1. Static site (free, live link)

GitHub Pages: repo **Settings → Pages → Build and deployment →
Deploy from a branch → `main` / `(root)` → Save.**
The site appears at `https://asadullahalmunib.github.io/ICTclubWEB/`.

Alternative: Cloudflare Pages connected to this repo, no build command,
output directory `/`.

## 2. Backend API

```bash
cd backend
npm install
npx wrangler d1 create ict-club-db   # paste database_id into wrangler.toml
npm run db:migrate:remote
npm run deploy
```

Then point the front-end at the Worker URL and replace demo-data calls.

## 3. First admin

Register through the site, then promote once:

```bash
npx wrangler d1 execute ict-club-db --remote \
  --command "UPDATE users SET role='admin', status='active' WHERE email='you@example.com';"
```

## Checklist before public launch

- [ ] Rate limiting on login / register / applications
- [ ] Remove test accounts; rotate any shared secrets
- [ ] Real club name, logo, committee and contact details
- [ ] Privacy policy and terms reviewed (current pages are demo text)
- [ ] Backup export tested from D1
