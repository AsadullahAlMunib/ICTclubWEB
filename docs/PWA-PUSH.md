# PWA and push notifications

Done: web app manifest + service worker (`sw.js`) cache the core
assets, so the site installs and opens offline after first visit.

Push notifications would need a server storing push subscriptions
(VAPID keys) and sending via the Web Push protocol. The site is
static-only, so this is design notes only.
Design: subscribe button in Settings -> POST /api/push/subscribe ->
notices/events fan out to subscriptions; unsubscribe on logout.
Not planned while the site stays static.
