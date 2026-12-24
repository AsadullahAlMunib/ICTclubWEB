# Roles and permissions

Teacher and Moderator are parallel branches — Teacher owns academics,
Moderator owns club operations. Neither is above the other.
Admin is above both. Alumni is a former member, not management.
Guest is an applicant waiting for approval.

| Area | Guest | Alumni | Member | Teacher | Moderator | Admin |
|---|---|---|---|---|---|---|
| Public pages, blog reading | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Join application + own status | ✓ | – | – | – | – | ✓ |
| Own profile / notifications | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Event registration | – | alumni/public | ✓ | ✓ | ✓ | ✓ |
| Courses / assignments / grades | – | – | own | own courses | – | ✓ |
| Exams | – | – | take | create + approve questions | – | ✓ |
| Projects | – | mentor | create/join | mentor | approve/assign | ✓ |
| Blog writing | – | with approval | with approval | ✓ | approve | ✓ |
| Join approvals, user verify/suspend | – | – | – | – | ✓ | ✓ |
| Notices / announcements | read public | read | read | read | publish | ✓ |
| Attendance | – | – | own | take | take | ✓ |
| Member list with phone/email | – | – | – | – | ✓ | ✓ |
| Alumni directory | – | ✓ (consent) | – | – | ✓ | ✓ |
| Jobs / guest sessions | – | propose | – | – | approve | ✓ |
| Finance | – | own donations | own dues | view only | record* | manage |
| Roles, settings, backup, API keys, audit | – | – | – | – | – | ✓ |

\* Moderator recording money with Admin verifying is still an open decision.

Rules that always apply:

- Server-side checks on every private read/write; UI hiding is only a hint.
- 401 when signed out, 403 when signed in without permission.
- Ownership: members/alumni touch only their own records.
- Public pages never show phone, email or roll numbers.
- Alumni contact details appear only with that alumnus's consent.
- Member → Alumni transition keeps history, badges and certificates.

The machine-readable matrix lives in `backend/src/permissions.js`.

## Content audiences (Phase 1)

Events and notices carry an audience: `public`, `members` or `alumni`.
The API filters by role — Guest sees public only, Alumni sees public +
alumni (never members-only), Member/Teacher see public + members,
Moderator/Admin see all. Event registration checks the audience too.
Teacher and Moderator both hold `event:register`, matching the table
above (reconciled with `backend/src/permissions.js` on 2026-12-24).
