# Menu pruning proposal (Phase 4, done 2026-12-24)

Removed from menu and repo on the owner's instruction. These Admin options are unrealistic for a school
ICT club on a free static + Workers stack and mostly duplicate others:

| Menu | Why propose removing |
|---|---|
| Payment Gateway | No card payments planned; dues/donations are recorded manually in Finance. |
| API Management | No public API keys to manage; the Worker API is internal. |
| Third-Party Services | Nothing to configure until email/Turnstile connect; then one settings block is enough. |
| Social Media | Auto-posting lives in the owner's separate tools, not the club dashboard. |
| Bulk Email | Needs an email provider + consent handling; Announcements + notifications cover the need. |
| Email Config | Same as above; keep only when Resend connects. |
| Push Notifications | Phase 5 PWA item; menu before the feature exists is dead weight. |
| Widget Settings / Menu Management / Customization | Theme page covers colours; layout editing is a developer task. |
| Download Statistics / Resource Requests | Merge into Resources page counters. |
| Deactivated Users | A status filter on Users covers it. |

Keep: everything operational (users, approvals, events, courses,
exams, finance, certificates, polls, inventory, QR attendance,
feedback, support, calendar, audit/security logs, backup, SEO).
