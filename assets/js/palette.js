// Phase 5: Ctrl+K global search over pages, events, blog and projects.
(function () {
  const PAGES = [
    ["Home", "index.html"], ["About", "about.html"], ["Events", "events.html"],
    ["Projects", "projects.html"], ["Blog", "blog.html"], ["Notices", "notices.html"],
    ["Committee", "committee.html"], ["Gallery", "gallery.html"],
    ["Join the club", "join.html"], ["Contact", "contact.html"], ["FAQ", "faq.html"],
    ["Log in", "login.html"], ["Verify a certificate", "verify.html"],
    ["Admin dashboard", "admin/index.html"], ["Member dashboard", "member/index.html"],
    ["Teacher dashboard", "teacher/index.html"], ["Moderator dashboard", "moderator/index.html"],
    ["Alumni dashboard", "alumni/index.html"], ["Guest dashboard", "guest/index.html"],
    ["Quiz", "member/quiz.html"], ["Programming practice", "member/practice.html"],
  ];
  function prefix() {
    const path = location.pathname;
    return /\/(admin|member|teacher|moderator|alumni|guest|events|blog|projects|members)\//.test(path)
      ? "../" : "";
  }
  let box = null;
  function open() {
    if (box) { box.remove(); box = null; return; }
    box = document.createElement("div");
    box.className = "crud-backdrop";
    box.innerHTML = `<div class="crud-dialog card" role="dialog" aria-label="Search">
      <input class="input" id="palette-input" placeholder="Search pages, events, projects… (Esc to close)"
        aria-label="Search">
      <div id="palette-results" style="margin-top:10px"></div></div>`;
    document.body.appendChild(box);
    const input = box.querySelector("#palette-input");
    const results = box.querySelector("#palette-results");
    const items = PAGES.map(([title, href]) => ({ title, href: prefix() + href, kind: "Page" }));
    if (window.DEMO) {
      DEMO.events.filter((e) => e.status === "published").forEach((e) =>
        items.push({ title: e.title, href: prefix() + "events/" + e.slug + ".html", kind: "Event" }));
      DEMO.blog.forEach((b) =>
        items.push({ title: b.title, href: prefix() + "blog/" + b.slug + ".html", kind: "Blog" }));
      DEMO.projects.forEach((p) =>
        items.push({ title: p.title, href: prefix() + "projects/" + p.slug + ".html", kind: "Project" }));
    }
    function render(q) {
      const hits = items.filter((i) => i.title.toLowerCase().includes(q.toLowerCase())).slice(0, 9);
      results.innerHTML = hits.map((i) =>
        `<a class="row-item" href="${i.href}" style="text-decoration:none;color:var(--text)">
           <span class="u-flex1">${i.title}</span><span class="badge badge-info">${i.kind}</span></a>`).join("")
        || '<p class="muted">No matches.</p>';
    }
    render("");
    input.addEventListener("input", () => render(input.value));
    input.focus();
    box.addEventListener("click", (e) => { if (e.target === box) open(); });
  }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
    if (e.key === "Escape" && box) open();
  });
})();
