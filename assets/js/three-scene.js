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
      const meshes = [];
      const add = (mesh, floatAmp) => { mesh.userData = { baseY: mesh.position.y,
        phase: Math.random() * Math.PI * 2, rs: 0, floatAmp: floatAmp ?? 0.05 };
        group.add(mesh); meshes.push(mesh); return mesh; };
      const box = (w,h,d,color,rough) => new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat(color, rough ?? 0.4));

      if (kind === "hero") {
        // Stylized desktop computer setup (built-in geometries only).
        const setup = new THREE.Group(); group.add(setup);
        const darkBody = dark() ? 0x2a2750 : 0x1d1b33;
        // Monitor frame + screen with code-inspired canvas texture
        const monitor = box(2.5, 1.55, 0.09, darkBody, 0.35);
        monitor.position.set(0, 0.55, 0); setup.add(monitor);
        const cv = document.createElement("canvas"); cv.width = 512; cv.height = 300;
        const g = cv.getContext("2d");
        g.fillStyle = "#17142e"; g.fillRect(0,0,512,300);
        g.fillStyle = "#26224a"; g.fillRect(0,0,512,34);
        ["#e11d63","#f59e0b","#22c55e"].forEach((c,i)=>{ g.fillStyle=c;
          g.beginPath(); g.arc(22+i*24,17,6,0,7); g.fill(); });
        const cols = ["#818cf8","#f472b6","#a5b4fc","#e6e5fb","#7c3aed"];
        let seed = 7; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
        for (let row = 0; row < 11; row++) {
          let x = 26 + (row % 3) * 26;
          const segs = 2 + Math.floor(rnd() * 3);
          for (let sgm = 0; sgm < segs; sgm++) {
            const wdt = 34 + rnd() * 92;
            g.fillStyle = cols[Math.floor(rnd() * cols.length)];
            g.globalAlpha = 0.55 + rnd() * 0.45;
            g.beginPath(); g.roundRect(x, 56 + row * 21, wdt, 9, 4); g.fill();
            x += wdt + 14; if (x > 460) break;
          }
        }
        g.globalAlpha = 1;
        const screenTex = new THREE.CanvasTexture(cv);
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.32, 1.37),
          new THREE.MeshBasicMaterial({ map: screenTex }));
        screen.position.set(0, 0.55, 0.051); setup.add(screen);
        // Stand + base
        const neck = box(0.16, 0.5, 0.07, darkBody); neck.position.set(0, -0.42, -0.03); setup.add(neck);
        const base = box(0.95, 0.06, 0.42, darkBody); base.position.set(0, -0.68, 0.05); setup.add(base);
        // Keyboard with key rows
        const kb = new THREE.Group(); kb.position.set(-0.12, -0.82, 0.78); kb.rotation.x = -0.32;
        const kbBody = box(1.85, 0.07, 0.62, dark() ? 0x353166 : 0x2a2750, 0.45); kb.add(kbBody);
        const keyGeo = new THREE.BoxGeometry(0.105, 0.035, 0.09);
        const keyMat = mat(dark() ? 0x4a4580 : 0x55517e, 0.5);
        const accentMat = mat(P.c, 0.4);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) {
          const k = new THREE.Mesh(keyGeo, (r === 0 && c % 6 === 0) ? accentMat : keyMat);
          k.position.set(-0.8 + c * 0.133, 0.055, -0.21 + r * 0.135); kb.add(k);
        }
        setup.add(kb);
        // Mouse
        const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 18), mat(P.b, 0.3));
        mouse.scale.set(1, 0.55, 1.45); mouse.position.set(1.12, -0.8, 0.82); setup.add(mouse);
        const wheel = box(0.035, 0.03, 0.1, P.c); wheel.position.set(1.12, -0.71, 0.72); setup.add(wheel);
        // CPU tower with rose ring light
        const tower = box(0.62, 1.5, 1.05, darkBody, 0.35);
        tower.position.set(1.78, -0.05, -0.35); setup.add(tower);
        const ringLight = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 10, 40),
          new THREE.MeshBasicMaterial({ color: P.c }));
        ringLight.position.set(1.78, 0.28, 0.19); setup.add(ringLight);
        const strip = box(0.05, 0.9, 0.02, P.a); strip.position.set(1.52, -0.15, 0.19); setup.add(strip);
        setup.rotation.y = -0.42; setup.rotation.x = 0.06;
        add(setup, 0.06);
        // Two subtle floating accents
        const orb = new THREE.Mesh(geo("sphere"), mat(P.c)); orb.scale.setScalar(0.32);
        orb.position.set(-1.85, 1.35, -0.7); add(orb, 0.12);
        const ring2 = new THREE.Mesh(geo("ring"), mat(P.b)); ring2.scale.setScalar(0.55);
        ring2.position.set(2.35, 1.5, -1.1); ring2.userData.rs = 0.25; add(ring2, 0.1);
      } else {
        const layout = [["torus", P.a, 0.9, 0.55, 0, 0.8], ["sphere", P.c, -1.1, -0.5, -0.5, 0.55],
           ["ring", P.b, -0.1, 0.2, -1.0, 1.0]];
        (mobile ? layout.slice(0, 2) : layout).forEach(([g2, c, x, y, z, sc]) => {
          const m = new THREE.Mesh(geo(g2), mat(c));
          m.position.set(x, y, z); m.scale.setScalar(sc); m.userData.rs = 0.15;
          add(m, 0.12);
        });
      }

      let w = 2, h = 2, visible = true, raf = 0, mx = 0, my = 0, scroll = 0;
      const resize = () => {
        w = host.clientWidth || 2; h = host.clientHeight || 2;
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
        // Aspect-aware scale: keep objects modest on narrow screens.
        const s = Math.max(0.42, Math.min(1, camera.aspect / 1.9));
        group.scale.setScalar(s);
        group.position.x = camera.aspect > 1.1 ? 0.55 : 0;
        group.userData.baseY = camera.aspect > 1.1 ? -0.55 : -1.15; group.position.y = group.userData.baseY;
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
          if (m.userData.rs) { m.rotation.x = t * m.userData.rs; m.rotation.y = t * m.userData.rs * 1.3; }
          m.position.y = m.userData.baseY + Math.sin(t * 0.7 + m.userData.phase) * (m.userData.floatAmp || 0.1);
        });
        group.rotation.y += ((mx * 0.22) - group.rotation.y) * 0.04;
        group.rotation.x += ((my * 0.14 + scroll * 0.25) - group.rotation.x) * 0.04;
        group.position.y = (group.userData.baseY || 0) + scroll * 0.5;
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
        meshes.forEach((m, i) => { if (m.material && m.geometry) m.material = mat([p.a, p.c, p.b][i % 3]); });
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
