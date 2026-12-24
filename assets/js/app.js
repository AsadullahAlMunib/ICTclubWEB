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
      toast(el.dataset.demoAction + " — not wired up in the demo yet");
    });
  });
});
