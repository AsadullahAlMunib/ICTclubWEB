/* P2: topbar panels, theme slide-over, gallery lightbox, calendar, join wizard. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const store = { get(k){try{return localStorage.getItem(k)}catch(e){return null}}, set(k,v){try{localStorage.setItem(k,v)}catch(e){}} };

  /* ---------- topbar panels ---------- */
  const panelHost = () => document.getElementById("topbar-panel");
  function closePanel(){ const h = panelHost(); if(h) h.innerHTML=""; }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-panel]");
    if (!btn) { if (!e.target.closest(".panel") && !e.target.closest(".slide-over")) { closePanel(); document.querySelector(".slide-over")?.classList.remove("open"); } return; }
    const kind = btn.dataset.panel;
    if (kind === "theme") { openSlideOver(); closePanel(); return; }
    const host = panelHost();
    if (!host) return;
    if (host.dataset.open === kind) { closePanel(); host.dataset.open=""; return; }
    host.dataset.open = kind;
    if (kind === "notifications") {
      const items = (window.DEMO ? DEMO.notices.slice(0,5) : []);
      host.innerHTML = `<div class="panel" role="menu" aria-label="Notifications"><h4>Notifications</h4>
        ${items.length ? items.map(n=>`<div class="row-item"><div class="u-flex1"><b style="font-size:13.5px">${esc(n.title)}</b><div class="faint fs-125">${esc(n.when)} · ${esc(n.audience)}</div></div></div>`).join("") : `<div class="empty-state">No notifications.</div>`}
        <a class="btn btn-sm" href="notifications.html" style="margin-top:10px">View all</a></div>`;
    } else if (kind === "profile") {
      const role = document.body.dataset.role || "member";
      const user = (window.DEMO && DEMO.users[role]) || {name:"ICT Club", role:role, initials:"IC"};
      const prefix = document.body.dataset.prefix || "";
      host.innerHTML = `<div class="panel" role="menu" aria-label="Profile">
        <div class="row-item"><span class="avatar">${esc(user.initials)}</span><div><b>${esc(user.name)}</b><div class="faint fs-125">${esc(user.role)}</div></div></div>
        <div style="display:grid;gap:6px;margin-top:10px">
          <a class="btn btn-sm" href="profile.html">My profile</a>
          <a class="btn btn-sm" href="settings.html">Settings</a>
          <a class="btn btn-sm" href="${prefix}login.html">Log out</a>
        </div></div>`;
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closePanel(); document.querySelector(".slide-over")?.classList.remove("open"); } });

  /* ---------- theme slide-over ---------- */
  function openSlideOver() {
    let el = document.querySelector(".slide-over");
    if (!el) {
      el = document.createElement("aside");
      el.className = "slide-over"; el.setAttribute("aria-label","Theme settings");
      const accents = [["Indigo","#4f46e5"],["Violet","#7c3aed"],["Teal","#0e7490"],["Emerald","#047857"],["Rose","#e11d63"]];
      el.innerHTML = `<div class="between"><h3 style="margin:0">Theme settings</h3>
        <button class="icon-btn" data-close-slide aria-label="Close">✕</button></div>
        <p class="lbl" style="margin-top:18px">Appearance</p>
        <div style="display:flex;gap:8px">
          <button class="btn btn-sm" data-set-theme="light">Light</button>
          <button class="btn btn-sm" data-set-theme="dark">Dark</button></div>
        <p class="lbl" style="margin-top:18px">Accent colour</p>
        <div style="display:flex;gap:8px">${accents.map(([n,c])=>`<button class="swatch" data-accent="${c}" title="${n}" aria-label="${n}" style="background:${c}"></button>`).join("")}</div>
        <p class="lbl" style="margin-top:18px">Density</p>
        <div style="display:flex;gap:8px">
          <button class="btn btn-sm" data-density="comfortable">Comfortable</button>
          <button class="btn btn-sm" data-density="compact">Compact</button></div>
        <p class="faint fs-125" style="margin-top:18px">Saved on this device.</p>`;
      document.body.appendChild(el);
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-close-slide]")) el.classList.remove("open");
        const t = e.target.closest("[data-set-theme]");
        if (t) { document.documentElement.dataset.theme = t.dataset.setTheme; store.set("ict-theme", t.dataset.setTheme); }
        const a = e.target.closest("[data-accent]");
        if (a) { document.documentElement.style.setProperty("--primary", a.dataset.accent); store.set("ict-colour:--primary", a.dataset.accent);
          el.querySelectorAll(".swatch").forEach(s=>s.setAttribute("aria-pressed", s===a ? "true":"false")); }
        const d = e.target.closest("[data-density]");
        if (d) { document.documentElement.dataset.density = d.dataset.density; store.set("ict-density", d.dataset.density); }
      });
    }
    el.classList.add("open");
  }

  /* ---------- gallery lightbox ---------- */
  const figs = [...document.querySelectorAll("figure.card")];
  if (figs.length && /gallery/.test(location.pathname)) {
    let idx = 0;
    const open = (i) => {
      idx = (i + figs.length) % figs.length;
      const cap = figs[idx].querySelector("figcaption")?.innerText || "";
      const icon = figs[idx].querySelector("[data-lucide],svg")?.cloneNode(true);
      document.querySelector(".lightbox")?.remove();
      const lb = document.createElement("div");
      lb.className = "lightbox"; lb.setAttribute("role","dialog"); lb.setAttribute("aria-label","Photo viewer");
      lb.innerHTML = `<button class="lb-btn" data-lb="prev" style="left:14px" aria-label="Previous">‹</button>
        <figure><div class="lb-art"></div><figcaption style="margin-top:14px;white-space:pre-line">${esc(cap)}</figcaption>
        <div class="faint" style="color:#c7c2e8;font-size:12.5px;margin-top:6px">${idx+1} / ${figs.length} · Esc to close</div></figure>
        <button class="lb-btn" data-lb="next" style="right:14px" aria-label="Next">›</button>
        <button class="lb-btn" data-lb="close" style="right:14px;top:24px;transform:none" aria-label="Close">✕</button>`;
      if (icon) { icon.setAttribute("width","72"); icon.setAttribute("height","72"); lb.querySelector(".lb-art").appendChild(icon); }
      document.body.appendChild(lb);
      let tx = null;
      lb.addEventListener("touchstart", e => tx = e.touches[0].clientX, {passive:true});
      lb.addEventListener("touchend", e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx;
        if (Math.abs(dx) > 40) open(idx + (dx < 0 ? 1 : -1)); tx = null; }, {passive:true});
      lb.addEventListener("click", e => {
        const b = e.target.closest("[data-lb]");
        if (!b) { if (e.target === lb) lb.remove(); return; }
        if (b.dataset.lb === "close") lb.remove();
        if (b.dataset.lb === "next") open(idx + 1);
        if (b.dataset.lb === "prev") open(idx - 1);
      });
    };
    figs.forEach((f, i) => { f.style.cursor = "zoom-in"; f.tabIndex = 0; f.setAttribute("role","button");
      f.addEventListener("click", () => open(i));
      f.addEventListener("keydown", e => { if (e.key === "Enter") open(i); }); });
    document.addEventListener("keydown", e => {
      if (!document.querySelector(".lightbox")) return;
      if (e.key === "Escape") document.querySelector(".lightbox").remove();
      if (e.key === "ArrowRight") open(idx + 1);
      if (e.key === "ArrowLeft") open(idx - 1);
    });
  }

  /* ---------- interactive calendar ---------- */
  if (/calendar\.html/.test(location.pathname) && window.DEMO) {
    const main = document.querySelector("main.content, main");
    if (main) {
      const now = new Date(); let view = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthIdx = {Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
      const evDate = (e) => { const p = String(e.date).split(" "); const m = monthIdx[p[1]?.slice(0,3)];
        if (m == null) return null; let y = now.getFullYear();
        if (m < now.getMonth() - 6) y++; return new Date(y, m, parseInt(p[0]) || 1); };
      const host = document.createElement("section");
      host.className = "card card-pad"; host.style.marginBottom = "16px";
      main.insertBefore(host, main.children[1] || null);
      const render = () => {
        const y = view.getFullYear(), m = view.getMonth();
        const first = new Date(y, m, 1), start = new Date(y, m, 1 - first.getDay());
        let cells = "";
        for (let i = 0; i < 42; i++) {
          const d = new Date(start); d.setDate(start.getDate() + i);
          const evs = DEMO.events.filter(e => { const ed = evDate(e); return ed && ed.toDateString() === d.toDateString(); });
          cells += `<div class="cal-day ${d.getMonth() !== m ? "other" : ""} ${d.toDateString() === now.toDateString() ? "today" : ""}">
            <b class="num">${d.getDate()}</b>
            ${evs.map(e=>`<button class="cal-ev" data-ev="${esc(e.slug||"")}">${esc(e.title)}</button>`).join("")}</div>`;
        }
        host.innerHTML = `<div class="between"><h3 style="margin:0">${view.toLocaleString("en",{month:"long",year:"numeric"})}</h3>
          <div style="display:flex;gap:6px"><button class="btn btn-sm" data-cal="-1">‹ Prev</button>
          <button class="btn btn-sm" data-cal="0">Today</button><button class="btn btn-sm" data-cal="1">Next ›</button></div></div>
          <div class="cal-grid" style="margin:12px 0 6px">${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=>`<div class="faint fs-125" style="text-align:center;font-weight:700">${d}</div>`).join("")}</div>
          <div class="cal-grid">${cells}</div><div data-cal-detail></div>`;
        host.querySelectorAll("[data-cal]").forEach(b => b.addEventListener("click", () => {
          const v = +b.dataset.cal;
          view = v === 0 ? new Date(now.getFullYear(), now.getMonth(), 1) : new Date(y, m + v, 1);
          render();
        }));
        host.querySelectorAll("[data-ev]").forEach(b => b.addEventListener("click", () => {
          const e = DEMO.events.find(x => x.slug === b.dataset.ev);
          host.querySelector("[data-cal-detail]").innerHTML = e ? `<div class="row-item" style="margin-top:12px">
            <div class="u-flex1"><b>${esc(e.title)}</b><div class="faint fs-125">${esc(e.date)} · ${esc(e.venue)} · ${e.seats} seats · ${esc(e.status)}</div>
            <p class="faint fs-125" style="margin:6px 0 0">${esc(e.description||"")}</p></div></div>` : "";
        }));
      };
      render();
    }
  }

  /* ---------- join wizard ---------- */
  const joinForm = document.querySelector("form.card");
  if (joinForm && /join\.html/.test(location.pathname)) {
    const labels = [...joinForm.querySelectorAll("label.lbl")];
    const groups = labels.map(l => {
      const els = [l]; let n = l.nextElementSibling;
      while (n && !(n.tagName === "LABEL" && n.classList.contains("lbl")) && n.tagName !== "BUTTON") { els.push(n); n = n.nextElementSibling; }
      return els;
    });
    const steps = [groups.slice(0,3), groups.slice(3,5), groups.slice(5)];
    const submitBtn = joinForm.querySelector("button[type=submit], button.btn-primary");
    const head = document.createElement("div");
    head.className = "wizard-steps";
    head.innerHTML = ["Your details","Class","Interests & review"].map((s,i)=>`<span data-step-head="${i}">${i+1}. ${s}</span>`).join("");
    joinForm.prepend(head);
    const nav = document.createElement("div");
    nav.style.cssText = "display:flex;gap:8px;margin-top:18px";
    nav.innerHTML = `<button type="button" class="btn" data-wiz="back">Back</button><span class="u-flex1"></span>
      <button type="button" class="btn btn-primary" data-wiz="next">Continue</button>`;
    joinForm.appendChild(nav);
    const review = document.createElement("div"); review.hidden = true; joinForm.insertBefore(review, nav);
    let step = 0;
    const show = () => {
      groups.flat().forEach(el => el.style.display = "none");
      steps[step].flat().forEach(el => el.style.display = "");
      head.querySelectorAll("[data-step-head]").forEach((h,i)=>h.classList.toggle("on", i===step));
      nav.querySelector("[data-wiz=back]").style.visibility = step === 0 ? "hidden" : "visible";
      nav.querySelector("[data-wiz=next]").textContent = step === 2 ? "Submit application" : "Continue";
      if (submitBtn) submitBtn.style.display = "none";
      review.hidden = step !== 2;
      if (step === 2) {
        const vals = [...joinForm.querySelectorAll("input,select,textarea")].map(i =>
          `<div class="row-item"><span class="u-flex1 faint">${esc(i.closest("label")?.textContent || i.getAttribute("aria-label") || i.name || "Field")}</span><b>${esc(i.value || "—")}</b></div>`).join("");
        const tags = [...joinForm.querySelectorAll(".interest-tag[aria-pressed=true]")].map(t=>t.textContent.trim()).join(", ") || "None selected";
        review.innerHTML = `<h4 style="margin:18px 0 8px">Review before submitting</h4>${vals}
          <div class="row-item"><span class="u-flex1 faint">Interests</span><b>${esc(tags)}</b></div>
          <p class="faint fs-125">Saved on this device only — the club confirms applications in person.</p>`;
      }
    };
    nav.addEventListener("click", (e) => {
      const b = e.target.closest("[data-wiz]"); if (!b) return;
      if (b.dataset.wiz === "back") { step = Math.max(0, step - 1); show(); return; }
      const fields = steps[step].flat().flatMap(el => el.matches("input,select,textarea") ? [el] : [...el.querySelectorAll("input,select,textarea")]);
      for (const f of fields) if (!f.checkValidity()) { f.reportValidity(); return; }
      if (step < 2) { step++; show(); return; }
      joinForm.requestSubmit ? joinForm.requestSubmit(submitBtn || undefined) : joinForm.dispatchEvent(new Event("submit", {cancelable:true}));
      const done = document.createElement("div");
      done.className = "empty-state";
      done.innerHTML = `<h3>Application saved</h3><p>Your application is saved on this device. A moderator reviews new applications, and you can track the status after signing in as Guest.</p>
        <a class="btn btn-primary" href="login.html">Sign in as Guest</a>`;
      joinForm.replaceWith(done);
    });
    show();
  }
})();
