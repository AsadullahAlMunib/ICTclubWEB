/* Shared app shell: sidebar + topbar rendered from one menu config per role.
   Each page sets <body data-role="admin" data-page="index.html" data-title="...">
   and provides <div id="sidebar"></div> ... <div id="topbar"></div>. */
(function () {
  const MENUS = {
    admin: [
      ["Overview", [["index.html","layout-dashboard","Dashboard"],["analytics.html","bar-chart-3","Analytics"],["statistics.html","chart-pie","Statistics"]]],
      ["User Management", [["users.html","users","Users"],["registration-requests.html","user-plus","Registration Requests","9"],["activity-logs.html","history","Activity Logs"]]],
      ["Content", [["blogs.html","newspaper","Blogs"],["categories.html","tags","Categories"],["comments.html","message-square","Comments"],["media-library.html","image","Media Library"]]],
      ["Projects", [["projects.html","folder-kanban","Projects"],["project-categories.html","layers","Project Categories"],["team-assignments.html","users-round","Team Assignments"]]],
      ["Events", [["events.html","calendar-days","Events"],["event-registrations.html","clipboard-list","Registrations"],["attendance-reports.html","calendar-check","Attendance Reports"],["venue-management.html","map-pin","Venues"]]],
      ["Academic", [["courses.html","book-open","Courses"],["assignments.html","file-text","Assignments"],["grades.html","graduation-cap","Grades"],["learning-materials.html","library","Learning Materials"],["exams.html","file-question","Exams"]]],
      ["Resources", [["resources.html","archive","Resources"],["resource-categories.html","folder","Categories"]]],
      ["Communication", [["notifications.html","bell","Notifications"],["announcements.html","megaphone","Announcements"],["email-templates.html","mail","Email Templates"]]],
      ["System", [["settings.html","settings","Settings"],["backup.html","database-backup","Backup"],["system-logs.html","scroll-text","System Logs"],["system-health.html","activity","System Health"]]],
      ["Tools", [["import-export.html","arrow-up-down","Import / Export"],["report-generator.html","file-bar-chart","Report Generator"]]],
      ["Security", [["security-logs.html","shield-alert","Security Logs"],["permissions.html","key-round","Permissions"],["audit-trail.html","list-checks","Audit Trail"],["access-control.html","lock","Access Control"]]],
      ["Appearance", [["theme.html","palette","Theme"]]],
      
      ["Finance", [["finance.html","wallet","Finance Overview"],["dues.html","receipt","Member Dues"],["donations.html","heart-handshake","Donations"],["expenses.html","shopping-cart","Expenses"],["budget.html","scale","Budget"]]],
      ["Club Life", [["certificates.html","award","Certificates"],["id-cards.html","id-card","Member ID Cards"],["polls.html","vote","Polls"],["leaderboard.html","trophy","Leaderboard"],["competitions.html","medal","Competitions"],["mentorship.html","handshake","Mentorship"],["inventory.html","package","Inventory"],["qr-attendance.html","qr-code","QR Attendance"]]],
      ["Website", [["pages.html","file","Pages / CMS"],["gallery.html","images","Gallery"],["committee.html","users-round","Committee"],["faq-management.html","circle-help","FAQ Management"],["sponsors.html","hand-coins","Sponsors"],["seo.html","search-check","SEO"]]],
      ["Support", [["feedback.html","message-square-heart","Feedback"],["support-tickets.html","life-buoy","Support Tickets"],["calendar.html","calendar","Club Calendar"]]],
      ["Account", [["profile.html","circle-user-round","My Profile"],["profile-settings.html","user-cog","Profile Settings"]]]
    ],
    moderator: [
      ["Overview", [["index.html","layout-dashboard","Dashboard"],["analytics.html","bar-chart-3","Analytics"]]],
      ["Approvals", [["approvals.html","check-circle-2","Approval Centre","14"],["registration-requests.html","user-plus","Join Requests","9"]]],
      ["Content", [["blogs.html","newspaper","Blogs"],["comments.html","message-square","Comments"],["media-library.html","image","Media"]]],
      ["Club Work", [["events.html","calendar-days","Events"],["attendance.html","calendar-check","Attendance"],["projects.html","folder-kanban","Projects"],["resources.html","archive","Resources"]]],
      ["Members", [["users.html","users","Members"]]],
      ["Communication", [["notifications.html","bell","Send Notification"],["announcements.html","megaphone","Announcements"]]],
      ["Club Life", [["notices.html","megaphone","Notices"],["certificates.html","award","Certificates"],["polls.html","vote","Polls"],["gallery.html","images","Gallery"],["calendar.html","calendar","Club Calendar"],["qr-attendance.html","qr-code","QR Attendance"]]],
      ["Support", [["feedback.html","message-square-heart","Feedback"],["support-tickets.html","life-buoy","Support Tickets"],["reports.html","file-bar-chart","Reports"]]],
      ["Account", [["profile.html","circle-user-round","My Profile"],["settings.html","settings","Settings"]]]
    ],
    teacher: [
      ["Teaching", [["index.html","layout-dashboard","Dashboard"],["courses.html","book-open","Courses"],["assignments.html","file-text","Assignments & Grades"],["exams.html","file-question","Exams"],["students.html","users","All Students"]]],
      ["Club", [["projects.html","folder-kanban","Projects"],["events.html","calendar-days","Events"],["resources.html","archive","Resources"],["blogs.html","newspaper","Blog Posts"]]],
      ["Insights", [["analytics.html","bar-chart-3","Analytics"]]],
      ["Assessment", [["question-bank.html","database","Question Bank"],["results.html","clipboard-check","Results"],["attendance.html","calendar-check","Attendance"]]],
      ["Club Life", [["notices.html","megaphone","Notices"],["mentorship.html","handshake","Mentorship"],["calendar.html","calendar","Club Calendar"],["feedback.html","message-square-heart","Feedback"]]],
      ["Account", [["notifications.html","bell","Notifications"],["profile.html","circle-user-round","My Profile"],["settings.html","settings","Settings"]]]
    ],
    member: [
      ["Menu", [["index.html","layout-dashboard","Dashboard"],["events.html","calendar-days","Events"],["projects.html","folder-kanban","Projects"],["courses.html","book-open","My Courses"],["exams.html","file-question","Exams"],["badges.html","award","Badges"]]],
      ["Club", [["blog.html","newspaper","Blog"],["resources.html","archive","Resources"],["notices.html","megaphone","Notices"],["members.html","users","Members"]]],
      ["My Progress", [["attendance.html","calendar-check","My Attendance"],["assignments.html","file-text","Assignments"],["results.html","clipboard-check","Results"],["certificates.html","award","Certificates"],["leaderboard.html","trophy","Leaderboard"],["analytics.html","bar-chart-3","My Analytics"]]],
      ["Club Life", [["polls.html","vote","Polls"],["calendar.html","calendar","Club Calendar"],["gallery.html","images","Gallery"],["dues.html","receipt","My Dues"],["feedback.html","message-square-heart","Feedback"],["support.html","life-buoy","Support"]]],
      ["Account", [["notifications.html","bell","Notifications"],["profile.html","circle-user-round","My Profile"],["settings.html","settings","Settings"]]]
    ],
    alumni: [
      ["Menu", [["index.html","layout-dashboard","Dashboard"],["events.html","calendar-days","Events"],["directory.html","contact-round","Alumni Directory"],["projects.html","folder-kanban","Mentoring"],["blog.html","newspaper","Blog"]]],
      ["Opportunities", [["jobs.html","briefcase","Jobs & Internships"],["sessions.html","presentation","Guest Sessions"],["resources.html","archive","Resources"]]],
      ["Club Life", [["donations.html","heart-handshake","My Donations"],["mentorship.html","handshake","Mentorship"],["polls.html","vote","Polls"],["gallery.html","images","Gallery"],["calendar.html","calendar","Club Calendar"],["notices.html","megaphone","Notices"]]],
      ["Account", [["certificates.html","award","My Certificates"],["notifications.html","bell","Notifications"],["profile.html","circle-user-round","My Profile"],["settings.html","settings","Settings"]]]
    ],
    guest: [
      ["Menu", [["index.html","layout-dashboard","Dashboard"],["application.html","file-clock","My Application"],["events.html","calendar-days","Public Events"],["notices.html","megaphone","Notices"]]],
      ["Explore", [["courses.html","book-open","Courses"],["projects.html","folder-kanban","Projects"],["blog.html","newspaper","Blog"],["gallery.html","images","Gallery"],["committee.html","users-round","Committee"],["faq.html","circle-help","FAQ"]]],
      ["Account", [["notifications.html","bell","Notifications"],["profile.html","circle-user-round","My Profile"]]]
    ]
  };

  const body = document.body;
  const role = body.dataset.role || "member";
  const page = body.dataset.page || "index.html";
  const title = body.dataset.title || "Dashboard";
  const user = (window.DEMO && DEMO.users[role]) || { name: "ICT Club", role: role, initials: "IC" };
  const prefix = body.dataset.prefix || ""; // "" at root, "../" in role folders

  function sidebarHTML() {
    const dyn = { "registration-requests.html": (window.DEMO&&DEMO.stats.pendingJoins)||"", "approvals.html": ((window.DEMO&&DEMO.stats.pendingJoins)||0) + ((window.DEMO&&DEMO.events.filter(e=>e.status==="pending").length)||0) || "" };
    const groups = (MENUS[role] || []).map(([group, items]) =>
      `<p class="nav-group">${group}</p>` + items.map(([href, icon, label, count]) => { count = dyn[href] !== undefined ? dyn[href] : count; return `<a href="${href}" class="${href === page ? "active" : ""}">
           <i data-lucide="${icon}"></i><span>${label}</span>
           ${count ? `<span class="count num">${count}</span>` : ""}</a>`; }).join("")
    ).join("");
    return `
    <aside class="sidebar" aria-label="Sidebar">
      <div class="sidebar-head">
        <span class="logo-mark" aria-hidden="true"><svg viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#4f46e5"/><path d="M24 20 L12 32 L24 44" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 20 L52 32 L40 44" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="32" r="5" fill="#e11d63"/></svg></span>
        <div style="line-height:1.2">
          <div style="font-weight:750">ICT Club</div>
          <div class="faint" style="font-size:11.5px">${user.role} panel</div>
        </div>
      </div>
      <nav class="nav">${groups}</nav>
      <div class="sidebar-foot">
        <div style="display:flex;align-items:center;gap:10px">
          <span class="avatar" style="width:34px;height:34px;font-size:12.5px">${user.initials}</span>
          <div style="line-height:1.25;min-width:0">
            <div style="font-weight:650;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${user.name}</div>
            <div class="faint" style="font-size:11.5px">${user.role}</div>
          </div>
          <a class="icon-btn" style="margin-left:auto" href="${prefix}login.html" title="Log out" aria-label="Log out">
            <i data-lucide="log-out"></i></a>
        </div>
      </div>
    </aside><div class="scrim" onclick="document.body.classList.remove('nav-open')"></div>`;
  }

  function topbarHTML() {
    return `
    <header class="topbar">
      <button class="icon-btn menu-btn" onclick="document.body.classList.toggle('nav-open')"
              aria-label="Open menu"><i data-lucide="menu"></i></button>
      <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Dashboard</a> <span aria-hidden="true">/</span> <b aria-current="page">${title}</b></nav>
      <div class="search"><i data-lucide="search"></i>
        <input type="search" placeholder="Search…" aria-label="Search"></div>
      
      <button class="icon-btn collapse-btn" onclick="toggleSidebar()" aria-label="Collapse sidebar"><i data-lucide="sidebar"></i></button>
      <button class="icon-btn" onclick="toggleTheme()" aria-label="Toggle theme">
        <i data-lucide="moon"></i></button>
      <button class="icon-btn" data-panel="theme" aria-label="Theme settings" aria-haspopup="true"><i data-lucide="palette"></i></button>
      <button class="icon-btn" data-panel="notifications" aria-label="Notifications" aria-haspopup="true">
        <i data-lucide="bell"></i><span class="dot-badge" aria-hidden="true"></span></button>
      <button class="icon-btn" data-panel="profile" aria-label="Profile menu" aria-haspopup="true">
        <span class="avatar" style="width:30px;height:30px;font-size:11px">${user.initials}</span></button>
      <div id="topbar-panel"></div>
    </header>`;
  }

  window.toggleTheme = function () {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("ict-theme", next); } catch (e) {}
  };
  window.toggleSidebar = function () {
    const on = document.body.classList.toggle("sidebar-collapsed");
    try { localStorage.setItem("ict-sidebar", on ? "collapsed" : "open"); } catch (e) {}
  };
  try {
    if (localStorage.getItem("ict-sidebar") === "collapsed") document.body.classList.add("sidebar-collapsed");
    const density = localStorage.getItem("ict-density");
    if (density) document.documentElement.dataset.density = density;
    ["--primary","--accent"].forEach(function(v){ const c = localStorage.getItem("ict-colour:" + v); if (c) document.documentElement.style.setProperty(v, c); });
    const saved = localStorage.getItem("ict-theme");
    if (saved) document.documentElement.dataset.theme = saved;
  } catch (e) {}

  document.addEventListener("DOMContentLoaded", function () {
    const sb = document.getElementById("sidebar");
    const tb = document.getElementById("topbar");
    if (sb) sb.innerHTML = sidebarHTML();
    if (tb) tb.innerHTML = topbarHTML();
    if (window.lucide) lucide.createIcons();
  });
})();
