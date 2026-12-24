# PWA and push notifications

Done: web app manifest + service worker (`sw.js`) cache the core
assets, so the site installs and opens offline after first visit.

Push notifications need the backend: a Worker endpoint storing push
subscriptions (VAPID keys) and sending via the Web Push protocol.
Design: subscribe button in Settings -> POST /api/push/subscribe ->
notices/events fan out to subscriptions; unsubscribe on logout.
Connect after backend deployment; no third-party push service needed.
