/* Minimal 3D Design System — shared Three.js scene manager (Phase 1).
   - Lazy-loads Three.js (local module build) only when a [data-3d]
     element exists on the page; pages without one pay nothing.
   - One WebGL context per page: all [data-3d] hosts share one renderer
     via scissor viewports on a single fixed canvas? Simpler and safer:
     each host gets its own small canvas but scenes share geometry/material
     caches; hosts are capped (hero + decor) so contexts stay <= 2.
   - Pauses when off-screen (IntersectionObserver) or tab hidden.
   - prefers-reduced-motion: renders one static frame, no loop.
   - Mobile: lower pixel ratio and fewer objects.
   - WebGL unavailable: leaves the CSS/SVG fallback in place.
   Usage: <div data-3d="hero|decor" aria-hidden="true"></div> */
(function () {
  const hosts = [...document.querySelectorAll("[data-3d]")];
  if (!hosts.length) return;
  const prefix = document.body.dataset.prefix || "";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = Math.min(screen.width, screen.height) < 640 || navigator.hardwareConcurrency <= 4;

  function webglOK() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) { return false; }
  }
  if (!webglOK()) { hosts.forEach(h => h.classList.add("three-fallback")); return; }

  import("./vendor/three.module.min.js").then((THREE) => {
    const dark = () => document.documentElement.dataset.theme === "dark";
    const palette = () => dark()
      ? { a: 0x818cf8, b: 0xa78bfa, c: 0xf472b6, light: 0xffffff, amb: 0.55 }
      : { a: 0x4f46e5, b: 0x7c3aed, c: 0xe11d63, light: 0xffffff, amb: 0.75 };

    // Shared geometry/material caches (reused across scenes).
    const geoCache = {}, matCache = {};
    const geo = (kind) => geoCache[kind] ||= {
      sphere: new THREE.SphereGeometry(0.55, mobile ? 20 : 32, mobile ? 14 : 24),
      torus: new THREE.TorusGeometry(0.62, 0.2, mobile ? 12 : 18, mobile ? 32 : 48),
      cube: new THREE.BoxGeometry(0.8, 0.8, 0.8),
      ring: new THREE.TorusGeometry(0.85, 0.045, 10, mobile ? 40 : 64),
      cone: new THREE.ConeGeometry(0.5, 0.95, mobile ? 20 : 32),
      ico: new THREE.IcosahedronGeometry(0.6, 0)
    }[kind];
    const mat = (color, rough) => {
      const key = color + ":" + rough;
      return matCache[key] ||= new THREE.MeshStandardMaterial({
        color, roughness: rough ?? 0.32, metalness: 0.08 });
    };

    const scenes = hosts.slice(0, 2).map((host) => {
      const kind = host.dataset.three || host.getAttribute("data-3d") || "decor";
      const renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      if (getComputedStyle(host).position === "static") host.style.position = "relative";
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
      camera.position.set(0, 0, 7.5);
      const amb = new THREE.AmbientLight(0xffffff, palette().amb);
      const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 6);
      const rim = new THREE.PointLight(palette().c, 12, 20); rim.position.set(-5, -2, 4);
      scene.add(amb, key, rim);

      const group = new THREE.Group(); scene.add(group);
      const P = palette();
      const layout = kind === "hero"
        ? [["torus", P.a, -1.9, 0.9, 0, 1.15], ["sphere", P.c, 2.0, 1.25, -0.6, 0.8],
           ["cube", P.b, 1.65, -1.15, 0.2, 0.9], ["ring", P.b, -0.2, -0.4, -1.2, 1.5],
           ["ico", P.a, -2.3, -1.3, -0.4, 0.75], ["cone", P.c, 0.4, 1.7, -1.6, 0.7],
           ["sphere", P.b, 2.6, 0.1, -1.8, 0.45]]
        : [["torus", P.a, 0.9, 0.55, 0, 0.8], ["sphere", P.c, -1.1, -0.5, -0.5, 0.55],
           ["ring", P.b, -0.1, 0.2, -1.0, 1.0]];
      const meshes = (mobile ? layout.slice(0, kind === "hero" ? 5 : 2) : layout).map(([g, c, x, y, z, s]) => {
        const m = new THREE.Mesh(geo(g), mat(c));
        m.position.set(x, y, z); m.scale.setScalar(s);
        m.userData = { baseY: y, phase: Math.random() * Math.PI * 2,
                       rs: 0.12 + Math.random() * 0.18 };
        group.add(m); return m;
      });

      let w = 2, h = 2, visible = true, raf = 0, mx = 0, my = 0, scroll = 0;
      const resize = () => {
        w = host.clientWidth || 2; h = host.clientHeight || 2;
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
        // Aspect-aware scale: keep objects modest on narrow screens.
        const s = Math.max(0.42, Math.min(1, camera.aspect / 1.9));
        group.scale.setScalar(s);
        group.position.x = camera.aspect > 1.1 ? 1.7 : 0;
      };
      resize();
      const ro = new ResizeObserver(resize); ro.observe(host);
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !reduced) loop(); else cancelAnimationFrame(raf);
      }, { threshold: 0.02 });
      io.observe(host);

      const onPointer = (e) => {
        mx = (e.clientX / innerWidth - 0.5) * 2;
        my = (e.clientY / innerHeight - 0.5) * 2;
      };
      const onScroll = () => { scroll = Math.min(1, scrollY / Math.max(1, innerHeight)); };
      if (kind === "hero" && !reduced && !mobile) {
        addEventListener("pointermove", onPointer, { passive: true });
        addEventListener("scroll", onScroll, { passive: true });
      }
      const clock = new THREE.Clock();
      function frame() {
        const t = clock.getElapsedTime();
        meshes.forEach((m) => {
          m.rotation.x = t * m.userData.rs;
          m.rotation.y = t * m.userData.rs * 1.3;
          m.position.y = m.userData.baseY + Math.sin(t * 0.7 + m.userData.phase) * 0.14;
        });
        group.rotation.y += ((mx * 0.22) - group.rotation.y) * 0.04;
        group.rotation.x += ((my * 0.14 + scroll * 0.25) - group.rotation.x) * 0.04;
        group.position.y = scroll * 0.5;
        renderer.render(scene, camera);
      }
      function loop() {
        cancelAnimationFrame(raf);
        const tick = () => { if (!visible || document.hidden) return; frame(); raf = requestAnimationFrame(tick); };
        raf = requestAnimationFrame(tick);
      }
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && visible && !reduced) loop();
      });
      // Theme switch: recolour materials + light intensity.
      const mo = new MutationObserver(() => {
        const p = palette(); amb.intensity = p.amb; rim.color.setHex(p.c);
        meshes.forEach((m, i) => { m.material = mat([p.a, p.c, p.b, p.b, p.a, p.c, p.b][i % 7]); });
        if (reduced) frame();
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      if (reduced) frame(); else loop();
      host.classList.add("three-ready");

      return { dispose() {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mo.disconnect();
        removeEventListener("pointermove", onPointer);
        removeEventListener("scroll", onScroll);
        renderer.dispose(); renderer.domElement.remove();
      } };
    });

    addEventListener("pagehide", () => {
      scenes.forEach(s => s.dispose());
      Object.values(geoCache).forEach(g => g.dispose());
      Object.values(matCache).forEach(m => m.dispose());
    }, { once: true });
  }).catch(() => hosts.forEach(h => h.classList.add("three-fallback")));
})();
