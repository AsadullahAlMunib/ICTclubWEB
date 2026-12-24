-- ICT Club database schema (Cloudflare D1 / SQLite)
-- Times are stored in UTC ISO-8601 and displayed in Asia/Dhaka.
-- Money is stored as integer paisa.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'guest'
                CHECK (role IN ('admin','moderator','teacher','member','alumni','guest')),
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','active','suspended','archived')),
  class_name    TEXT,
  section       TEXT,
  roll          TEXT,
  batch         TEXT,
  position      TEXT,
  bio           TEXT,
  show_phone    INTEGER NOT NULL DEFAULT 0,
  show_email    INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id),
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS applications (
  id          TEXT PRIMARY KEY,
  user_id     TEXT REFERENCES users(id),
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  phone       TEXT,
  class_name  TEXT,
  section     TEXT,
  roll        TEXT,
  interests   TEXT,
  reason      TEXT,
  status      TEXT NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','approved','rejected')),
  reviewed_by TEXT REFERENCES users(id),
  created_at  TEXT NOT NULL,
  reviewed_at TEXT
);

CREATE TABLE IF NOT EXISTS events (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT,
  venue       TEXT,
  starts_at   TEXT NOT NULL,
  ends_at     TEXT,
  seats       INTEGER,
  audience    TEXT NOT NULL DEFAULT 'members'
              CHECK (audience IN ('public','members','alumni')),
  status      TEXT NOT NULL DEFAULT 'draft'
              CHECK (status IN ('draft','pending','published','archived')),
  created_by  TEXT REFERENCES users(id),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_registrations (
  id         TEXT PRIMARY KEY,
  event_id   TEXT NOT NULL REFERENCES events(id),
  user_id    TEXT NOT NULL REFERENCES users(id),
  status     TEXT NOT NULL DEFAULT 'registered'
             CHECK (status IN ('registered','attended','cancelled')),
  created_at TEXT NOT NULL,
  UNIQUE (event_id, user_id)
);

CREATE TABLE IF NOT EXISTS notices (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  audience   TEXT NOT NULL DEFAULT 'members'
             CHECK (audience IN ('public','members','alumni')),
  pinned     INTEGER NOT NULL DEFAULT 0,
  status     TEXT NOT NULL DEFAULT 'draft'
             CHECK (status IN ('draft','published','archived')),
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,
  slug       TEXT NOT NULL UNIQUE,
  body       TEXT NOT NULL,
  category   TEXT,
  status     TEXT NOT NULL DEFAULT 'draft'
             CHECK (status IN ('draft','pending','published','archived')),
  author_id  TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comments (
  id         TEXT PRIMARY KEY,
  post_id    TEXT NOT NULL REFERENCES blog_posts(id),
  author_id  TEXT NOT NULL REFERENCES users(id),
  body       TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'visible'
             CHECK (status IN ('visible','hidden','reported')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT,
  progress    INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  status      TEXT NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','in-progress','completed','archived')),
  created_by  TEXT REFERENCES users(id),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS project_members (
  project_id TEXT NOT NULL REFERENCES projects(id),
  user_id    TEXT NOT NULL REFERENCES users(id),
  role       TEXT NOT NULL DEFAULT 'member',
  PRIMARY KEY (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS courses (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT,
  teacher_id  TEXT REFERENCES users(id),
  status      TEXT NOT NULL DEFAULT 'running'
              CHECK (status IN ('draft','running','finished','archived')),
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS course_enrollments (
  course_id  TEXT NOT NULL REFERENCES courses(id),
  user_id    TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (course_id, user_id)
);

CREATE TABLE IF NOT EXISTS assignments (
  id         TEXT PRIMARY KEY,
  course_id  TEXT NOT NULL REFERENCES courses(id),
  title      TEXT NOT NULL,
  body       TEXT,
  due_at     TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS submissions (
  id            TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES assignments(id),
  user_id       TEXT NOT NULL REFERENCES users(id),
  body          TEXT,
  grade         INTEGER,
  feedback      TEXT,
  submitted_at  TEXT NOT NULL,
  UNIQUE (assignment_id, user_id)
);

CREATE TABLE IF NOT EXISTS exams (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  course_id   TEXT REFERENCES courses(id),
  starts_at   TEXT,
  duration_min INTEGER,
  status      TEXT NOT NULL DEFAULT 'draft'
              CHECK (status IN ('draft','published','completed','archived')),
  created_by  TEXT REFERENCES users(id),
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exam_questions (
  id         TEXT PRIMARY KEY,
  exam_id    TEXT NOT NULL REFERENCES exams(id),
  question   TEXT NOT NULL,
  options    TEXT NOT NULL,           -- JSON array
  answer_idx INTEGER NOT NULL,
  marks      INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id           TEXT PRIMARY KEY,
  exam_id      TEXT NOT NULL REFERENCES exams(id),
  user_id      TEXT NOT NULL REFERENCES users(id),
  answers      TEXT NOT NULL,         -- JSON object
  score        INTEGER,
  submitted_at TEXT NOT NULL,
  UNIQUE (exam_id, user_id)
);

CREATE TABLE IF NOT EXISTS attendance (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  event_id   TEXT REFERENCES events(id),
  session_on TEXT NOT NULL,           -- YYYY-MM-DD (Asia/Dhaka)
  present    INTEGER NOT NULL DEFAULT 1,
  marked_by  TEXT REFERENCES users(id),
  UNIQUE (user_id, session_on, event_id)
);

CREATE TABLE IF NOT EXISTS resources (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'document',
  file_key    TEXT NOT NULL,          -- R2 object key
  size_bytes  INTEGER,
  audience    TEXT NOT NULL DEFAULT 'members'
              CHECK (audience IN ('public','members','alumni')),
  downloads   INTEGER NOT NULL DEFAULT 0,
  uploaded_by TEXT REFERENCES users(id),
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS badges (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS user_badges (
  user_id   TEXT NOT NULL REFERENCES users(id),
  badge_id  TEXT NOT NULL REFERENCES badges(id),
  earned_at TEXT NOT NULL,
  PRIMARY KEY (user_id, badge_id)
);

CREATE TABLE IF NOT EXISTS certificates (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  title      TEXT NOT NULL,
  issued_at  TEXT NOT NULL,
  file_key   TEXT
);

CREATE TABLE IF NOT EXISTS jobs (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  organisation TEXT,
  location     TEXT,
  kind         TEXT NOT NULL DEFAULT 'internship',
  description  TEXT,
  status       TEXT NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending','open','closed','archived')),
  posted_by    TEXT REFERENCES users(id),
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  title      TEXT NOT NULL,
  body       TEXT,
  read_at    TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read_at);

CREATE TABLE IF NOT EXISTS payments (
  id           TEXT PRIMARY KEY,
  user_id      TEXT REFERENCES users(id),
  kind         TEXT NOT NULL DEFAULT 'dues'
               CHECK (kind IN ('dues','donation','event','other')),
  amount_paisa INTEGER NOT NULL CHECK (amount_paisa >= 0),
  status       TEXT NOT NULL DEFAULT 'recorded'
               CHECK (status IN ('recorded','verified','refunded')),
  recorded_by  TEXT REFERENCES users(id),
  verified_by  TEXT REFERENCES users(id),
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id         TEXT PRIMARY KEY,
  actor_id   TEXT REFERENCES users(id),
  action     TEXT NOT NULL,
  target     TEXT,
  detail     TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at);
