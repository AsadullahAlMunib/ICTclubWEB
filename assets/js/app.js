/* Small shared behaviours: toast, reveal-on-scroll, animated counters. */
window.toast = function (msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
};
document.addEventListener("DOMContentLoaded", function () {
  if (window.lucide) lucide.createIcons();

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = parseFloat(el.dataset.count), suffix = el.dataset.suffix || "";
    const start = performance.now(), dur = 900;
    (function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  });

  document.querySelectorAll("[data-demo-action]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      toast(el.dataset.demoAction + " — coming soon");
    });
  });
});

// Public mobile drawer (accessible toggle).
window.togglePublicMenu = function (btn) {
  const drawer = document.getElementById("pub-drawer");
  if (!drawer) return;
  const open = drawer.hidden;
  drawer.hidden = !open;
  btn.setAttribute("aria-expanded", String(open));
  btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const drawer = document.getElementById("pub-drawer");
  if (drawer && !drawer.hidden) {
    drawer.hidden = true;
    const btn = document.querySelector(".pub-menu-btn");
    if (btn) { btn.setAttribute("aria-expanded", "false"); btn.focus(); }
  }
});

// Mobile table cards: label each cell from its column header.
document.querySelectorAll(".tbl").forEach((table) => {
  const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
  table.querySelectorAll("tbody tr").forEach((row) => {
    [...row.children].forEach((cell, i) => {
      if (heads[i]) cell.dataset.label = heads[i];
    });
  });
});
