// Backend tests with a tiny in-memory fake D1.
// Covers: permission matrix, password hashing, 401/403 guards,
// register -> login -> me, application approval promoting guest to member.
import test from "node:test";
import assert from "node:assert/strict";
import worker, { hashPassword, verifyPassword } from "../src/index.js";
import { hasPermission } from "../src/permissions.js";

class FakeDB {
  constructor() {
    this.users = new Map();       // email -> row
    this.usersById = new Map();
    this.sessions = new Map();    // token_hash -> {user_id, expires_at}
    this.applications = new Map();
    this.audit = [];
    this.events = [];
    this.notices = [];
    this.registrations = new Set();
    this.loginAttempts = [];
    this.rows = { courses: [], projects: [], blog: [], resources: [], exams: [], payments: [], attendance: [], enrollments: new Set() };
  }
  prepare(sql) {
    const db = this;
    return {
      _args: [],
      bind(...args) { this._args = args; return this; },
      async first() {
        const a = this._args;
        if (sql.includes("FROM sessions")) {
          const s = db.sessions.get(a[0]);
          if (!s || s.expires_at <= a[1]) return null;
          const u = db.usersById.get(s.user_id);
          return u ? { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status } : null;
        }
        if (sql.includes("SELECT id FROM users WHERE email")) {
          const u = db.users.get(a[0]); return u ? { id: u.id } : null;
        }
        if (sql.includes("FROM users WHERE email")) return db.users.get(a[0]) || null;
        if (sql.includes("FROM applications WHERE id")) return db.applications.get(a[0]) || null;
        if (sql.includes("FROM events WHERE id")) {
          return db.events.find((e) => e.id === a[0] && e.status === "published") || null;
        }
        if (sql.includes("FROM payments")) {
          return { total_paisa: db.rows.payments.reduce((n, x) => n + x.amount, 0),
                   entries: db.rows.payments.length };
        }
        if (sql.includes("FROM login_attempts")) {
          return { n: db.loginAttempts.filter((x) =>
            !x.success && x.created_at > a[0] && (x.email === a[1] || x.ip === a[2])).length };
        }
        if (sql.includes("COUNT(*) AS n FROM users")) {
          return { n: [...db.usersById.values()].filter(
            (u) => u.role === "admin" && u.status !== "archived").length };
        }
        if (sql.includes("SELECT role FROM users WHERE id")) {
          const u = db.usersById.get(a[0]); return u ? { role: u.role } : null;
        }
        if (sql.includes("email_verified_at")) {
          const u = db.users.get(a[0]);
          return u ? { email_verified_at: u.email_verified_at || null } : null;
        }
        if (sql.includes("FROM event_registrations WHERE event_id")) {
          return db.registrations.has(`${a[0]}:${a[1]}`) ? { id: "x" } : null;
        }
        if (sql.includes("COUNT(*)")) {
          return { n: [...db.registrations].filter((r) => r.startsWith(a[0] + ":")).length };
        }
        return null;
      },
      async all() {
        const a = this._args;
        if (sql.includes("FROM users")) {
          return { results: [...db.usersById.values()].map(
            ({ password_hash, ...u }) => u) };
        }
        if (sql.includes("FROM applications")) {
          return { results: [...db.applications.values()].filter((x) => x.status === "pending") };
        }
        if (sql.includes("FROM events")) {
          return { results: db.events.filter((e) =>
            e.status === "published" && (a.length === 0 || a.includes(e.audience || "members"))) };
        }
        if (sql.includes("FROM notices")) {
          return { results: db.notices.filter((n) =>
            (n.status || "published") === "published" &&
            (a.length === 0 || a.includes(n.audience || "members"))) };
        }
        if (sql.includes("FROM audit_log")) return { results: db.audit };
        if (sql.includes("FROM courses")) return { results: db.rows.courses };
        if (sql.includes("FROM projects")) return { results: db.rows.projects };
        if (sql.includes("FROM resources")) {
          return { results: db.rows.resources.filter((r) => a.includes(r.audience)) };
        }
        if (sql.includes("FROM exams")) return { results: db.rows.exams };
        return { results: [] };
      },
      async run() {
        const a = this._args;
        if (sql.startsWith("INSERT INTO users")) {
          const [id, name, email, password_hash] = a;
          const row = { id, name, email, password_hash, role: "guest", status: "pending" };
          db.users.set(email, row); db.usersById.set(id, row);
        } else if (sql.startsWith("INSERT INTO sessions")) {
          db.sessions.set(a[2], { user_id: a[1], expires_at: a[3] });
        } else if (sql.startsWith("DELETE FROM sessions WHERE token_hash")) {
          db.sessions.delete(a[0]);
        } else if (sql.startsWith("DELETE FROM sessions WHERE user_id")) {
          for (const [k, v] of db.sessions) if (v.user_id === a[0]) db.sessions.delete(k);
        } else if (sql.startsWith("INSERT INTO applications")) {
          db.applications.set(a[0], { id: a[0], name: a[1], email: a[2], status: "pending" });
        } else if (sql.startsWith("UPDATE applications")) {
          const app = db.applications.get(a[3]); if (app) app.status = a[0];
        } else if (sql.includes("UPDATE users SET role = 'member'")) {
          const u = db.users.get(a[1]);
          if (u && u.role === "guest") { u.role = "member"; u.status = "active"; }
        } else if (sql.startsWith("UPDATE users SET role = ?")) {
          const u = db.usersById.get(a[2]); if (u) u.role = a[0];
        } else if (sql.startsWith("INSERT INTO login_attempts")) {
          db.loginAttempts.push({ email: a[1], ip: a[2], success: a[3], created_at: a[4] });
        } else if (sql.startsWith("INSERT INTO events")) {
          db.events.push({ id: a[0], title: a[1], seats: a[5], audience: a[6], status: a[7] });
        } else if (sql.startsWith("INSERT INTO event_registrations")) {
          // Atomic insert-select: args id, user_id, created_at, event_id, user_id
          const event = db.events.find((e) => e.id === a[3] && e.status === "published");
          const key = `${a[3]}:${a[1]}`;
          const taken = [...db.registrations].filter((r) => r.startsWith(a[3] + ":")).length;
          if (!event || db.registrations.has(key) ||
              (event.seats && taken >= event.seats)) {
            return { success: true, meta: { changes: 0 } };
          }
          db.registrations.add(key);
          return { success: true, meta: { changes: 1 } };
        } else if (sql.startsWith("INSERT INTO notices")) {
          db.notices.push({ id: a[0], title: a[1], audience: a[3], status: "published" });
        } else if (sql.startsWith("INSERT INTO courses")) {
          db.rows.courses.push({ id: a[0], title: a[1], status: "running" });
        } else if (sql.startsWith("INSERT INTO course_enrollments")) {
          const k = a[0] + ":" + a[1];
          if (db.rows.enrollments.has(k)) throw new Error("UNIQUE");
          db.rows.enrollments.add(k);
        } else if (sql.startsWith("INSERT INTO projects")) {
          db.rows.projects.push({ id: a[0], title: a[1], status: "pending" });
        } else if (sql.startsWith("INSERT INTO blog_posts")) {
          db.rows.blog.push({ id: a[0], title: a[1], slug: a[2], status: a[5] });
        } else if (sql.startsWith("UPDATE blog_posts")) {
          const post = db.rows.blog.find((x) => x.id === a[1]);
          if (post) post.status = "published";
        } else if (sql.includes("INTO attendance")) {
          db.rows.attendance.push({ user_id: a[1], session_on: a[3] });
        } else if (sql.startsWith("INSERT INTO payments")) {
          db.rows.payments.push({ id: a[0], kind: a[2], amount: a[3] });
        } else if (sql.startsWith("INSERT INTO audit_log")) {
          db.audit.push({ action: a[2], target: a[3] });
        }
        return { success: true };
      },
    };
  }
}

