// Phase 5: QR event tickets and certificate verification.
// Tickets/certificates are stored on-device until the API connects;
// the QR payload is a verify URL with a unique ID.
(function () {
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  function uid(p) {
    return p + "-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  }
  function qrSvg(text) {
    if (typeof qrcode === "undefined") return "<p class='muted'>QR library unavailable.</p>";
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({ cellSize: 5, margin: 8, scalable: true });
  }
  window.ictQrSvg = qrSvg;
  window.ictUid = uid;
  window.__ictStore = store;

  // Register buttons on event detail pages issue a QR ticket.
  document.addEventListener("click", (e) => {
    const btn = e.target.closest('[data-demo-action="Register"]');
    if (!btn || !location.pathname.includes("/events/")) return;
    e.preventDefault(); e.stopPropagation();
    const title = document.querySelector("h1")?.textContent.trim() || "Event";
    const tickets = store.get("ict-tickets", []);
    let ticket = tickets.find((t) => t.event === title);
    if (!ticket) {
      ticket = { id: uid("TKT"), event: title, at: new Date().toISOString() };
      tickets.push(ticket);
      store.set("ict-tickets", tickets);
    }
    const payload = location.origin + location.pathname.replace(/events\/.*/, "")
      + "verify.html?ticket=" + ticket.id;
    let modal = document.getElementById("ticket-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "ticket-modal";
      document.body.appendChild(modal);
    }
    modal.innerHTML = `<div class="crud-backdrop">
      <div class="crud-dialog card" role="dialog" aria-label="Your ticket" style="text-align:center">
        <span class="eyebrow">Your ticket</span>
        <h3 style="margin:8px 0">${title}</h3>
        <div style="max-width:240px;margin:14px auto">${qrSvg(payload)}</div>
        <p><b class="num">${ticket.id}</b></p>
        <p class="muted">Show this QR at the door. Saved on this device.</p>
        <button class="btn btn-primary" onclick="document.getElementById('ticket-modal').innerHTML=''">Done</button>
      </div></div>`;
    btn.textContent = "Registered ✓ — view ticket";
  }, true);
})();

// Certificates: Download PDF opens a printable certificate with QR.
document.addEventListener("click", (e) => {
  const btn = e.target.closest('[data-demo-action="Download PDF"]');
  if (!btn || !location.pathname.includes("certificates")) return;
  e.preventDefault(); e.stopPropagation();
  const row = btn.closest("tr");
  const title = row ? row.children[1]?.textContent.trim() : "Certificate";
  const certs = window.__ictStore.get("ict-certificates", []);
  let cert = certs.find((c) => c.title === title);
  if (!cert) {
    cert = { id: window.ictUid("CERT"), title, at: new Date().toISOString() };
    certs.push(cert);
    window.__ictStore.set("ict-certificates", certs);
  }
  const payload = location.origin + location.pathname.replace(/(admin|member)\/.*/, "")
    + "verify.html?cert=" + cert.id;
  let modal = document.getElementById("cert-modal");
  if (!modal) { modal = document.createElement("div"); modal.id = "cert-modal"; document.body.appendChild(modal); }
  modal.innerHTML = `<div class="crud-backdrop">
    <div class="crud-dialog card cert-sheet" role="dialog" aria-label="Certificate" style="text-align:center;max-width:640px">
      <span class="eyebrow">ICT Club</span>
      <h2 style="margin:10px 0">Certificate</h2>
      <p class="muted">This is to certify participation in</p>
      <h3>${title}</h3>
      <div style="max-width:150px;margin:16px auto">${window.ictQrSvg(payload)}</div>
      <p><b class="num">${cert.id}</b></p>
      <p class="muted fs-125">Verify at the club website · Print this page to save as PDF</p>
      <div class="no-print" style="display:flex;gap:8px;justify-content:center">
        <button class="btn btn-primary" onclick="window.print()">Print / Save PDF</button>
        <button class="btn" onclick="document.getElementById('cert-modal').innerHTML=''">Close</button>
      </div>
    </div></div>`;
}, true);

// QR attendance: camera scan when available, manual code always.
document.addEventListener("DOMContentLoaded", () => {
  if (!location.pathname.includes("qr-attendance")) return;
  const main = document.querySelector("main.content") || document.body;
  const panel = document.createElement("section");
  panel.className = "card card-pad";
  panel.style.marginTop = "16px";
  panel.innerHTML = `<h3>Check in by ticket</h3>
    <div id="qr-reader" style="max-width:360px;margin:12px 0"></div>
    <button class="btn" id="qr-start">Start camera scan</button>
    <label class="lbl" for="qr-manual">Or enter ticket ID</label>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <input class="input" id="qr-manual" placeholder="TKT-XXXXXX" style="max-width:240px">
      <button class="btn btn-primary" id="qr-checkin">Check in</button>
    </div>
    <p class="muted" id="qr-result" role="status"></p>`;
  main.appendChild(panel);
  function checkIn(raw) {
    const id = String(raw).trim().toUpperCase().split("TICKET=").pop().split("&")[0];
    const list = window.__ictStore.get("ict-checkins", []);
    if (list.some((c) => c.id === id)) {
      panel.querySelector("#qr-result").textContent = id + " already checked in.";
      return;
    }
    list.push({ id, at: new Date().toISOString() });
    window.__ictStore.set("ict-checkins", list);
    panel.querySelector("#qr-result").textContent = "Checked in: " + id;
    if (window.toast) toast("Checked in " + id);
  }
  panel.querySelector("#qr-checkin").addEventListener("click", () =>
    checkIn(panel.querySelector("#qr-manual").value));
  panel.querySelector("#qr-start").addEventListener("click", async () => {
    if (typeof Html5Qrcode === "undefined") {
      panel.querySelector("#qr-result").textContent =
        "Camera scanner unavailable here — use the ticket ID box.";
      return;
    }
    try {
      const scanner = new Html5Qrcode("qr-reader");
      await scanner.start({ facingMode: "environment" }, { fps: 8, qrbox: 220 },
        (text) => { checkIn(text); scanner.stop().catch(() => {}); }, () => {});
    } catch (err) {
      panel.querySelector("#qr-result").textContent =
        "Camera could not start — use the ticket ID box.";
    }
  });
});

// Blog editor: Write post opens a Markdown editor with safe preview.
document.addEventListener("click", (e) => {
  const btn = e.target.closest('[data-demo-action="Write post"]');
  if (!btn) return;
  e.preventDefault(); e.stopPropagation();
  let modal = document.getElementById("blog-modal");
  if (!modal) { modal = document.createElement("div"); modal.id = "blog-modal"; document.body.appendChild(modal); }
  modal.innerHTML = `<div class="crud-backdrop">
    <div class="crud-dialog card" role="dialog" aria-label="Write a post" style="max-width:720px">
      <h3 style="margin-top:0">Write a post</h3>
      <label class="lbl" for="blog-title">Title</label>
      <input class="input" id="blog-title" placeholder="Post title">
      <label class="lbl" for="blog-body">Markdown</label>
      <textarea class="input" id="blog-body" rows="8"
        placeholder="# Heading&#10;&#10;Write in **Markdown**…"></textarea>
      <div class="between" style="margin-top:12px;align-items:center">
        <b>Preview</b>
        <span>
          <button class="btn btn-sm" id="blog-preview-btn">Preview</button>
          <button class="btn btn-sm btn-primary" id="blog-submit">Submit for approval</button>
          <button class="btn btn-sm" onclick="document.getElementById('blog-modal').innerHTML=''">Close</button>
        </span>
      </div>
      <div id="blog-preview" class="prose" style="margin-top:10px"></div>
    </div></div>`;
  modal.querySelector("#blog-preview-btn").addEventListener("click", () => {
    const md = modal.querySelector("#blog-body").value;
    let html = md.replace(/</g, "&lt;");
    if (window.marked) html = marked.parse(md);
    if (window.DOMPurify) html = DOMPurify.sanitize(html);
    modal.querySelector("#blog-preview").innerHTML = html;
  });
  modal.querySelector("#blog-submit").addEventListener("click", () => {
    const title = modal.querySelector("#blog-title").value.trim();
    const body = modal.querySelector("#blog-body").value.trim();
    if (!title || !body) { if (window.toast) toast("Title and body are required"); return; }
    const drafts = window.__ictStore.get("ict-blog-drafts", []);
    drafts.push({ title, body, status: "pending", at: new Date().toISOString() });
    window.__ictStore.set("ict-blog-drafts", drafts);
    modal.innerHTML = "";
    if (window.toast) toast("Submitted — pending moderator approval");
  });
}, true);

// Equipment lending: request from inventory rows.
document.addEventListener("click", (e) => {
  const btn = e.target.closest('[data-demo-action="Request"], [data-demo-action="Borrow"]');
  if (!btn) return;
  e.preventDefault(); e.stopPropagation();
  const row = btn.closest("tr");
  const item = row ? row.children[1]?.textContent.trim() : "Equipment";
  const list = window.__ictStore.get("ict-lending", []);
  list.push({ item, status: "requested", at: new Date().toISOString() });
  window.__ictStore.set("ict-lending", list);
  btn.textContent = "Requested ✓";
  if (window.toast) toast("Lending request saved for " + item);
}, true);
document.addEventListener("DOMContentLoaded", () => {
  if (!location.pathname.includes("inventory")) return;
  document.querySelectorAll(".tbl tbody tr").forEach((row) => {
    const td = document.createElement("td");
    td.dataset.label = "Lend";
    td.innerHTML = '<button class="btn btn-sm" data-demo-action="Request">Request</button>';
    row.appendChild(td);
  });
});
