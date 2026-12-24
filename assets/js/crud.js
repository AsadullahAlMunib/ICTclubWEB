// Phase 4: generic CRUD for static tables.
// Search, filter, sort, pagination, bulk delete, CSV export and
// add/edit/view/delete/approve via modal. Rows persist in
// localStorage (try/catch) until the backend API is connected;
// then the same actions map to API calls.
(function () {
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- modal ----------
  let modal = document.getElementById("crud-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "crud-modal";
    modal.innerHTML = `<div class="crud-backdrop" hidden>
      <div class="crud-dialog card" role="dialog" aria-modal="true" aria-labelledby="crud-title">
        <div class="between" style="align-items:center">
          <h3 id="crud-title" style="margin:0"></h3>
          <button class="icon-btn" data-crud-close aria-label="Close">✕</button>
        </div>
        <div id="crud-body" style="margin-top:14px"></div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">
          <button class="btn" data-crud-close>Cancel</button>
          <button class="btn btn-primary" id="crud-save">Save</button>
        </div>
      </div></div>`;
    document.body.appendChild(modal);
  }
  const backdrop = modal.querySelector(".crud-backdrop");
  const titleEl = modal.querySelector("#crud-title");
  const bodyEl = modal.querySelector("#crud-body");
  const saveBtn = modal.querySelector("#crud-save");
  let onSave = null;
  function openModal(title, bodyHtml, saveLabel, handler) {
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    saveBtn.textContent = saveLabel || "Save";
    saveBtn.style.display = handler ? "" : "none";
    onSave = handler;
    backdrop.hidden = false;
    const first = bodyEl.querySelector("input,select,textarea") || saveBtn;
    if (first) first.focus();
  }
  function closeModal() { backdrop.hidden = true; onSave = null; }
  modal.addEventListener("click", (e) => {
    if (e.target === backdrop || e.target.closest("[data-crud-close]")) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) closeModal();
  });
  saveBtn.addEventListener("click", () => { if (onSave && onSave() !== false) closeModal(); });

  function formFields(headers, values) {
    return headers.map((h, i) => `
      <label class="lbl" for="crud-f-${i}">${esc(h)}</label>
      <input class="input" id="crud-f-${i}" value="${esc(values[i] || "")}">`).join("");
  }
  function readFields(count) {
    return Array.from({ length: count }, (_, i) =>
      document.getElementById("crud-f-" + i).value.trim());
  }

  // ---------- tables ----------
  document.querySelectorAll(".tbl").forEach((table, ti) => {
    const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    const actionIdx = heads.findIndex((h) => /action/i.test(h));
    const fields = heads.filter((h, i) => i !== actionIdx && h !== "");
    const key = "ict-crud:" + location.pathname + ":" + ti;
    const tbody = table.querySelector("tbody");
    if (!tbody) return;

    const saved = store.get(key);
    if (Array.isArray(saved) && saved.length) {
      tbody.innerHTML = saved.map((cells) => rowHtml(cells)).join("");
    }
    function rowHtml(cells) {
      const tds = heads.map((h, i) => {
        if (i === actionIdx) {
          return `<td data-label="${esc(h)}">
            <button class="btn btn-sm" data-demo-action="View">View</button>
            <button class="btn btn-sm" data-demo-action="Edit">Edit</button>
            <button class="btn btn-sm" data-demo-action="Delete">Delete</button></td>`;
        }
        const v = cells[fields.indexOf(h)] || "";
        return `<td data-label="${esc(h)}">${esc(v)}</td>`;
      }).join("");
      return `<tr>${tds}</tr>`;
    }
    function persist() {
      const rows = [...tbody.querySelectorAll("tr")].map((tr) =>
        fields.map((h) => {
          const cell = tr.children[heads.indexOf(h)];
          return cell ? cell.textContent.trim() : "";
        }));
      store.set(key, rows);
    }
    table._crud = { heads, fields, actionIdx, tbody, persist, rowHtml, key };

    // bulk select column
    const headRow = table.querySelector("thead tr");
    if (headRow && !headRow.querySelector(".crud-check-all")) {
      const th = document.createElement("th");
      th.innerHTML = '<input type="checkbox" class="crud-check-all" aria-label="Select all rows">';
      headRow.prepend(th);
      [...tbody.querySelectorAll("tr")].forEach((tr) => {
        const td = document.createElement("td");
        td.dataset.label = "Select";
        td.innerHTML = '<input type="checkbox" class="crud-check" aria-label="Select row">';
        tr.prepend(td);
      });
      th.querySelector("input").addEventListener("change", (e) => {
        tbody.querySelectorAll(".crud-check").forEach((c) => { c.checked = e.target.checked; });
        updateBulk();
      });
      tbody.addEventListener("change", updateBulk);
    }
    // toolbar: bulk delete + CSV export + pagination
    const wrap = table.closest(".table-wrap") || table;
    const bar = document.createElement("div");
    bar.className = "crud-bar";
    bar.innerHTML = `<button class="btn btn-sm" data-crud-bulk hidden>Delete selected</button>
      <span class="u-flex1"></span>
      <button class="btn btn-sm" data-crud-csv>Export CSV</button>
      <span class="crud-pages"></span>`;
    wrap.after(bar);
    const bulkBtn = bar.querySelector("[data-crud-bulk]");
    function updateBulk() {
      const n = tbody.querySelectorAll(".crud-check:checked").length;
      bulkBtn.hidden = n === 0;
      bulkBtn.textContent = `Delete selected (${n})`;
    }
    bulkBtn.addEventListener("click", () => {
      openModal("Delete selected rows?",
        "<p class='muted'>This removes the selected rows from this device.</p>",
        "Delete", () => {
          tbody.querySelectorAll(".crud-check:checked").forEach((c) => c.closest("tr").remove());
          persist(); paginate(); updateBulk();
          if (window.toast) toast("Rows deleted");
        });
    });
    bar.querySelector("[data-crud-csv]").addEventListener("click", () => {
      const lines = [fields.join(",")];
      tbody.querySelectorAll("tr").forEach((tr) => {
        lines.push(fields.map((h) => {
          const cell = tr.children[heads.indexOf(h) + 1];
          return '"' + (cell ? cell.textContent.trim().replace(/"/g, '""') : "") + '"';
        }).join(","));
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
      a.download = "ict-club-export.csv";
      a.click();
      URL.revokeObjectURL(a.href);
    });

    // search + filter (existing controls on the page)
    const search = document.querySelector('.filter-bar input[type="search"]')
      || document.querySelector('main input[type="search"]');
    const filter = document.querySelector(".filter-bar select");
    function applyFilter() {
      const q = search ? search.value.toLowerCase() : "";
      const f = filter ? filter.value.toLowerCase() : "all";
      [...tbody.querySelectorAll("tr")].forEach((tr) => {
        const text = tr.textContent.toLowerCase();
        tr.dataset.filtered = (text.includes(q) && (f === "all" || text.includes(f))) ? "" : "1";
      });
      paginate();
    }
    if (search) search.addEventListener("input", applyFilter);
    if (filter) filter.addEventListener("change", applyFilter);

    // sort by clicking headers
    [...table.querySelectorAll("thead th")].forEach((th, i) => {
      if (i === 0) return;
      th.style.cursor = "pointer";
      th.title = "Sort";
      th.addEventListener("click", () => {
        const dir = th.dataset.dir === "asc" ? -1 : 1;
        th.dataset.dir = dir === 1 ? "asc" : "desc";
        [...tbody.querySelectorAll("tr")]
          .sort((a, b) => dir * (a.children[i]?.textContent.trim() || "")
            .localeCompare(b.children[i]?.textContent.trim() || "", undefined, { numeric: true }))
          .forEach((tr) => tbody.appendChild(tr));
        paginate();
      });
    });

    // pagination: numbered pages, entries selector, showing range
    let page = 0, perPage = 10;
    const pagesEl = bar.querySelector(".crud-pages");
    function paginate() {
      const rows = [...tbody.querySelectorAll("tr")].filter((tr) => !tr.dataset.filtered);
      const total = Math.max(1, Math.ceil(rows.length / perPage));
      page = Math.max(0, Math.min(page, total - 1));
      [...tbody.querySelectorAll("tr")].forEach((tr) => { tr.style.display = "none"; });
      rows.slice(page * perPage, page * perPage + perPage).forEach((tr) => { tr.style.display = ""; });
      const from = rows.length ? page * perPage + 1 : 0;
      const to = Math.min(rows.length, page * perPage + perPage);
      let nums = "";
      for (let i = 0; i < total; i++) {
        if (total > 7 && i > 1 && i < total - 2 && Math.abs(i - page) > 1) { if (!nums.endsWith("…")) nums += "<span aria-hidden=\"true\">…</span>"; continue; }
        nums += `<button data-crud-page="${i}" ${i === page ? 'aria-current="page"' : ""} aria-label="Page ${i + 1}">${i + 1}</button>`;
      }
      pagesEl.innerHTML = `<span class="pager"><span class="showing">Showing ${from} to ${to} of ${rows.length} records</span>
        <label class="faint fs-125">Show <select data-crud-per aria-label="Entries per page">${[10,25,50].map(n=>`<option ${n===perPage?"selected":""}>${n}</option>`).join("")}</select></label>
        <button data-crud-prev ${page === 0 ? "disabled" : ""}>Prev</button>${nums}
        <button data-crud-next ${page >= total - 1 ? "disabled" : ""}>Next</button></span>`;
      pagesEl.querySelector("[data-crud-prev]").addEventListener("click", () => { page--; paginate(); });
      pagesEl.querySelector("[data-crud-next]").addEventListener("click", () => { page++; paginate(); });
      pagesEl.querySelectorAll("[data-crud-page]").forEach(b => b.addEventListener("click", () => { page = +b.dataset.crudPage; paginate(); }));
      pagesEl.querySelector("[data-crud-per]").addEventListener("change", (e) => { perPage = +e.target.value; page = 0; paginate(); });
    }
    table._crud.paginate = paginate;
    paginate();
  });

  // ---------- action buttons ----------
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-demo-action]");
    if (!btn) return;
    const action = btn.dataset.demoAction;
    const table = btn.closest("table") ||
      document.querySelector(".tbl");
    const ctx = table && table._crud;
    const tr = btn.closest("tr");

    if (/^(add|new|create|record|write|upload)/i.test(action) && ctx) {
      e.preventDefault(); e.stopPropagation();
      openModal(action, formFields(ctx.fields, []), "Add", () => {
        const values = readFields(ctx.fields.length);
        if (!values[0]) { if (window.toast) toast("First field is required"); return false; }
        ctx.tbody.insertAdjacentHTML("beforeend", ctx.rowHtml(values));
        const newRow = ctx.tbody.lastElementChild;
        const td = document.createElement("td");
        td.dataset.label = "Select";
        td.innerHTML = '<input type="checkbox" class="crud-check" aria-label="Select row">';
        newRow.prepend(td);
        ctx.persist(); ctx.paginate();
        if (window.toast) toast("Added and saved on this device");
      });
      return;
    }
    if (!tr || !ctx) return; // other buttons keep the toast from app.js
    const values = ctx.fields.map((h) => {
      const cell = tr.children[ctx.heads.indexOf(h) + 1];
      return cell ? cell.textContent.trim() : "";
    });
    if (action === "View" || action === "Open" || action === "Results") {
      e.preventDefault(); e.stopPropagation();
      openModal(values[0] || "Details",
        ctx.fields.map((h, i) =>
          `<div class="row-item"><span class="muted u-flex1">${esc(h)}</span><b>${esc(values[i])}</b></div>`).join(""),
        null, null);
    } else if (action === "Edit") {
      e.preventDefault(); e.stopPropagation();
      openModal("Edit — " + (values[0] || ""), formFields(ctx.fields, values), "Save", () => {
        const next = readFields(ctx.fields.length);
        ctx.fields.forEach((h, i) => {
          const cell = tr.children[ctx.heads.indexOf(h) + 1];
          if (cell) cell.textContent = next[i];
        });
        ctx.persist();
        if (window.toast) toast("Saved on this device");
      });
    } else if (action === "Delete") {
      e.preventDefault(); e.stopPropagation();
      openModal("Delete this row?",
        `<p class="muted">${esc(values[0] || "This row")} will be removed from this device.</p>`,
        "Delete", () => {
          tr.remove(); ctx.persist(); ctx.paginate();
          if (window.toast) toast("Deleted");
        });
    } else if (action === "Approve" || action === "Reject") {
      e.preventDefault(); e.stopPropagation();
      const status = action === "Approve" ? "Approved" : "Rejected";
      const badge = tr.querySelector(".badge");
      if (badge) {
        badge.textContent = status;
        badge.className = "badge " + (action === "Approve" ? "badge-success" : "badge-danger");
      }
      ctx.persist();
      if (window.toast) toast(status + " — saved on this device");
    } else if (/^(register|join|enroll|vote)/i.test(action)) {
      e.preventDefault(); e.stopPropagation();
      const done = btn.dataset.done === "1";
      btn.dataset.done = done ? "" : "1";
      btn.textContent = done ? action : (action === "Vote" ? "Voted ✓" : "Registered ✓");
      btn.classList.toggle("btn-primary", !done);
      if (window.toast) toast(done ? "Undone" : "Done — saved on this device");
    }
  }, true);
})();