async function call(db, method, path, { body, cookie, env = {} } = {}) {
  const res = await worker.fetch(new Request("http://localhost" + path, {
    method,
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }), { DB: db, ...env });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null,
           cookie: res.headers.get("set-cookie") };
}

async function makeUser(db, email, role, status = "active") {
  const id = crypto.randomUUID();
  const row = { id, name: email.split("@")[0], email, role, status,
                password_hash: await hashPassword("correct-password") };
  db.users.set(email, row); db.usersById.set(id, row);
  const login = await call(db, "POST", "/api/auth/login",
    { body: { email, password: "correct-password" } });
  assert.equal(login.status, 200);
  return { id, cookie: login.cookie.split(";")[0] };
}

test("permission matrix: parallel teacher/moderator branches", () => {
  assert.equal(hasPermission("moderator", "application:approve"), true);
  assert.equal(hasPermission("moderator", "course:create"), false);
  assert.equal(hasPermission("teacher", "course:create"), true);
  assert.equal(hasPermission("teacher", "application:approve"), false);
  assert.equal(hasPermission("member", "notice:publish"), false);
  assert.equal(hasPermission("guest", "event:register"), false);
  assert.equal(hasPermission("alumni", "exam:take"), false);
  assert.equal(hasPermission("admin", "anything:at-all"), true);
});

