# 3D Dashboard — Architecture

Self-contained static app. Everything lives in `3d-dashboard/`.

## Structure
- 18 pages: index (overview), members, events, projects, courses, analytics,
  profile, settings, notices, gallery, blog, attendance, finance,
  certificates, quiz, resources, support, login.
- `assets/style.css` — design system: dark indigo/violet/rose tokens, 3D cards
  (perspective tilt, layered depth shadows), 3D icon tiles, 3D bar charts,
  progress rings, responsive sidebar (hamburger drawer on mobile).
- `assets/app.js` — card tilt, sidebar toggle, toast notifications, live table
  search, lazy Three.js floating-object background with mouse parallax
  (pauses off-screen/hidden tab, respects prefers-reduced-motion,
  graceful no-WebGL fallback).
- `assets/three.module.min.js` — local Three.js, no CDN, no external requests.
- `data/club.json` — club numbers used across pages.

## Run
Any static server, e.g. `python3 -m http.server` inside this folder,
or GitHub Pages. No build step.

## Notes
Front-end only: forms/toasts are device-only previews, no server or accounts.
