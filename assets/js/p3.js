/* P3: activity feed, resource library, support conversation, feedback ratings.
   All data from window.DEMO (data/*.json); submissions persist on-device only. */
(function () {
  if (!window.DEMO) return;
  const D = DEMO, path = location.pathname;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const prefix = document.body.dataset.prefix || "";
  const main = document.querySelector("main.content, main");
  if (!main) return;

  /* ---------- activity feed ---------- */
  if (/activity-logs\.html/.test(path)) {
    const items = [
      ...D.activity.map(a => ({kind:"Club", text:a.text, when:a.when})),
      ...D.events.filter(e=>e.status==="published").map(e=>({kind:"Events", text:`Event published: ${e.title}`, when:e.date})),
      ...D.notices.map(n=>({kind:"Notices", text:`Notice: ${n.title}`, when:n.when})),
      ...D.blog.map(b=>({kind:"Blog", text:`Blog post: ${b.title} by ${b.author}`, when:b.when})),
      ...D.projects.map(p=>({kind:"Projects", text:`Project ${p.status.toLowerCase()}: ${p.title} (${p.progress}%)`, when:p.team}))
    ];
    const kinds = ["All", ...new Set(items.map(i=>i.kind))];
    const host = document.createElement("section");
    host.className = "card card-pad"; host.style.marginBottom = "16px";
    host.innerHTML = `<h3>Activity feed</h3>
      <div class="feed-filters" role="group" aria-label="Filter activity">
      ${kinds.map((k,i)=>`<button data-feed="${k}" aria-pressed="${i===0}">${k}</button>`).join("")}</div>
      <div data-feed-list></div>`;
    main.insertBefore(host, main.children[1] || null);
    const list = host.querySelector("[data-feed-list]");
    const render = (kind) => {
      const rows = items.filter(i => kind === "All" || i.kind === kind);
      list.innerHTML = rows.length ? `<ul class="timeline">${rows.map(i=>`
        <li><span class="dot"></span><div style="font-weight:600;font-size:14px">${esc(i.text)}</div>
        <div class="faint fs-125">${esc(i.kind)} · ${esc(i.when)}</div></li>`).join("")}</ul>`
        : `<div class="empty-state">No ${esc(kind.toLowerCase())} activity yet.</div>`;
    };
    host.addEventListener("click", e => {
      const b = e.target.closest("[data-feed]"); if (!b) return;
      host.querySelectorAll("[data-feed]").forEach(x=>x.setAttribute("aria-pressed", x===b ? "true":"false"));
      render(b.dataset.feed);
    });
    render("All");
  }

  /* ---------- resource library ---------- */
  if (/resources\.html/.test(path) && D.resources) {
    const cats = ["All", ...new Set(D.resources.map(r=>r.category))];
    const host = document.createElement("section");
    host.innerHTML = `<div class="filter-bar">
        <div class="search m0"><input type="search" data-res-q placeholder="Search resources…" aria-label="Search resources" class="w-210"></div>
        <select class="input w-auto" data-res-cat aria-label="Category">${cats.map(c=>`<option>${c}</option>`).join("")}</select>
        <button class="btn btn-sm" data-res-csv>Export CSV (filtered)</button>
        <button class="btn btn-sm" data-res-clear>Clear</button>
      </div><p class="faint fs-125" data-res-count role="status"></p><div class="res-grid" data-res-grid></div>`;
    const tableWrap = main.querySelector(".table-wrap");
    if (tableWrap) { tableWrap.before(host); tableWrap.remove(); main.querySelector(".filter-bar")?.remove();
      main.querySelectorAll(".crud-bar").forEach(b => b.remove()); }
    else main.appendChild(host);
    const grid = host.querySelector("[data-res-grid]");
    const render = () => {
      const q = host.querySelector("[data-res-q]").value.toLowerCase();
      const cat = host.querySelector("[data-res-cat]").value;
      const rows = D.resources.filter(r => (cat==="All"||r.category===cat) &&
        (r.title+" "+r.note).toLowerCase().includes(q));
      host.querySelector("[data-res-count]").textContent =
        `Showing ${rows.length} of ${D.resources.length} resources`;
      host._rows = rows;
      grid.innerHTML = rows.length ? rows.map(r=>`
        <article class="card card-pad hover-lift">
          <span class="badge">${esc(r.category)}</span> <span class="badge badge-neutral">${esc(r.type)}</span>
          <h3 style="margin:10px 0 6px;font-size:16px">${esc(r.title)}</h3>
          <p class="faint fs-125" style="margin:0 0 14px">${esc(r.note)}</p>
          <div style="display:flex;gap:8px">
            <a class="btn btn-sm btn-primary" href="${prefix}${esc(r.file)}" download>Download</a>
            <a class="btn btn-sm" href="${prefix}${esc(r.file)}" target="_blank" rel="noopener">Open</a>
          </div></article>`).join("")
        : `<div class="empty-state" style="grid-column:1/-1">No resources match your search.</div>`;
    };
    host.addEventListener("input", render);
    host.querySelector("[data-res-clear]").addEventListener("click", () => {
      host.querySelector("[data-res-q]").value = "";
      host.querySelector("[data-res-cat]").value = "All";
      render();
    });
    host.querySelector("[data-res-csv]").addEventListener("click", () => {
      const rows = host._rows || D.resources;
      const csv = "Title,Category,Type,File,Note\n" + rows.map(r =>
        [r.title,r.category,r.type,r.file,r.note].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], {type:"text/csv"}));
      a.download = "resources-filtered.csv"; a.click();
      URL.revokeObjectURL(a.href);
    });
    render();
  }

  /* ---------- support conversation ---------- */
  if (/support(-tickets)?\.html/.test(path)) {
    const key = "ict-support-chat";
    let msgs = [];
    try { msgs = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) {}
    const host = document.createElement("section");
    host.className = "card card-pad"; host.style.marginBottom = "16px";
    host.innerHTML = `<h3>Support conversation</h3>
      <p class="faint fs-125">Frontend preview: messages are saved on this device only and are not sent to a server yet.</p>
      <div class="chat" data-chat aria-live="polite"></div>
      <form data-chat-form style="display:flex;gap:8px;margin-top:12px">
        <input class="input" name="msg" placeholder="Write a message…" aria-label="Message" required maxlength="500" style="flex:1">
        <button class="btn btn-primary" type="submit">Send</button></form>`;
    main.insertBefore(host, main.children[1] || null);
    const chat = host.querySelector("[data-chat]");
    const render = () => {
      chat.innerHTML = msgs.length ? msgs.map(m=>`
        <div class="msg ${m.mine ? "mine" : ""}">${esc(m.text)}<time>${esc(m.time)}</time></div>`).join("")
        : `<div class="empty-state">No messages yet. Ask the club team anything.</div>`;
      chat.scrollTop = chat.scrollHeight;
    };
    host.querySelector("[data-chat-form]").addEventListener("submit", e => {
      e.preventDefault();
      const input = e.target.msg, text = input.value.trim();
      if (!text) return;
      msgs.push({text, mine:true, time:new Date().toLocaleString("en-GB",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})});
      try { localStorage.setItem(key, JSON.stringify(msgs)); } catch (err) {}
      input.value = ""; render();
    });
    render();
  }

  /* ---------- feedback & ratings ---------- */
  if (/feedback\.html/.test(path)) {
    const host = document.createElement("section");
    host.className = "card card-pad"; host.style.marginBottom = "16px";
    host.innerHTML = `<h3>Rate your club experience</h3>
      <div class="stars" role="radiogroup" aria-label="Rating">
        ${[1,2,3,4,5].map(n=>`<button type="button" data-star="${n}" role="radio" aria-checked="false" aria-label="${n} star${n>1?"s":""}">★</button>`).join("")}
      </div>
      <form data-feedback-form style="margin-top:12px">
        <label class="lbl" for="fb-text">Your feedback</label>
        <textarea class="input" id="fb-text" name="text" rows="3" required minlength="4" maxlength="600"
          placeholder="What is working well? What should improve?"></textarea>
        <p class="faint fs-125">Saved on this device only — not sent to a server.</p>
        <button class="btn btn-primary" type="submit" style="margin-top:8px">Submit feedback</button>
        <div data-fb-done></div>
      </form>`;
    main.insertBefore(host, main.children[1] || null);
    let rating = 0;
    host.querySelector(".stars").addEventListener("click", e => {
      const b = e.target.closest("[data-star]"); if (!b) return;
      rating = +b.dataset.star;
      host.querySelectorAll("[data-star]").forEach(s => {
        s.classList.toggle("on", +s.dataset.star <= rating);
        s.setAttribute("aria-checked", +s.dataset.star === rating ? "true" : "false");
      });
    });
    host.querySelector("[data-feedback-form]").addEventListener("submit", e => {
      e.preventDefault();
      const text = e.target.text.value.trim();
      if (!rating) { host.querySelector("[data-fb-done]").innerHTML =
        `<p class="faint" role="alert">Please choose a star rating first.</p>`; return; }
      if (text.length < 4) { e.target.text.reportValidity(); return; }
      let all = [];
      try { all = JSON.parse(localStorage.getItem("ict-feedback") || "[]"); } catch (err) {}
      all.push({rating, text, time:new Date().toISOString()});
      try { localStorage.setItem("ict-feedback", JSON.stringify(all)); } catch (err) {}
      host.querySelector("[data-fb-done]").innerHTML =
        `<div class="empty-state" role="status"><h4>Thank you — feedback saved</h4>
         <p>${rating} star${rating>1?"s":""} · saved on this device only.</p></div>`;
      e.target.reset();
    });
  }
})();
