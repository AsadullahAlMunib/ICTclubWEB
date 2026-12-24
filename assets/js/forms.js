// Phase 4: working static forms + persisted settings.
// Submissions validate, then save to localStorage (try/catch) with a
// clear message; when the API is connected they POST instead.
(function () {
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  function saveSubmission(kind, form) {
    const data = {};
    form.querySelectorAll("input,select,textarea").forEach((el) => {
      const label = form.querySelector(`label[for="${el.id}"]`);
      data[label ? label.textContent.trim() : (el.name || el.id)] = el.value;
    });
    const interests = [...form.querySelectorAll(".interest-tag[aria-pressed='true']")]
      .map((t) => t.textContent.trim());
    if (interests.length) data.Interests = interests.join(", ");
    const list = store.get("ict-" + kind, []);
    list.push({ ...data, at: new Date().toISOString() });
    store.set("ict-" + kind, list);
    return data;
  }
  const kinds = [
    ["join.html", "applications", "Application saved on this device — a moderator reviews within 2–3 days once the system is live."],
    ["contact.html", "messages", "Message saved on this device."],
    ["forgot-password.html", "password-resets", "If an account exists for this email, a reset link will be sent once email is connected."],
  ];
  kinds.forEach(([page, kind, message]) => {
    if (!location.pathname.endsWith(page)) return;
    document.querySelectorAll("form").forEach((form) => {
      form.removeAttribute("onsubmit");
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!form.checkValidity()) { form.reportValidity(); return; }
        saveSubmission(kind, form);
        form.reset();
        form.querySelectorAll(".interest-tag").forEach((t) =>
          t.setAttribute("aria-pressed", "false"));
        if (window.toast) toast(message);
      });
    });
  });
  if (location.pathname.endsWith("register.html")) {
    document.querySelectorAll("form").forEach((form) => {
      form.removeAttribute("onsubmit");
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!form.checkValidity()) { form.reportValidity(); return; }
        const pw = form.querySelector('input[type="password"]');
        if (pw && pw.value.length < 8) {
          pw.setCustomValidity("Use at least 8 characters.");
          form.reportValidity();
          pw.setCustomValidity("");
          return;
        }
        saveSubmission("registrations", form);
        if (window.toast) toast("Account created as Guest — pending approval.");
        setTimeout(() => { location.href = "guest/index.html"; }, 700);
      });
    });
  }
  // selectable interest tags
  document.querySelectorAll(".interest-tag").forEach((tag) => {
    tag.addEventListener("click", () => {
      const on = tag.getAttribute("aria-pressed") === "true";
      tag.setAttribute("aria-pressed", String(!on));
    });
  });
  // persisted toggles (settings/profile/theme pages)
  document.querySelectorAll("[data-setting]").forEach((el) => {
    const key = "ict-setting:" + el.dataset.setting;
    const saved = store.get(key, null);
    if (saved !== null && el.type === "checkbox") el.checked = Boolean(saved);
    el.addEventListener("change", () => {
      store.set(key, el.type === "checkbox" ? el.checked : el.value);
      if (window.toast) toast("Setting saved on this device");
    });
  });
  // theme colour choice persists and applies
  document.querySelectorAll("[data-theme-colour]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const colour = btn.dataset.themeColour;
      document.documentElement.style.setProperty("--primary", colour);
      store.set("ict-primary-colour", colour);
      if (window.toast) toast("Colour saved on this device");
    });
  });
  const savedColour = store.get("ict-primary-colour", null);
  if (savedColour) document.documentElement.style.setProperty("--primary", savedColour);
})();
// (colour selects are handled below via data-colour-var)
(function () {
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  ["--primary", "--accent"].forEach((v) => {
    const saved = store.get("ict-colour:" + v);
    if (saved) document.documentElement.style.setProperty(v, saved);
  });
  document.querySelectorAll("[data-colour-var]").forEach((sel) => {
    const v = sel.dataset.colourVar;
    const saved = store.get("ict-colour:" + v);
    if (saved) sel.value = saved;
    sel.addEventListener("change", () => {
      document.documentElement.style.setProperty(v, sel.value);
      store.set("ict-colour:" + v, sel.value);
      if (window.toast) toast("Colour applied and saved on this device");
    });
  });
})();
