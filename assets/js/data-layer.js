// Data layer: one interface for club data.
// Today it resolves from the local seed (data/*.json via demo-data.js);
// when the API is connected, set window.CLUB_API_BASE and the same
// calls fetch from the backend, falling back to the seed on failure.
(function () {
  const base = window.CLUB_API_BASE || "";
  async function get(name, path) {
    if (base) {
      try {
        const res = await fetch(base + path, {
          headers: window.CLUB_TOKEN
            ? { authorization: "Bearer " + window.CLUB_TOKEN } : {},
        });
        if (res.ok) return await res.json();
      } catch (e) { /* fall through to seed */ }
    }
    return (window.DEMO || {})[name];
  }
  window.ClubData = {
    club: () => get("club", "/api/public/club"),
    events: () => get("events", "/api/public/events"),
    notices: () => get("notices", "/api/public/notices"),
    blog: () => get("blog", "/api/public/blog"),
    seed: () => window.DEMO || {},
  };
})();
