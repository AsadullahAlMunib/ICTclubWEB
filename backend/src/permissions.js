// Permission matrix for the ICT Club system.
// Permissions are "resource:action" strings. Default is deny.
// Teacher and Moderator are parallel branches: Teacher owns academics,
// Moderator owns club operations. Neither inherits the other.

export const ROLES = ["admin", "moderator", "teacher", "member", "alumni", "guest"];

export const PERMISSIONS = {
  guest: [
    "public:read", "application:create", "application:read-own",
    "profile:read-own", "profile:update-own", "notification:read-own",
  ],
  alumni: [
    "public:read", "profile:read-own", "profile:update-own",
    "notification:read-own", "certificate:read-own",
    "alumni-directory:read", "event:register", "blog:create",
    "project:mentor", "session:propose", "job:create",
    "resource:download-alumni", "donation:create", "donation:read-own",
  ],
  member: [
    "public:read", "profile:read-own", "profile:update-own",
    "notification:read-own", "event:register", "project:create",
    "project:update-own", "blog:create", "resource:download",
    "course:enroll", "exam:take", "result:read-own", "badge:read-own",
    "notice:read", "member-directory:read-basic",
  ],
  teacher: [
    "public:read", "profile:read-own", "profile:update-own",
    "notification:read-own", "course:create", "course:update-own",
    "assignment:create", "assignment:grade", "exam:create",
    "question:approve", "student:read", "project:mentor",
    "resource:upload", "event:create", "event:register", "attendance:take",
    "blog:create", "analytics:read-academic", "notice:read", "finance:read",
    "member-directory:read-basic",
  ],
  moderator: [
    "public:read", "profile:read-own", "profile:update-own",
    "notification:read-own", "notification:send",
    "application:approve", "user:verify", "user:suspend",
    "blog:approve", "comment:moderate", "project:approve",
    "team:assign", "event:create", "event:update", "event:register",
    "attendance:take", "registration:read", "notice:publish",
    "resource:manage", "member:read", "analytics:read-club",
    "member-directory:read-basic",
  ],
  admin: ["*"],
};

export function hasPermission(role, permission) {
  const list = PERMISSIONS[role] || [];
  return list.includes("*") || list.includes(permission);
}

export function canAccessOwn(user, ownerId) {
  return Boolean(user) && (user.role === "admin" || user.id === ownerId);
}