test("password hashing round-trip", async () => {
  const hash = await hashPassword("s3cret-password");
  assert.match(hash, /^pbkdf2\$100000\$/); // Workers cap
  assert.equal(await verifyPassword("s3cret-password", hash), true);
  assert.equal(await verifyPassword("wrong-password", hash), false);
});

test("guards: signed out 401, wrong role 403, right role 200", async () => {
  const db = new FakeDB();
  assert.equal((await call(db, "GET", "/api/members")).status, 401);
  const member = await makeUser(db, "member@example.com", "member");
  assert.equal((await call(db, "GET", "/api/members", { cookie: member.cookie })).status, 403);
  const mod = await makeUser(db, "mod@example.com", "moderator");
  const ok = await call(db, "GET", "/api/members", { cookie: mod.cookie });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.members.length, 2);
  assert.equal(ok.data.members[0].password_hash, undefined);
});

test("register, login, me, wrong password, logout", async () => {
  const db = new FakeDB();
  const reg = await call(db, "POST", "/api/auth/register",
    { body: { name: "Rafiul Islam", email: "rafi@example.com", password: "long-password" } });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.role, "guest");
  const bad = await call(db, "POST", "/api/auth/login",
    { body: { email: "rafi@example.com", password: "nope-nope" } });
  assert.equal(bad.status, 401);
  const login = await call(db, "POST", "/api/auth/login",
    { body: { email: "rafi@example.com", password: "long-password" } });
  assert.equal(login.status, 200);
  assert.match(login.cookie, /HttpOnly/);
  assert.match(login.cookie, /Secure/);
  assert.match(login.cookie, /SameSite=Lax/);
  const cookie = login.cookie.split(";")[0];
  const me = await call(db, "GET", "/api/me", { cookie });
  assert.equal(me.data.user.role, "guest");
  await call(db, "POST", "/api/auth/logout", { cookie });
  assert.equal((await call(db, "GET", "/api/me", { cookie })).status, 401);
});

test("application approval promotes guest to member", async () => {
  const db = new FakeDB();
  await call(db, "POST", "/api/auth/register",
    { body: { name: "Rafiul Islam", email: "rafi@example.com", password: "long-password" } });
  const app = await call(db, "POST", "/api/applications",
    { body: { name: "Rafiul Islam", email: "rafi@example.com", class_name: "Class 9" } });
  assert.equal(app.status, 201);
  const member = await makeUser(db, "member@example.com", "member");
  const denied = await call(db, "POST", `/api/applications/${app.data.id}/approve`,
    { cookie: member.cookie });
  assert.equal(denied.status, 403);
  const mod = await makeUser(db, "mod@example.com", "moderator");
  const ok = await call(db, "POST", `/api/applications/${app.data.id}/approve`,
    { cookie: mod.cookie });
  assert.equal(ok.status, 200);
  assert.equal(db.users.get("rafi@example.com").role, "member");
  assert.equal(db.users.get("rafi@example.com").status, "active");
  assert.ok(db.audit.some((e) => e.action === "application:approved"));
});

