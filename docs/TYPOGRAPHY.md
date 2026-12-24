# Typography

One type system for every page, defined in `assets/css/app.css`.
Fonts are embedded locally (`assets/css/fonts.css`) — no CDN.

- **Sans:** Inter (Latin) + Noto Sans Bengali (Bangla fallback)
- **Mono:** system mono stack for code

## Scale

| Token | Size | Use |
|---|---|---|
| `--fs-display` | clamp 34–56px | Hero headline |
| `--fs-h1` | clamp 27–38px | Page titles (public) |
| `--fs-h2` | clamp 21–27px | Section headings |
| `--fs-h3` | 18px | Card / subsection headings |
| `--fs-h4` | 15.5px | Small headings |
| `--fs-lead` | 17px | Intro paragraphs |
| `--fs-body` | 14.5px | Body text (14px on phones) |
| `--fs-small` | 13px | Secondary text |
| `--fs-caption` | 12px | Captions, timestamps |

Line heights: display 1.15, headings 1.25, body 1.65, long-form 1.75.
Letter spacing tightens as size grows; overlines/labels use +.09em uppercase.

## Classes

`.display`, `.lead`, `.small`, `.caption`, `.overline`, `.prose`
(long-form reading, 72ch measure), `.num` (tabular numbers for metrics/tables).

Rules: headings never use gradients; one accent colour; numbers in tables
and metrics are always tabular so columns stay aligned.
