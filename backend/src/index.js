// ICT Club API — Cloudflare Worker + D1.
// Auth: PBKDF2-HMAC-SHA256 passwords, opaque session tokens stored hashed,
// HttpOnly + Secure + SameSite=Lax cookie. Every private route checks
// authentication (401) then permission (403) on the server.
import { hasPermission } from "./permissions.js";

const SESSION_DAYS = 30;
const PBKDF2_ITERATIONS = 210000;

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

async function currentUser(request, db) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)ict_session=([^;]+)/);
  if (!match) return null;
  const tokenHash = await sha256Hex(decodeURIComponent(match[1]));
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

export default {
  async fetch(request, env) {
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
      const user = await db.prepare(
        "SELECT id, name, email, role, status, password_hash FROM users WHERE email = ?"
      ).bind(email).first();
      // Generic error: never reveal whether the account exists.
      if (!user || !(await verifyPassword(String(data.password || ""), user.password_hash))) {
        return err(401, "Email or password is incorrect.");
      }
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
        { user: { id: user.id, name: user.name, email: user.email, role: user.role, status: user.status } },
        200,
        { "set-cookie": `ict_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}` }
      );
    }

    const user = await currentUser(request, db);

    if (path === "/api/auth/logout" && method === "POST") {
      const cookie = request.headers.get("cookie") || "";
      const match = cookie.match(/(?:^|;\s*)ict_session=([^;]+)/);
      if (match) {
        await db.prepare("DELETE FROM sessions WHERE token_hash = ?")
          .bind(await sha256Hex(decodeURIComponent(match[1]))).run();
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
      const { results } = await db.prepare(
        `SELECT id, title, venue, starts_at, seats, audience, status FROM events
          WHERE status = 'published' ORDER BY starts_at LIMIT 100`).all();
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
        "SELECT id, seats FROM events WHERE id = ? AND status = 'published'").bind(eventId).first();
      if (!event) return err(404, "Event not found.");
      if (event.seats) {
        const count = await db.prepare(
          "SELECT COUNT(*) AS n FROM event_registrations WHERE event_id = ? AND status = 'registered'"
        ).bind(eventId).first();
        if (count.n >= event.seats) return err(409, "This event is full.");
      }
      try {
        await db.prepare(
          "INSERT INTO event_registrations (id, event_id, user_id, created_at) VALUES (?,?,?,?)"
        ).bind(uid(), eventId, user.id, now()).run();
      } catch {
        return err(409, "You are already registered for this event.");
      }
      return json({ ok: true, event_id: eventId }, 201);
    }

    if (path === "/api/notices" && method === "GET") {
      if (!user) return err(401, "Please sign in.");
      const { results } = await db.prepare(
        `SELECT id, title, body, audience, pinned, created_at FROM notices
          WHERE status = 'published' ORDER BY pinned DESC, created_at DESC LIMIT 100`).all();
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
      await db.prepare("UPDATE users SET role = ?, updated_at = ? WHERE id = ?")
        .bind(data.role, now(), roleMatch[1]).run();
      // Role change ends existing sessions so the new role applies cleanly.
      await db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(roleMatch[1]).run();
      await audit(db, user.id, "user:assign-role", roleMatch[1], data.role);
      return json({ ok: true, role: data.role });
    }

    return err(404, "Not found.");
  },
};