test("events: teacher creates pending, member registers once", async () => {
  const db = new FakeDB();
  const teacher = await makeUser(db, "teacher@example.com", "teacher");
  const created = await call(db, "POST", "/api/events",
    { cookie: teacher.cookie, body: { title: "AI Seminar", starts_at: "2026-01-11T16:00:00Z", seats: 80 } });
  assert.equal(created.status, 201);
  assert.equal(created.data.status, "pending");
  db.events[0].status = "published"; // admin publishes
  const member = await makeUser(db, "member@example.com", "member");
  const reg = await call(db, "POST", `/api/events/${created.data.id}/register`,
    { cookie: member.cookie });
  assert.equal(reg.status, 201);
  const again = await call(db, "POST", `/api/events/${created.data.id}/register`,
    { cookie: member.cookie });
  assert.equal(again.status, 409);
  const guest = await makeUser(db, "guest@example.com", "guest", "pending");
  const denied = await call(db, "POST", `/api/events/${created.data.id}/register`,
    { cookie: guest.cookie });
  assert.equal(denied.status, 403);
});

test("login lockout after 5 failures", async () => {
  const db = new FakeDB();
  await makeUser(db, "member@example.com", "member");
  for (let i = 0; i < 5; i++) {
    const bad = await call(db, "POST", "/api/auth/login",
      { body: { email: "member@example.com", password: "wrong-password" } });
    assert.equal(bad.status, 401);
  }
  const locked = await call(db, "POST", "/api/auth/login",
    { body: { email: "member@example.com", password: "correct-password" } });
  assert.equal(locked.status, 429);
});

test("audience filtering: guest and alumni never see members-only", async () => {
  const db = new FakeDB();
  db.events.push(
    { id: "e1", title: "Public", audience: "public", status: "published" },
    { id: "e2", title: "Members", audience: "members", status: "published" },
    { id: "e3", title: "Alumni", audience: "alumni", status: "published" },
    { id: "e4", title: "Draft", audience: "public", status: "draft" });
  db.notices.push(
    { id: "n1", title: "Public", audience: "public", status: "published" },
    { id: "n2", title: "Members", audience: "members", status: "published" });
  const guest = await makeUser(db, "guest@example.com", "guest", "pending");
  const g = await call(db, "GET", "/api/events", { cookie: guest.cookie });
  assert.deepEqual(g.data.events.map((e) => e.id), ["e1"]);
  const gn = await call(db, "GET", "/api/notices", { cookie: guest.cookie });
  assert.deepEqual(gn.data.notices.map((n) => n.id), ["n1"]);
  const alumni = await makeUser(db, "alumni@example.com", "alumni");
  const a = await call(db, "GET", "/api/events", { cookie: alumni.cookie });
  assert.deepEqual(a.data.events.map((e) => e.id), ["e1", "e3"]);
  const denied = await call(db, "POST", "/api/events/e2/register",
    { cookie: alumni.cookie });
  assert.equal(denied.status, 403);
});

test("seat limit: last seat cannot be oversold", async () => {
  const db = new FakeDB();
  db.events.push({ id: "e1", title: "Tiny", seats: 1, audience: "members", status: "published" });
  const m1 = await makeUser(db, "m1@example.com", "member");
  const m2 = await makeUser(db, "m2@example.com", "member");
  assert.equal((await call(db, "POST", "/api/events/e1/register", { cookie: m1.cookie })).status, 201);
  const full = await call(db, "POST", "/api/events/e1/register", { cookie: m2.cookie });
  assert.equal(full.status, 409);
  assert.match(full.data.error.message, /full/);
});

test("last admin cannot be demoted", async () => {
  const db = new FakeDB();
  const admin = await makeUser(db, "admin@example.com", "admin");
  const denied = await call(db, "POST", `/api/admin/users/${admin.id}/role`,
    { cookie: admin.cookie, body: { role: "member" } });
  assert.equal(denied.status, 409);
  await makeUser(db, "admin2@example.com", "admin");
  const ok = await call(db, "POST", `/api/admin/users/${admin.id}/role`,
    { cookie: admin.cookie, body: { role: "member" } });
  assert.equal(ok.status, 200);
});

