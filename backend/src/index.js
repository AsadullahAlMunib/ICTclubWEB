// ICT Club API — Cloudflare Worker + D1.
// Auth: PBKDF2-HMAC-SHA256 passwords, opaque session tokens stored hashed,
// HttpOnly + Secure + SameSite=Lax cookie. Every private route checks
// authentication (401) then permission (403) on the server.
import { hasPermission } from "./permissions.js";

const SESSION_DAYS = 30;
// Cloudflare Workers caps PBKDF2 iterations at 100,000.
const PBKDF2_ITERATIONS = 100000;
const LOGIN_MAX_FAILURES = 5;
const LOGIN_WINDOW_MINUTES = 15;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
}
const err = (status, message) => json({ error: { status, message } }, status);
const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function b64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
function unb64(text) {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS }, key, 256);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${b64(salt)}$${b64(bits)}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, iter, saltB64, hashB64] = String(stored || "").split("$");
  if (scheme !== "pbkdf2") return false;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: unb64(saltB64), iterations: Number(iter) }, key, 256);
  return b64(bits) === hashB64;
}

async function audit(db, actorId, action, target, detail) {
  await db.prepare(
    "INSERT INTO audit_log (id, actor_id, action, target, detail, created_at) VALUES (?,?,?,?,?,?)"
  ).bind(uid(), actorId, action, target, detail || null, now()).run();
}

function sessionToken(request) {
  // Bearer token first: the site lives on GitHub Pages, the API on
  // workers.dev, so a SameSite=Lax cookie would never be sent.
  const auth = request.headers.get("authorization") || "";
  if (auth.startsWith("Bearer ")) return auth.slice(7).trim();
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)ict_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

async function currentUser(request, db) {
  const token = sessionToken(request);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await db.prepare(
    `SELECT u.id, u.name, u.email, u.role, u.status
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`
  ).bind(tokenHash, now()).first();
  if (!row || row.status === "suspended" || row.status === "archived") return null;
  return row;
}

function requirePermission(user, permission) {
  if (!user) return err(401, "Please sign in.");
  if (!hasPermission(user.role, permission)) return err(403, "You do not have permission for this.");
  return null;
}

async function body(request) {
  try { return await request.json(); } catch { return {}; }
}
const clean = (v, max = 200) => String(v ?? "").trim().slice(0, max);

// Which content audiences each role may see. Guest (pending applicant)
// sees public only; alumni never see members-only content.
const AUDIENCES = {
  guest: ["public"],
  alumni: ["public", "alumni"],
  member: ["public", "members"],
  teacher: ["public", "members"],
  moderator: ["public", "members", "alumni"],
  admin: ["public", "members", "alumni"],
};
const audiencesFor = (role) => AUDIENCES[role] || ["public"];
const placeholders = (list) => list.map(() => "?").join(",");

async function loginLocked(db, email, ip) {
  const since = new Date(Date.now() - LOGIN_WINDOW_MINUTES * 60e3).toISOString();
  const row = await db.prepare(
    `SELECT COUNT(*) AS n FROM login_attempts
      WHERE success = 0 AND created_at > ? AND (email = ? OR ip = ?)`
  ).bind(since, email, ip).first();
  return row && row.n >= LOGIN_MAX_FAILURES;
}
async function recordLoginAttempt(db, email, ip, success) {
  await db.prepare(
    "INSERT INTO login_attempts (id, email, ip, success, created_at) VALUES (?,?,?,?,?)"
  ).bind(uid(), email, ip, success ? 1 : 0, now()).run();
}

