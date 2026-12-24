# API reference (v0.1)

Base: the deployed Worker URL. JSON everywhere.
Errors: `{ "error": { "status": 403, "message": "..." } }`.
401 = signed out, 403 = signed in without permission, 404 = not found.

## Public
- `GET /api/health`
- `GET /api/public/events` — published public events
- `GET /api/public/notices` — published public notices
- `GET /api/public/blog` — published posts
- `POST /api/applications` — join application `{name, email, phone, class_name, section, roll, interests, reason}`

## Auth
- `POST /api/auth/register` `{name, email, password}` → guest/pending account
- `POST /api/auth/login` `{email, password}` → sets `ict_session` cookie
- `POST /api/auth/logout`
- `GET /api/me`

## Signed-in
- `GET /api/events`, `POST /api/events` (teacher posts go to pending)
- `POST /api/events/:id/register`
- `GET /api/notices`, `POST /api/notices` (moderator/admin)

## Moderator / Admin
- `GET /api/members` (member:read)
- `GET /api/applications` (pending list)
- `POST /api/applications/:id/approve` · `/reject`

## Admin
- `GET /api/admin/audit-log`
- `POST /api/admin/users/:id/role` `{role}` — also ends that user's sessions

More modules (courses, exams, projects, resources, finance) follow the same
pattern; schema for them already exists in `backend/migrations/0001_init.sql`.

## Club modules (Phase 4)

- `GET /api/courses` (member+), `POST /api/courses` (teacher),
  `POST /api/courses/:id/enroll` (member)
- `GET /api/projects`, `POST /api/projects` (member; starts pending)
- `POST /api/blog` (member/alumni pending, teacher/admin published),
  `POST /api/blog/:id/approve` (moderator)
- `GET /api/resources` (audience-filtered)
- `POST /api/attendance` (teacher/moderator; session_on + present ids)
- `GET /api/exams` (current members and staff)
- `GET /api/finance/summary` (teacher/admin),
  `POST /api/finance/payments` (admin only; amount in paisa)