test("email verification gate blocks approval when enabled", async () => {
  const db = new FakeDB();
  await call(db, "POST", "/api/auth/register",
    { body: { name: "Rafiul Islam", email: "rafi@example.com", password: "long-password" } });
  const app = await call(db, "POST", "/api/applications",
    { body: { name: "Rafiul Islam", email: "rafi@example.com" } });
  const mod = await makeUser(db, "mod@example.com", "moderator");
  const env = { EMAIL_VERIFICATION_REQUIRED: "1" };
  const blocked = await call(db, "POST", `/api/applications/${app.data.id}/approve`,
    { cookie: mod.cookie, env });
  assert.equal(blocked.status, 409);
  db.users.get("rafi@example.com").email_verified_at = new Date().toISOString();
  const ok = await call(db, "POST", `/api/applications/${app.data.id}/approve`,
    { cookie: mod.cookie, env });
  assert.equal(ok.status, 200);
});

test("bearer token auth and CORS for GitHub Pages origin", async () => {
  const db = new FakeDB();
  await makeUser(db, "member@example.com", "member");
  const login = await call(db, "POST", "/api/auth/login",
    { body: { email: "member@example.com", password: "correct-password" } });
  assert.ok(login.data.token);
  const res = await worker.fetch(new Request("http://localhost/api/me", {
    headers: { authorization: `Bearer ${login.data.token}` },
  }), { DB: db });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"),
    "https://asadullahalmunib.github.io");
  const preflight = await worker.fetch(new Request("http://localhost/api/me",
    { method: "OPTIONS" }), { DB: db });
  assert.equal(preflight.status, 204);
});

test("modules: courses, projects, blog approval, attendance, finance", async () => {
  const db = new FakeDB();
  const teacher = await makeUser(db, "teacher@example.com", "teacher");
  const member = await makeUser(db, "member@example.com", "member");
  const mod = await makeUser(db, "mod@example.com", "moderator");
  const admin = await makeUser(db, "admin@example.com", "admin");
  const guest = await makeUser(db, "guest@example.com", "guest", "pending");

  assert.equal((await call(db, "POST", "/api/courses",
    { cookie: member.cookie, body: { title: "Python" } })).status, 403);
  const course = await call(db, "POST", "/api/courses",
    { cookie: teacher.cookie, body: { title: "Python Basics" } });
  assert.equal(course.status, 201);
  assert.equal((await call(db, "GET", "/api/courses", { cookie: guest.cookie })).status, 403);
  assert.equal((await call(db, "POST", `/api/courses/${course.data.id}/enroll`,
    { cookie: member.cookie })).status, 201);
  assert.equal((await call(db, "POST", `/api/courses/${course.data.id}/enroll`,
    { cookie: member.cookie })).status, 409);

  const project = await call(db, "POST", "/api/projects",
    { cookie: member.cookie, body: { title: "QR Attendance" } });
  assert.equal(project.data.status, "pending");

  const post = await call(db, "POST", "/api/blog",
    { cookie: member.cookie, body: { title: "My first robot", body: "It worked." } });
  assert.equal(post.data.status, "pending");
  assert.equal((await call(db, "POST", `/api/blog/${post.data.id}/approve`,
    { cookie: member.cookie })).status, 403);
  assert.equal((await call(db, "POST", `/api/blog/${post.data.id}/approve`,
    { cookie: mod.cookie })).status, 200);
  assert.equal(db.rows.blog[0].status, "published");

  const att = await call(db, "POST", "/api/attendance",
    { cookie: teacher.cookie,
      body: { session_on: "2026-12-24", present_user_ids: [member.id] } });
  assert.equal(att.status, 201);
  assert.equal((await call(db, "POST", "/api/attendance",
    { cookie: member.cookie,
      body: { session_on: "2026-12-24", present_user_ids: [member.id] } })).status, 403);

  assert.equal((await call(db, "POST", "/api/finance/payments",
    { cookie: mod.cookie, body: { kind: "dues", amount_paisa: 5000 } })).status, 403);
  assert.equal((await call(db, "POST", "/api/finance/payments",
    { cookie: admin.cookie, body: { kind: "dues", amount_paisa: 5000 } })).status, 201);
  const summary = await call(db, "GET", "/api/finance/summary", { cookie: teacher.cookie });
  assert.equal(summary.data.total_paisa, 5000);
  assert.equal((await call(db, "GET", "/api/finance/summary", { cookie: member.cookie })).status, 403);
  assert.equal((await call(db, "GET", "/api/exams", { cookie: guest.cookie })).status, 403);
});
