/* Role dashboards (P1): every number computed from window.DEMO (data/*.json). */
(function () {
  const root = document.querySelector("[data-dashboard]");
  if (!root || !window.DEMO) return;
  const D = DEMO, role = root.dataset.dashboard;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const members = D.members.length, alumni = D.alumni.length;
  const published = D.events.filter(e => e.status === "published");
  const pendingEvents = D.events.filter(e => e.status === "pending");
  const attAvg = Math.round(D.attendance.reduce((a, x) => a + x.percent, 0) / D.attendance.length);
  const balance = D.finance.reduce((a, x) => a + x.income - x.expense, 0);
  const taka = (n) => "৳" + n.toLocaleString("en-IN");
  const trend = (series) => {
    if (!series || series.length < 2) return "";
    const prev = series.slice(-4, -1);
    const base = prev.reduce((a, v) => a + v, 0) / prev.length;
    const d = series[series.length - 1] - base;
    const pct = base ? Math.round(Math.abs(d) / Math.abs(base) * 100) : 0;
    return `<span class="trend ${d >= 0 ? "up" : "down"}">${d >= 0 ? "▲" : "▼"} ${pct}%</span>`;
  };
  const spark = (series, color) => {
    if (!series || series.length < 2) return "";
    const w = 96, h = 34, min = Math.min(...series), max = Math.max(...series), r = (max - min) || 1;
    const pts = series.map((v, i) => `${(i / (series.length - 1) * w).toFixed(1)},${(h - 3 - (v - min) / r * (h - 6)).toFixed(1)}`).join(" ");
    return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  };
  const metric = (label, value, series, color, note) => `
    <div class="card card-pad metric-v2 rise">
      <div class="top"><span class="label">${label}</span>${trend(series)}</div>
      <div class="value num">${value}</div>
      <div class="foot"><span class="hint">${note}</span>${spark(series, color)}</div>
    </div>`;
  const ring = (pct, label, sub) => {
    const r = 34, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return `<div class="ring-wrap">
      <div style="position:relative;width:84px;height:84px">
      <svg class="ring" width="84" height="84" viewBox="0 0 84 84" role="img" aria-label="${esc(label)} ${pct}%">
        <circle class="track" cx="42" cy="42" r="${r}" fill="none" stroke-width="8"/>
        <circle class="bar" cx="42" cy="42" r="${r}" fill="none" stroke-width="8" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
      </svg>
      <div class="num" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px">${pct}%</div></div>
      <div><div style="font-weight:650;font-size:13.5px">${label}</div><div class="faint fs-125">${sub}</div></div></div>`;
  };
  const head = (title, sub, actions) => `
    <div class="page-head-row"><div><h1 class="page-title">${title}</h1><p class="page-sub">${sub}</p></div>
    <div class="toolbar">${actions || ""}</div></div>`;
  const eventRows = (list) => list.length ? list.slice(0, 5).map(e => `
    <div class="row-item"><div class="date-block"><b>${esc(String(e.date).split(" ")[0])}</b><span>${esc(String(e.date).split(" ")[1] || "")}</span></div>
    <div class="u-flex1"><div style="font-weight:650">${esc(e.title)}</div><div class="faint fs-125">${esc(e.venue)} · ${e.seats} seats</div></div>
    <span class="badge">${esc(e.tag)}</span></div>`).join("")
    : `<div class="empty-state">No events yet.</div>`;
  const activity = () => `<ul class="timeline">${D.activity.map(a => `
    <li><span class="dot"></span><div style="font-weight:600;font-size:14px">${esc(a.text || a.title || "")}</div>
    <div class="faint fs-125">${esc(a.when || a.time || "")}</div></li>`).join("")}</ul>`;
  const grid4 = (cards) => `<div class="grid grid-cols-2 xl:grid-cols-4 gap-4" style="margin:20px 0">${cards.join("")}</div>`;
  const attSeries = D.attendance.map(x => x.percent);
  const finSeries = D.finance.reduce((a, x) => [...a, (a[a.length-1]||0) + x.income - x.expense], []);
  let html = "";

  if (role === "admin") {
    html = head("Admin Dashboard", "The whole club at a glance · Asia/Dhaka",
      `<a class="btn" href="analytics.html">Analytics</a><a class="btn btn-primary" href="announcements.html">New notice</a>`)
      + grid4([
        metric("Total members", members, D.chart.members, "#4f46e5", `${alumni} alumni connected`),
        metric("Attendance rate", attAvg + "%", attSeries, "#15803d", "12-month average"),
        metric("Published events", published.length, null, "#e11d63", `${pendingEvents.length} awaiting approval`),
        metric("Club balance", taka(balance), finSeries, "#b45309", "from 12 months of records")])
      + `<div class="grid lg:grid-cols-3 gap-4">
          <section class="card card-pad lg:col-span-2"><h3>Upcoming events</h3>${eventRows(published)}</section>
          <section class="card card-pad"><h3>Club health</h3><div class="grid grid-cols-2 gap-4" style="margin-top:14px">
            ${ring(attAvg, "Attendance", "12-month average")}
            ${ring(Math.round(D.projects.filter(p => p.status === "Completed").length / D.projects.length * 100), "Projects done", `${D.projects.length} projects total`)}
          </div><p class="faint fs-125" style="margin-top:12px">${D.stats.pendingJoins} join applications waiting · <a href="registration-requests.html">review</a></p></section>
        </div>
        <div class="grid lg:grid-cols-3 gap-4 mt-16">
          <section class="card card-pad lg:col-span-2"><h3>Recent activity</h3>${activity()}</section>
          <section class="card card-pad"><h3>Content</h3>
            <div class="row-item"><span class="u-flex1">Blog posts</span><b class="num">${D.blog.length}</b></div>
            <div class="row-item"><span class="u-flex1">Courses</span><b class="num">${D.courses.length}</b></div>
            <div class="row-item"><span class="u-flex1">Notices</span><b class="num">${D.notices.length}</b></div>
            <div class="row-item"><span class="u-flex1">Projects</span><b class="num">${D.projects.length}</b></div>
          </section></div>`;
  } else if (role === "moderator") {
    html = head("Moderator Dashboard", "Queues first — what needs your decision today",
      `<a class="btn btn-primary" href="approvals.html">Open Approval Centre</a>`)
      + grid4([
        metric("Join applications", D.stats.pendingJoins, null, "#4f46e5", "waiting for review"),
        metric("Events to approve", pendingEvents.length, null, "#e11d63", pendingEvents.map(e => e.title).join(", ") || "queue clear"),
        metric("Active members", D.members.filter(m => /active/i.test(m.status)).length, D.chart.members, "#15803d", `of ${members} members`),
        metric("Notices published", D.notices.length, null, "#b45309", "club-wide")])
      + `<div class="grid lg:grid-cols-3 gap-4">
          <section class="card card-pad lg:col-span-2"><h3>Approval queue</h3>
            ${pendingEvents.length ? pendingEvents.map(e => `<div class="row-item"><div class="u-flex1"><b>${esc(e.title)}</b><div class="faint fs-125">${esc(e.date)} · ${esc(e.venue)}</div></div><a class="btn btn-sm" href="approvals.html">Review</a></div>`).join("") : `<div class="empty-state">No events waiting.</div>`}
            <div class="row-item"><div class="u-flex1"><b>${D.stats.pendingJoins} join applications</b><div class="faint fs-125">New members waiting for a decision</div></div><a class="btn btn-sm btn-primary" href="registration-requests.html">Review</a></div>
          </section>
          <section class="card card-pad"><h3>Today</h3>${activity()}</section>
        </div>`;
  } else if (role === "teacher") {
    const mine = D.courses.filter(c => c.teacher === D.users.teacher.name);
    const students = mine.reduce((a, c) => a + (c.students || 0), 0);
    html = head("Teacher Dashboard", "Your courses, students and grading",
      `<a class="btn btn-primary" href="courses.html">My courses</a>`)
      + grid4([
        metric("My courses", mine.length, null, "#4f46e5", `of ${D.courses.length} club courses`),
        metric("Students taught", students, null, "#15803d", "across my courses"),
        metric("Club attendance", attAvg + "%", attSeries, "#e11d63", "12-month average"),
        metric("Exams", D.exams.length, null, "#b45309", "scheduled assessments")])
      + `<div class="grid lg:grid-cols-3 gap-4">
          <section class="card card-pad lg:col-span-2"><h3>Course progress</h3>
            ${mine.length ? mine.map(c => `<div class="row-item"><div class="u-flex1"><b>${esc(c.title)}</b><div class="faint fs-125">${c.students ? c.students + " students" : (c.lessons ? c.lessons + " lessons" : "")}${c.status ? " · " + esc(c.status) : ""}</div>
              ${c.progress != null ? `<div class="progress" style="margin-top:6px"><span style="width:${c.progress}%"></span></div>` : ""}</div>${c.progress != null ? `<b class="num">${c.progress}%</b>` : ""}</div>`).join("") : `<div class="empty-state">No courses assigned yet.</div>`}
          </section>
          <section class="card card-pad"><h3>Attendance</h3><div style="margin-top:14px">${ring(attAvg, "Club average", "last 12 months")}</div></section>
        </div>`;
  } else if (role === "member") {
    const me = D.members.find(m => m.name === D.users.member.name);
    const myCourses = D.courses.filter(c => c.progress != null).slice(0, 3);
    const courseAvg = Math.round(myCourses.reduce((a, c) => a + c.progress, 0) / myCourses.length);
    html = head("My Dashboard", "Your learning, events and achievements",
      `<a class="btn btn-primary" href="events.html">Browse events</a>`)
      + `<div class="grid lg:grid-cols-3 gap-4" style="margin:20px 0">
          <section class="member-card">
            <div class="between"><b>ICT Club</b><span class="chip" aria-hidden="true"></span></div>
            <div style="margin-top:26px;font-size:20px;font-weight:800">${esc(D.users.member.name)}</div>
            <div style="opacity:.85;font-size:13px">${me ? esc(me.cls) + " · Roll " + esc(me.roll) : "Member"}</div>
            <div class="between" style="margin-top:18px;font-size:13px"><span>Attendance ${me ? me.att + "%" : "—"}</span><a href="profile.html">View profile</a></div>
          </section>
          <section class="card card-pad lg:col-span-2"><h3>My progress</h3>
            <div class="grid grid-cols-3 gap-4" style="margin-top:14px">
              ${ring(me ? me.att : 0, "Attendance", "this term")}
              ${ring(courseAvg, "Courses", myCourses.length + " enrolled")}
              ${ring(Math.round(D.projects.filter(p => p.status === "Completed").length / D.projects.length * 100), "Projects", "club completion")}
            </div></section>
        </div>`
      + `<div class="grid lg:grid-cols-3 gap-4">
          <section class="card card-pad lg:col-span-2"><h3>Upcoming events</h3>${eventRows(published)}</section>
          <section class="card card-pad"><h3>My courses</h3>
            ${myCourses.map(c => `<div class="row-item"><div class="u-flex1"><b>${esc(c.title)}</b><div class="progress" style="margin-top:6px"><span style="width:${c.progress}%"></span></div></div><b class="num">${c.progress}%</b></div>`).join("")}
          </section></div>`;
  } else if (role === "alumni") {
    const me = D.alumni.find(a => a.name === D.users.alumni.name);
    html = head("Alumni Dashboard", "Mentorship, networking and community",
      `<a class="btn btn-primary" href="directory.html">Alumni directory</a>`)
      + grid4([
        metric("Alumni network", alumni, null, "#4f46e5", "connected graduates"),
        metric("Club members", members, D.chart.members, "#15803d", "current students"),
        metric("Projects to mentor", D.projects.filter(p => p.status !== "Completed").length, null, "#e11d63", "in progress now"),
        metric("Published events", published.length, null, "#b45309", "open to alumni")])
      + `<div class="grid lg:grid-cols-3 gap-4">
          <section class="card card-pad"><h3>Your profile</h3>
            <div class="row-item"><span class="avatar">${esc(D.users.alumni.initials)}</span>
            <div><b>${esc(D.users.alumni.name)}</b><div class="faint fs-125">${me ? esc(me.field || me.work || "Alumni") : "Alumni"}</div></div></div>
            <p class="faint fs-125">Keep your directory visibility up to date so members can reach you for mentorship.</p>
            <a class="btn btn-sm" href="profile.html">Edit profile</a></section>
          <section class="card card-pad lg:col-span-2"><h3>Community events</h3>${eventRows(published)}</section>
        </div>`;
  } else {
    html = head("Welcome to ICT Club", "Learn, build and grow with the club",
      `<a class="btn btn-primary" href="../join.html">Apply to join</a>`)
      + grid4([
        metric("Members", members, D.chart.members, "#4f46e5", "active students"),
        metric("Courses", D.courses.length, null, "#15803d", "learning tracks"),
        metric("Events", published.length, null, "#e11d63", "published sessions"),
        metric("Projects", D.projects.length, null, "#b45309", "built by members")])
      + `<div class="grid lg:grid-cols-3 gap-4">
          <section class="card card-pad"><h3>Application status</h3>
            <ul class="timeline">
              <li><span class="dot"></span><b>Application submitted</b><div class="faint fs-125">We received your details</div></li>
              <li><span class="dot"></span><b>Under review</b><div class="faint fs-125">A moderator checks your application</div></li>
              <li><span class="dot"></span><b>Decision</b><div class="faint fs-125">You become a Member after approval</div></li>
            </ul><a class="btn btn-sm" href="application.html">Track application</a></section>
          <section class="card card-pad lg:col-span-2"><h3>Upcoming public events</h3>${eventRows(published)}</section>
        </div>`;
  }
  root.innerHTML = html;
  if (window.lucide) lucide.createIcons();
})();