async function handle(request, env) {
    const db = env.DB;
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    const method = request.method;

    // ---------- public ----------
    if (path === "/api/health") return json({ ok: true, service: "ict-club-api" });

    if (path === "/api/public/events" && method === "GET") {
      const { results } = await db.prepare(
        `SELECT id, title, venue, starts_at, seats, audience FROM events
          WHERE status = 'published' AND audience = 'public'
          ORDER BY starts_at LIMIT 50`).all();
      return json({ events: results });
    }
    if (path === "/api/public/notices" && method === "GET") {
      const { results } = await db.prepare(
        `SELECT id, title, body, pinned, created_at FROM notices
          WHERE status = 'published' AND audience = 'public'
          ORDER BY pinned DESC, created_at DESC LIMIT 50`).all();
      return json({ notices: results });
    }
    if (path === "/api/public/blog" && method === "GET") {
      const { results } = await db.prepare(
        `SELECT b.id, b.title, b.slug, b.category, b.created_at, u.name AS author
           FROM blog_posts b JOIN users u ON u.id = b.author_id
          WHERE b.status = 'published' ORDER BY b.created_at DESC LIMIT 50`).all();
      return json({ posts: results });
    }

    // ---------- join application ----------
    if (path === "/api/applications" && method === "POST") {
      const data = await body(request);
      const name = clean(data.name, 120), email = clean(data.email, 160).toLowerCase();
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        return err(400, "Name and a valid email are required.");
      }
      const id = uid();
      await db.prepare(
        `INSERT INTO applications
           (id, name, email, phone, class_name, section, roll, interests, reason, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?)`
      ).bind(id, name, email, clean(data.phone, 40), clean(data.class_name, 40),
             clean(data.section, 20), clean(data.roll, 20), clean(data.interests, 300),
             clean(data.reason, 1000), now()).run();
      return json({ id, status: "pending" }, 201);
    }

    // ---------- auth ----------
    if (path === "/api/auth/register" && method === "POST") {
      const data = await body(request);
      const name = clean(data.name, 120), email = clean(data.email, 160).toLowerCase();
      const password = String(data.password || "");
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 8) {
        return err(400, "Name, valid email and a password of 8+ characters are required.");
      }
      const existing = await db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
      if (existing) return err(409, "An account with this email already exists.");
      const id = uid();
      await db.prepare(
        `INSERT INTO users (id, name, email, password_hash, role, status, created_at, updated_at)
         VALUES (?,?,?,?, 'guest', 'pending', ?, ?)`
      ).bind(id, name, email, await hashPassword(password), now(), now()).run();
      return json({ id, role: "guest", status: "pending" }, 201);
    }

    if (path === "/api/auth/login" && method === "POST") {
      const data = await body(request);
      const email = clean(data.email, 160).toLowerCase();
      const ip = request.headers.get("cf-connecting-ip") || "unknown";
      if (await loginLocked(db, email, ip)) {
        return err(429, "Too many failed attempts. Please try again in 15 minutes.");
      }
      const user = await db.prepare(
        "SELECT id, name, email, role, status, password_hash FROM users WHERE email = ?"
      ).bind(email).first();
      // Generic error: never reveal whether the account exists.
      if (!user || !(await verifyPassword(String(data.password || ""), user.password_hash))) {
        await recordLoginAttempt(db, email, ip, false);
        return err(401, "Email or password is incorrect.");
      }
      await recordLoginAttempt(db, email, ip, true);
      if (user.status === "suspended" || user.status === "archived") {
        return err(403, "This account is not active. Please contact an admin.");
      }
      const token = b64(crypto.getRandomValues(new Uint8Array(32)))
        .replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
      const expires = new Date(Date.now() + SESSION_DAYS * 86400e3).toISOString();
      await db.prepare(
        "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?,?,?,?,?)"
      ).bind(uid(), user.id, await sha256Hex(token), expires, now()).run();
      await audit(db, user.id, "login", user.id);
      return json(
        { token, user: { id: user.id, name: user.name, email: user.email, role: user.role, status: user.status } },
        200,
        { "set-cookie": `ict_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}` }
      );
    }

    const user = await currentUser(request, db);

    if (path === "/api/auth/logout" && method === "POST") {
      const token = sessionToken(request);
      if (token) {
        await db.prepare("DELETE FROM sessions WHERE token_hash = ?")
          .bind(await sha256Hex(token)).run();
      }
      return json({ ok: true }, 200,
        { "set-cookie": "ict_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0" });
    }

    if (path === "/api/me" && method === "GET") {
      if (!user) return err(401, "Please sign in.");
      return json({ user });
    }

    // ---------- members ----------
    if (path === "/api/members" && method === "GET") {
      const denied = requirePermission(user, "member:read");
      if (denied) return denied;
      const { results } = await db.prepare(
        `SELECT id, name, email, phone, role, status, class_name, section, roll, position
           FROM users WHERE status != 'archived' ORDER BY name LIMIT 200`).all();
      return json({ members: results });
    }

    if (path === "/api/applications" && method === "GET") {
      const denied = requirePermission(user, "application:approve");
      if (denied) return denied;
      const { results } = await db.prepare(
        "SELECT * FROM applications WHERE status = 'pending' ORDER BY created_at LIMIT 100").all();
      return json({ applications: results });
    }

    const approveMatch = path.match(/^\/api\/applications\/([\w-]+)\/(approve|reject)$/);
    if (approveMatch && method === "POST") {
      const denied = requirePermission(user, "application:approve");
      if (denied) return denied;
      const [, id, decision] = approveMatch;
      const app = await db.prepare("SELECT * FROM applications WHERE id = ?").bind(id).first();
      if (!app) return err(404, "Application not found.");
      const status = decision === "approve" ? "approved" : "rejected";
      await db.prepare(
        "UPDATE applications SET status = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?"
      ).bind(status, user.id, now(), id).run();
      if (decision === "approve" && env.EMAIL_VERIFICATION_REQUIRED === "1") {
        // Enabled only once an email provider is connected; see
        // docs/EMAIL-VERIFICATION.md. Prevents claiming membership
        // with an account created on someone else's email.
        const account = await db.prepare(
          "SELECT email_verified_at FROM users WHERE email = ?").bind(app.email).first();
        if (account && !account.email_verified_at) {
          return err(409, "The applicant account email is not verified yet.");
        }
      }
      if (decision === "approve") {
        // Promote the matching guest account to member, if one exists.
        await db.prepare(
          `UPDATE users SET role = 'member', status = 'active', updated_at = ?
            WHERE email = ? AND role = 'guest'`
        ).bind(now(), app.email).run();
      }
      await audit(db, user.id, `application:${status}`, id);
      return json({ id, status });
    }

    // ---------- events & notices ----------
    if (path === "/api/events" && method === "GET") {
      if (!user) return err(401, "Please sign in.");
      const audiences = audiencesFor(user.role);
      const { results } = await db.prepare(
        `SELECT id, title, venue, starts_at, seats, audience, status FROM events
          WHERE status = 'published' AND audience IN (${placeholders(audiences)})
          ORDER BY starts_at LIMIT 100`).bind(...audiences).all();
      return json({ events: results });
    }
    if (path === "/api/events" && method === "POST") {
      const denied = requirePermission(user, "event:create");
      if (denied) return denied;
      const data = await body(request);
      const title = clean(data.title, 200);
      if (!title || !data.starts_at) return err(400, "Title and start time are required.");
      const id = uid();
      const status = user.role === "teacher" ? "pending" : "published";
      await db.prepare(
        `INSERT INTO events (id, title, description, venue, starts_at, seats, audience, status, created_by, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`
      ).bind(id, title, clean(data.description, 2000), clean(data.venue, 120),
             clean(data.starts_at, 40), Number(data.seats) || null,
             ["public", "members", "alumni"].includes(data.audience) ? data.audience : "members",
             status, user.id, now(), now()).run();
      await audit(db, user.id, "event:create", id, status);
      return json({ id, status }, 201);
    }

    const registerMatch = path.match(/^\/api\/events\/([\w-]+)\/register$/);
    if (registerMatch && method === "POST") {
      const denied = requirePermission(user, "event:register");
      if (denied) return denied;
      const eventId = registerMatch[1];
      const event = await db.prepare(
        "SELECT id, seats, audience FROM events WHERE id = ? AND status = 'published'"
      ).bind(eventId).first();
      if (!event) return err(404, "Event not found.");
      if (!audiencesFor(user.role).includes(event.audience)) {
        return err(403, "This event is not open to your role.");
      }
      // One statement: seat limit and duplicate check are evaluated
      // atomically with the insert, so parallel requests cannot
      // oversell the last seat.
      const result = await db.prepare(
        `INSERT INTO event_registrations (id, event_id, user_id, created_at)
         SELECT ?, e.id, ?, ?
           FROM events e
          WHERE e.id = ? AND e.status = 'published'
            AND (e.seats IS NULL OR (
              SELECT COUNT(*) FROM event_registrations r
               WHERE r.event_id = e.id AND r.status = 'registered') < e.seats)
            AND NOT EXISTS (
              SELECT 1 FROM event_registrations r
               WHERE r.event_id = e.id AND r.user_id = ?)`
      ).bind(uid(), user.id, now(), eventId, user.id).run();
      if (!result.meta || result.meta.changes === 0) {
        const existing = await db.prepare(
          "SELECT id FROM event_registrations WHERE event_id = ? AND user_id = ?"
        ).bind(eventId, user.id).first();
        return existing
          ? err(409, "You are already registered for this event.")
          : err(409, "This event is full.");
      }
      return json({ ok: true, event_id: eventId }, 201);
    }

    if (path === "/api/notices" && method === "GET") {
      if (!user) return err(401, "Please sign in.");
      const audiences = audiencesFor(user.role);
      const { results } = await db.prepare(
        `SELECT id, title, body, audience, pinned, created_at FROM notices
          WHERE status = 'published' AND audience IN (${placeholders(audiences)})
          ORDER BY pinned DESC, created_at DESC LIMIT 100`).bind(...audiences).all();
      return json({ notices: results });
    }
    if (path === "/api/notices" && method === "POST") {
      const denied = requirePermission(user, "notice:publish");
      if (denied) return denied;
      const data = await body(request);
      const title = clean(data.title, 200), text = clean(data.body, 5000);
      if (!title || !text) return err(400, "Title and body are required.");
      const id = uid();
      await db.prepare(
        `INSERT INTO notices (id, title, body, audience, pinned, status, created_by, created_at, updated_at)
         VALUES (?,?,?,?,?, 'published', ?, ?, ?)`
      ).bind(id, title, text,
             ["public", "members", "alumni"].includes(data.audience) ? data.audience : "members",
             data.pinned ? 1 : 0, user.id, now(), now()).run();
      await audit(db, user.id, "notice:publish", id);
      return json({ id }, 201);
    }


    // ---------- club modules (Phase 4) ----------
    if (path === "/api/courses" && method === "GET") {
      if (!user) return err(401, "Please sign in.");
      if (user.role === "guest") return err(403, "Courses are for members.");
      const { results } = await db.prepare(
        `SELECT id, title, description, status FROM courses
          WHERE status = 'running' ORDER BY title LIMIT 100`).all();
      return json({ courses: results });
    }
    if (path === "/api/courses" && method === "POST") {
      const denied = requirePermission(user, "course:create");
      if (denied) return denied;
      const data = await body(request);
      const title = clean(data.title, 200);
      if (!title) return err(400, "Title is required.");
      const id = uid();
      await db.prepare(
        `INSERT INTO courses (id, title, description, teacher_id, status, created_at, updated_at)
         VALUES (?,?,?,?, 'running', ?, ?)`
      ).bind(id, title, clean(data.description, 2000), user.id, now(), now()).run();
      await audit(db, user.id, "course:create", id);
      return json({ id }, 201);
    }
    const enrollMatch = path.match(/^\/api\/courses\/([\w-]+)\/enroll$/);
    if (enrollMatch && method === "POST") {
      const denied = requirePermission(user, "course:enroll");
      if (denied) return denied;
      try {
        await db.prepare(
          "INSERT INTO course_enrollments (course_id, user_id, created_at) VALUES (?,?,?)"
        ).bind(enrollMatch[1], user.id, now()).run();
      } catch { return err(409, "Already enrolled in this course."); }
      return json({ ok: true }, 201);
    }

    if (path === "/api/projects" && method === "GET") {
      if (!user) return err(401, "Please sign in.");
      const { results } = await db.prepare(
        `SELECT id, title, description, progress, status FROM projects
          WHERE status != 'archived' ORDER BY created_at DESC LIMIT 100`).all();
      return json({ projects: results });
    }
    if (path === "/api/projects" && method === "POST") {
      const denied = requirePermission(user, "project:create");
      if (denied) return denied;
      const data = await body(request);
      const title = clean(data.title, 200);
      if (!title) return err(400, "Title is required.");
      const id = uid();
      await db.prepare(
        `INSERT INTO projects (id, title, description, progress, status, created_by, created_at, updated_at)
         VALUES (?,?,?, 0, 'pending', ?, ?, ?)`
      ).bind(id, title, clean(data.description, 2000), user.id, now(), now()).run();
      await audit(db, user.id, "project:create", id);
      return json({ id, status: "pending" }, 201);
    }

    if (path === "/api/blog" && method === "POST") {
      const denied = requirePermission(user, "blog:create");
      if (denied) return denied;
      const data = await body(request);
      const title = clean(data.title, 200), text = clean(data.body, 20000);
      if (!title || !text) return err(400, "Title and body are required.");
      const id = uid();
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
        + "-" + id.slice(0, 6);
      // Teacher/admin publish directly; others wait for approval.
      const status = ["teacher", "admin"].includes(user.role) ? "published" : "pending";
      await db.prepare(
        `INSERT INTO blog_posts (id, title, slug, body, category, status, author_id, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?)`
      ).bind(id, title, slug, text, clean(data.category, 60), status, user.id, now(), now()).run();
      await audit(db, user.id, "blog:create", id, status);
      return json({ id, slug, status }, 201);
    }
    const blogApprove = path.match(/^\/api\/blog\/([\w-]+)\/approve$/);
    if (blogApprove && method === "POST") {
      const denied = requirePermission(user, "blog:approve");
      if (denied) return denied;
      await db.prepare(
        "UPDATE blog_posts SET status = 'published', updated_at = ? WHERE id = ?"
      ).bind(now(), blogApprove[1]).run();
      await audit(db, user.id, "blog:approve", blogApprove[1]);
      return json({ ok: true });
    }

    if (path === "/api/resources" && method === "GET") {
      if (!user) return err(401, "Please sign in.");
      const audiences = audiencesFor(user.role);
      const { results } = await db.prepare(
        `SELECT id, title, kind, audience, downloads, created_at FROM resources
          WHERE audience IN (${placeholders(audiences)})
          ORDER BY created_at DESC LIMIT 100`).bind(...audiences).all();
      return json({ resources: results });
    }

    if (path === "/api/attendance" && method === "POST") {
      const denied = requirePermission(user, "attendance:take");
      if (denied) return denied;
      const data = await body(request);
      const sessionOn = clean(data.session_on, 10);
      const ids = Array.isArray(data.present_user_ids) ? data.present_user_ids.slice(0, 300) : [];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionOn) || !ids.length) {
        return err(400, "session_on (YYYY-MM-DD) and present_user_ids are required.");
      }
      for (const userId of ids) {
        await db.prepare(
          `INSERT OR IGNORE INTO attendance (id, user_id, event_id, session_on, present, marked_by)
           VALUES (?,?,?,?,1,?)`
        ).bind(uid(), clean(userId, 60), data.event_id ? clean(data.event_id, 60) : null,
               sessionOn, user.id).run();
      }
      await audit(db, user.id, "attendance:take", sessionOn, String(ids.length));
      return json({ ok: true, marked: ids.length }, 201);
    }

    if (path === "/api/exams" && method === "GET") {
      if (!user) return err(401, "Please sign in.");
      if (["guest", "alumni"].includes(user.role)) return err(403, "Exams are for current members.");
      const { results } = await db.prepare(
        `SELECT id, title, starts_at, duration_min, status FROM exams
          WHERE status = 'published' ORDER BY starts_at LIMIT 100`).all();
      return json({ exams: results });
    }

    if (path === "/api/finance/summary" && method === "GET") {
      const denied = requirePermission(user, "finance:read");
      if (denied) return denied;
      const row = await db.prepare(
        `SELECT COALESCE(SUM(amount_paisa),0) AS total_paisa, COUNT(*) AS entries
           FROM payments WHERE status IN ('recorded','verified')`).first();
      return json({ total_paisa: row ? row.total_paisa : 0, entries: row ? row.entries : 0 });
    }
    if (path === "/api/finance/payments" && method === "POST") {
      // Recording money is admin-only until the owner decides otherwise.
      const denied = requirePermission(user, "finance:record");
      if (denied) return denied;
      const data = await body(request);
      const amount = Math.round(Number(data.amount_paisa));
      if (!Number.isFinite(amount) || amount <= 0) {
        return err(400, "amount_paisa must be a positive integer.");
      }
      const kind = ["dues", "donation", "event", "other"].includes(data.kind) ? data.kind : "other";
      const id = uid();
      await db.prepare(
        `INSERT INTO payments (id, user_id, kind, amount_paisa, status, recorded_by, created_at)
         VALUES (?,?,?,?,'recorded',?,?)`
      ).bind(id, data.user_id ? clean(data.user_id, 60) : null, kind, amount, user.id, now()).run();
      await audit(db, user.id, "finance:record", id, String(amount));
      return json({ id }, 201);
    }

    // ---------- admin ----------
    if (path === "/api/admin/audit-log" && method === "GET") {
      const denied = requirePermission(user, "audit:read");
      if (denied) return denied;
      const { results } = await db.prepare(
        "SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 100").all();
      return json({ entries: results });
    }

    const roleMatch = path.match(/^\/api\/admin\/users\/([\w-]+)\/role$/);
    if (roleMatch && method === "POST") {
      const denied = requirePermission(user, "user:assign-role");
      if (denied) return denied;
      const data = await body(request);
      const roles = ["admin", "moderator", "teacher", "member", "alumni", "guest"];
      if (!roles.includes(data.role)) return err(400, "Unknown role.");
      const target = await db.prepare("SELECT role FROM users WHERE id = ?")
        .bind(roleMatch[1]).first();
      if (!target) return err(404, "User not found.");
      if (target.role === "admin" && data.role !== "admin") {
        const admins = await db.prepare(
          "SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status != 'archived'"
        ).first();
        if (admins && admins.n <= 1) {
          return err(409, "The last admin cannot be demoted.");
        }
      }
      await db.prepare("UPDATE users SET role = ?, updated_at = ? WHERE id = ?")
        .bind(data.role, now(), roleMatch[1]).run();
      // Role change ends existing sessions so the new role applies cleanly.
      await db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(roleMatch[1]).run();
      await audit(db, user.id, "user:assign-role", roleMatch[1], data.role);
      return json({ ok: true, role: data.role });
    }

    return err(404, "Not found.");
}

export default {
  async fetch(request, env) {
    // The site is hosted on GitHub Pages; the API answers cross-origin
    // for that origin only (override with ALLOWED_ORIGIN).
    const origin = env.ALLOWED_ORIGIN || "https://asadullahalmunib.github.io";
    const cors = {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type, authorization",
      "vary": "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const response = await handle(request, env);
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(cors)) headers.set(k, v);
    return new Response(response.body, { status: response.status, headers });
  },
};
