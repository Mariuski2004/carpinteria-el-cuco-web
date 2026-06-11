(function () {
  "use strict";

  /* ─────────────────────────────────────────────
     HELPERS
  ───────────────────────────────────────────── */
  const $ = (sel, scope) => (scope || document).querySelector(sel);
  const $$ = (sel, scope) => Array.from((scope || document).querySelectorAll(sel));
  const escHTML = s => String(s == null ? "" : s)
    .replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const fineHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "]", e); }
  }

  /* ─────────────────────────────────────────────
     SPLASH
  ───────────────────────────────────────────── */
  function initSplash() {
    const splash = $("[data-splash]");
    if (!splash) return;
    const hide = () => splash.classList.add("is-out");
    if (document.readyState === "complete") {
      setTimeout(hide, 800);
    } else {
      window.addEventListener("load", () => setTimeout(hide, 500));
    }
    setTimeout(hide, 4000);
  }

  /* ─────────────────────────────────────────────
     NAV — compact on scroll + burger
  ───────────────────────────────────────────── */
  function initNav() {
    const nav = $("#nav");
    const burger = $(".nav-burger");
    const mobile = $("#nav-mobile");
    if (!nav) return;

    // Scroll compact
    let lastY = 0;
    const io = new IntersectionObserver(
      ([e]) => nav.classList.toggle("is-scrolled", !e.isIntersecting),
      { rootMargin: "-" + nav.offsetHeight + "px" }
    );
    // Use hero as sentinel
    const hero = $(".hero");
    if (hero) io.observe(hero);

    // Burger toggle
    if (burger && mobile) {
      burger.addEventListener("click", () => {
        const open = burger.classList.toggle("is-open");
        burger.setAttribute("aria-expanded", open);
        mobile.classList.toggle("is-open", open);
        mobile.setAttribute("aria-hidden", !open);
      });
    }

    // Close mobile on link click
    $$(".nav-mobile a").forEach(a => {
      a.addEventListener("click", () => {
        burger && burger.classList.remove("is-open");
        mobile && mobile.classList.remove("is-open");
        mobile && mobile.setAttribute("aria-hidden", "true");
      });
    });

    // Smooth anchor scrolling
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      const offset = nav.offsetHeight + 16;
      window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - offset, behavior: "smooth" });
    });
  }

  /* ─────────────────────────────────────────────
     SCROLL PROGRESS BAR
  ───────────────────────────────────────────── */
  function initScrollProgress() {
    const bar = $("[data-scroll-progress]");
    if (!bar) return;
    let raf = null;
    function update() {
      const max = document.documentElement.scrollHeight - innerHeight;
      const pct = max > 0 ? scrollY / max : 0;
      bar.style.transform = "scaleX(" + pct + ")";
      raf = null;
    }
    window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  }

  /* ─────────────────────────────────────────────
     REVEAL ON SCROLL
  ───────────────────────────────────────────── */
  function initReveals() {
    const els = $$("[data-reveal]");
    if (!els.length) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add("is-revealed");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -3% 0px" });
    els.forEach(el => io.observe(el));
    // Safety net: reveal anything still hidden above fold after 6s
    setTimeout(() => {
      $$("[data-reveal]:not(.is-revealed)").forEach(el => {
        if (el.getBoundingClientRect().top < innerHeight) el.classList.add("is-revealed");
      });
    }, 6000);
  }

  /* ─────────────────────────────────────────────
     CUSTOM CURSOR
  ───────────────────────────────────────────── */
  function initCursor() {
    const root = $("[data-cursor-root]");
    if (!root || !fineHover) return;
    document.documentElement.classList.add("has-cursor");
    const ring = root.querySelector(".cursor-ring");
    const dot = root.querySelector(".cursor-dot");
    let tx = 0, ty = 0, rx = 0, ry = 0, firstMove = false;

    window.addEventListener("mousemove", e => {
      tx = e.clientX; ty = e.clientY;
      if (dot) dot.style.transform = "translate3d(" + tx + "px," + ty + "px,0)";
      if (!firstMove) {
        firstMove = true;
        rx = tx; ry = ty;
        if (ring) ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
        root.classList.add("is-ready");
      }
    }, { passive: true });

    (function tick() {
      rx += (tx - rx) * 0.14;
      ry += (ty - ry) * 0.14;
      if (ring) ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      requestAnimationFrame(tick);
    })();

    const HOVER = "[data-magnetic],.prod-card,.proy-card,.btn,a[href]";
    document.addEventListener("mouseover", e => {
      if (e.target.closest(HOVER)) root.classList.add("is-interactive");
    });
    document.addEventListener("mouseout", e => {
      if (e.target.closest(HOVER) && !e.relatedTarget?.closest?.(HOVER))
        root.classList.remove("is-interactive");
    });
  }

  /* ─────────────────────────────────────────────
     MAGNETIC BUTTONS
  ───────────────────────────────────────────── */
  function initMagnetic() {
    if (!fineHover) return;
    $$("[data-magnetic]").forEach(el => {
      if (el.dataset.magneticBound) return;
      el.dataset.magneticBound = "1";
      const str = 0.3;
      const inner = document.createElement("span");
      inner.className = "magnetic-inner";
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
      el.classList.add("has-magnetic");
      let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
      el.addEventListener("mousemove", e => {
        const r = el.getBoundingClientRect();
        tx = ((e.clientX - r.left) - r.width / 2) * str;
        ty = ((e.clientY - r.top) - r.height / 2) * str;
        if (!raf) raf = requestAnimationFrame(loop);
      });
      el.addEventListener("mouseleave", () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
      function loop() {
        cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
        inner.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
        raf = (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) ? requestAnimationFrame(loop) : null;
      }
    });
  }

  /* ─────────────────────────────────────────────
     COUNT-UP NUMBERS
  ───────────────────────────────────────────── */
  function initCountUp() {
    const els = $$("[data-count-to]");
    if (!els.length) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const target = parseInt(e.target.dataset.countTo, 10);
        const suffix = target >= 1000 ? "+" : "+";
        const duration = 1500;
        const start = performance.now();
        function step(now) {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          const val = Math.round(eased * target);
          e.target.textContent = val >= 1000 ? (val / 1000).toFixed(0) + ".000" : val;
          if (t < 1) requestAnimationFrame(step);
          else e.target.textContent = (target >= 1000 ? "+1.000" : "+" + target);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    els.forEach(el => io.observe(el));
  }

  /* ─────────────────────────────────────────────
     CARD TILT 3D
  ───────────────────────────────────────────── */
  function initTilt() {
    if (!fineHover) return;
    $$("[data-tilt]").forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = "1";
      card.addEventListener("mousemove", e => {
        const r = card.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - 0.5) * 12;
        const y = ((e.clientY - r.top) / r.height - 0.5) * -12;
        card.style.transform = "perspective(800px) rotateY(" + x + "deg) rotateX(" + y + "deg) translateY(-6px)";
        card.style.transition = "transform .08s";
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
        card.style.transition = "transform .4s var(--ease-out), box-shadow .4s";
      });
    });
  }

  /* ─────────────────────────────────────────────
     PRODUCT TABS
  ───────────────────────────────────────────── */
  function initProductTabs() {
    const tabs = $$(".prod-tab");
    const cards = $$(".prod-card");
    if (!tabs.length) return;

    function applyTab(cat) {
      cards.forEach(card => {
        const show = cat === "all" || card.dataset.cat === cat;
        card.style.display = show ? "" : "none";
        if (show) {
          card.style.opacity = "0";
          card.style.transform = "translateY(16px)";
          requestAnimationFrame(() => {
            card.style.transition = "opacity .4s, transform .4s";
            card.style.opacity = "1";
            card.style.transform = "";
          });
        }
      });
    }

    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        tabs.forEach(t => t.classList.remove("is-active"));
        tab.classList.add("is-active");
        applyTab(tab.dataset.tab);
      });
    });

    // Apply initial filter based on active tab
    const initTab = tabs.find(t => t.classList.contains("is-active"));
    if (initTab) applyTab(initTab.dataset.tab);
  }

  /* ─────────────────────────────────────────────
     TESTIMONIALS SLIDER
  ───────────────────────────────────────────── */
  function initTestimonials() {
    const track = $("#test-track");
    const dotsWrap = $("#test-dots");
    const btnPrev = $("#test-prev");
    const btnNext = $("#test-next");
    if (!track) return;

    const cards = $$(".test-card", track);
    let current = 0;
    const total = cards.length;

    // Build dots
    if (dotsWrap) {
      cards.forEach((_, i) => {
        const d = document.createElement("button");
        d.className = "test-dot" + (i === 0 ? " is-active" : "");
        d.setAttribute("aria-label", "Ir al testimonio " + (i + 1));
        d.addEventListener("click", () => goTo(i));
        dotsWrap.appendChild(d);
      });
    }

    function goTo(idx) {
      current = (idx + total) % total;
      const card = cards[0];
      const cardW = card ? card.getBoundingClientRect().width + 24 : 0; // 24 = gap
      track.style.transform = "translateX(-" + (current * cardW) + "px)";
      $$(".test-dot", dotsWrap).forEach((d, i) =>
        d.classList.toggle("is-active", i === current)
      );
    }

    btnPrev && btnPrev.addEventListener("click", () => goTo(current - 1));
    btnNext && btnNext.addEventListener("click", () => goTo(current + 1));

    // Auto-play
    let timer = setInterval(() => goTo(current + 1), 5000);
    track.parentElement.addEventListener("mouseenter", () => clearInterval(timer));
    track.parentElement.addEventListener("mouseleave", () => {
      timer = setInterval(() => goTo(current + 1), 5000);
    });

    // Recalc on resize
    window.addEventListener("resize", () => goTo(current));
  }


  /* ─────────────────────────────────────────────
     TECH BARS ANIMATION
  ───────────────────────────────────────────── */
  function initTechBars() {
    const bars = $$("[data-bar-to]");
    if (!bars.length) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const pct = e.target.dataset.barTo + "%";
        e.target.style.setProperty("--bar-w", pct);
        e.target.classList.add("is-animated");
      });
    }, { threshold: 0.3 });
    bars.forEach(b => io.observe(b));
  }

  /* ─────────────────────────────────────────────
     BUDGET CALCULATOR
  ───────────────────────────────────────────── */
  function initCalculator() {
    const price = $("#calc-price");
    if (!price) return;
    const ids = ["calc-tipo","calc-ancho","calc-alto","calc-material","calc-aislamiento","calc-auto","calc-qty"];
    const els = {};
    ids.forEach(id => { els[id] = $("#" + id); });

    function calc() {
      const base = parseFloat(els["calc-tipo"]?.value) || 0;
      if (!base) { price.textContent = "—"; return; }
      const w = Math.max(60, parseFloat(els["calc-ancho"]?.value) || 90);
      const h = Math.max(150, parseFloat(els["calc-alto"]?.value) || 210);
      const mat = parseFloat(els["calc-material"]?.value) || 1;
      const ais = parseFloat(els["calc-aislamiento"]?.value) || 1;
      const auto = els["calc-auto"]?.checked ? 1.35 : 1;
      const qty = Math.max(1, parseInt(els["calc-qty"]?.value) || 1);
      const area = (w / 100) * (h / 100);
      const unit = base * area * mat * ais * auto;
      const total = unit * qty;
      // Animate price change
      price.style.opacity = "0.4";
      setTimeout(() => {
        price.textContent = total.toLocaleString("es-ES", { maximumFractionDigits: 0 });
        price.style.opacity = "1";
        price.style.transition = "opacity .3s";
      }, 100);
    }

    ids.forEach(id => {
      const el = els[id];
      if (!el) return;
      el.addEventListener("change", calc);
      el.addEventListener("input", calc);
    });
    calc();
  }

  /* ─────────────────────────────────────────────
     CONTACT FORM
  ───────────────────────────────────────────── */
  function initContactForm() {
    const form = $("#contacto-form");
    if (!form) return;
    const btn = $("#form-submit");
    const success = $("#form-success");

    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      btn && btn.classList.add("is-sending");
      setTimeout(() => {
        form.style.display = "none";
        success && (success.style.display = "flex");
      }, 900);
    });
  }

  /* ─────────────────────────────────────────────
     NEWSLETTER FORM
  ───────────────────────────────────────────── */
  function initNewsletter() {
    const form = $("#newsletter-form");
    if (!form) return;
    form.addEventListener("submit", e => {
      e.preventDefault();
      const input = form.querySelector("input");
      if (input) input.value = "";
      const btn = form.querySelector("button");
      if (btn) { btn.textContent = "✓"; btn.style.background = "#16a34a"; }
    });
  }

  /* ─────────────────────────────────────────────
     DRAGGABLE HORIZONTAL SCROLL (projects)
  ───────────────────────────────────────────── */
  function initDragScroll() {
    const el = $("[data-showcase]");
    if (!el) return;
    let isDown = false, startX = 0, scrollL = 0;
    el.addEventListener("mousedown", e => {
      isDown = true; startX = e.pageX - el.offsetLeft; scrollL = el.scrollLeft;
    });
    el.addEventListener("mouseleave", () => isDown = false);
    el.addEventListener("mouseup", () => isDown = false);
    el.addEventListener("mousemove", e => {
      if (!isDown) return;
      e.preventDefault();
      el.scrollLeft = scrollL - (e.pageX - el.offsetLeft - startX);
    });
  }

  /* ─────────────────────────────────────────────
     THREE.JS DOOR — Chrome metallic hero
  ───────────────────────────────────────────── */
  function initThreeHero() {
    const canvas = $("[data-canvas]");
    if (!canvas || typeof THREE === "undefined") return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();

    // ── Metallic background shader (screen-space brushed chrome) ──
    const bgMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0.0 } },
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;

        float h2(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float n2(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h2(i), h2(i+vec2(1,0)), f.x),
                     mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y);
        }
        float brushed(vec2 uv, float sc) { return n2(vec2(uv.x * sc, uv.y * 0.6)); }

        void main() {
          vec2 uv = vUv;

          float grain = brushed(uv, 120.0) * 0.50
                      + brushed(uv,  60.0) * 0.25
                      + brushed(uv, 240.0) * 0.15
                      + brushed(uv,  30.0) * 0.10;

          float bY   = uv.y - 0.5;
          float band1 = exp(-bY * bY * 40.0) * 0.6;
          float band2 = exp(-(uv.y - 0.72) * (uv.y - 0.72) * 80.0) * 0.3;

          float sweep = pow(clamp(sin(uv.x * 3.14159 * 1.5 - uTime * 0.12) * 0.5 + 0.5, 0.0, 1.0), 8.0);

          vec3 cDark   = vec3(0.04, 0.06, 0.11);
          vec3 cMid    = vec3(0.20, 0.26, 0.36);
          vec3 cChrome = vec3(0.58, 0.66, 0.78);
          vec3 cBlue   = vec3(0.05, 0.14, 0.42);
          vec3 cBright = vec3(0.82, 0.90, 0.98);

          vec3 col = mix(cDark, cMid, grain);
          float blueZ = smoothstep(0.55, 0.0, uv.y) * 0.65;
          col = mix(col, cBlue, blueZ * (1.0 - grain * 0.5));

          col += cChrome * band1 * 0.38;
          col += cBright * band2 * 0.28;
          col += cBright * sweep * 0.22 * (0.4 + grain * 0.6);

          vec2 vig = uv * 2.0 - 1.0;
          col *= 1.0 - clamp(dot(vig, vig) * 0.48, 0.0, 1.0);

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
    bgMesh.frustumCulled = false;
    bgMesh.renderOrder = -1;
    scene.add(bgMesh);

    const W = canvas.clientWidth || innerWidth;
    const H = canvas.clientHeight || innerHeight;
    const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
    camera.position.set(1.2, 0.4, 8);
    camera.lookAt(0, 0, 0);

    const onResize = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);
    onResize();

    // ── Lighting (key to chrome look) ──
    scene.add(new THREE.HemisphereLight(0x7788bb, 0x112233, 0.5));

    const key = new THREE.DirectionalLight(0xffffff, 5.0);
    key.position.set(5, 10, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x3b82f6, 2.2);
    fill.position.set(-8, 3, 4);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xb0c8e8, 1.6);
    rim.position.set(0, -4, -4);
    scene.add(rim);

    const bounce = new THREE.DirectionalLight(0x8899bb, 1.0);
    bounce.position.set(3, -6, 3);
    scene.add(bounce);

    const spot = new THREE.SpotLight(0xffffff, 6, 20, Math.PI / 7, 0.6);
    spot.position.set(2, 9, 4);
    spot.target.position.set(0, 0.5, 0);
    scene.add(spot);
    scene.add(spot.target);

    const ptBlue = new THREE.PointLight(0x3b82f6, 2.0, 7);
    ptBlue.position.set(1.8, 0, 2.5);
    scene.add(ptBlue);

    // ── Materials (chrome / metallic) ──
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xb0c0d0, metalness: 1.0, roughness: 0.07,
    });
    const chromeDarkMat = new THREE.MeshStandardMaterial({
      color: 0x5a6a7a, metalness: 0.95, roughness: 0.20,
    });
    const frameMatChr = new THREE.MeshStandardMaterial({
      color: 0x788898, metalness: 0.97, roughness: 0.14,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1a3050, metalness: 0.0, roughness: 0.02,
      transparent: true, opacity: 0.38,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6, metalness: 0.9, roughness: 0.06,
      emissive: 0x1d4ed8, emissiveIntensity: 0.55,
    });
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0xd8e8f0, metalness: 1.0, roughness: 0.03,
    });
    const kickMat = new THREE.MeshStandardMaterial({
      color: 0x3a4a5a, metalness: 0.98, roughness: 0.25,
    });

    // ── Door group ──
    const doorGroup = new THREE.Group();
    scene.add(doorGroup);

    const pivotGroup = new THREE.Group();
    pivotGroup.position.x = -1.0;
    doorGroup.add(pivotGroup);

    // Door leaf
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.0, 4.4, 0.08), chromeMat);
    door.position.x = 1.0;
    door.castShadow = true; door.receiveShadow = true;
    pivotGroup.add(door);

    // Glass vision panel
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.88, 0.04), glassMat);
    glass.position.set(1.0, 1.5, 0.065);
    pivotGroup.add(glass);

    // Glass panel border
    [
      [1.0, 1.97, 1.44, 0.042], [1.0, 1.03, 1.44, 0.042],
    ].forEach(([x, y, w, h]) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.055), frameMatChr);
      f.position.set(x, y, 0.072); pivotGroup.add(f);
    });
    [
      [0.28, 1.5, 0.042, 0.92], [1.72, 1.5, 0.042, 0.92],
    ].forEach(([x, y, w, h]) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.055), frameMatChr);
      f.position.set(x, y, 0.072); pivotGroup.add(f);
    });

    // Horizontal stiffeners / rails
    [0.78, -0.52, -1.82].forEach(y => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.048, 0.12), chromeDarkMat);
      r.position.set(1.0, y, 0.07); pivotGroup.add(r);
    });

    // Kick plate
    const kick = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.68, 0.1), kickMat);
    kick.position.set(1.0, -1.92, 0.06); pivotGroup.add(kick);

    // Vertical handle bar
    const handleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 1.1, 20), handleMat
    );
    handleBar.position.set(1.72, 0, 0.12); pivotGroup.add(handleBar);

    // Handle end caps
    [0.57, -0.57].forEach(y => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), handleMat);
      cap.position.set(1.72, y, 0.12); pivotGroup.add(cap);
    });

    // Handle mounting brackets
    [0.36, -0.36].forEach(y => {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.14), chromeDarkMat);
      br.position.set(1.72, y, 0.12); pivotGroup.add(br);
    });

    // Lock cylinder
    const lock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.055, 16), accentMat
    );
    lock.rotation.x = Math.PI / 2;
    lock.position.set(1.6, 0, 0.1); pivotGroup.add(lock);

    // Hinges (3x)
    [1.58, 0.0, -1.58].forEach(y => {
      const hg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.30, 0.17), accentMat);
      hg.position.set(0.07, y, 0.06); pivotGroup.add(hg);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.33, 8), handleMat);
      pin.position.set(0.07, y, 0.06); pivotGroup.add(pin);
    });

    // Right-edge accent strip (brand blue)
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 4.28, 0.018), accentMat);
    strip.position.set(1.97, 0, 0.045); pivotGroup.add(strip);

    // ── Frame ──
    [
      [0, 2.29, 2.40, 0.13, 0.30],
      [-1.27, 0, 0.13, 4.58, 0.30],
      [1.27, 0, 0.13, 4.58, 0.30],
      [0, -2.29, 2.40, 0.09, 0.30],
    ].forEach(([x, y, w, h, d]) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMatChr);
      f.position.set(x, y, 0); doorGroup.add(f);
    });

    // Frame inner accent reveals
    [[-1.18, 0], [1.18, 0]].forEach(([x, y]) => {
      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.022, 4.3, 0.038), accentMat);
      rev.position.set(x, y, 0.13); doorGroup.add(rev);
    });
    const revTop = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.022, 0.038), accentMat);
    revTop.position.set(0, 2.22, 0.13); doorGroup.add(revTop);

    // ── Floor ──
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 22),
      new THREE.MeshStandardMaterial({ color: 0x090c18, metalness: 0.25, roughness: 0.75 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.39;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // ── Scroll-driven animation ──
    let scrollFraction = 0;
    window.addEventListener("scroll", () => {
      const heroEl = $(".hero");
      if (!heroEl) return;
      scrollFraction = Math.min(scrollY / heroEl.offsetHeight, 1);
    }, { passive: true });

    // ── Render loop ──
    let t = 0;
    function animate() {
      requestAnimationFrame(animate);
      t += 0.007;
      const sf = scrollFraction;

      pivotGroup.rotation.y = -sf * (Math.PI / 2.0);
      doorGroup.position.y = Math.sin(t * 0.8) * 0.032;
      doorGroup.rotation.y = Math.sin(t * 0.28) * 0.055;
      camera.position.set(1.2 + sf * 0.5, 0.4 + sf * 0.8, 8 + sf * 3.5);
      camera.lookAt(0, 0.2 + sf * 0.2, 0);
      ptBlue.intensity = 1.8 + Math.sin(t * 1.1) * 0.4;
      bgMat.uniforms.uTime.value = t;

      renderer.render(scene, camera);
    }
    animate();
  }

  /* ─────────────────────────────────────────────
     NAV SCROLL SPY — highlight active section link
  ───────────────────────────────────────────── */
  function initNavSpy() {
    const navLinks = $$(".nav-link");
    if (!navLinks.length) return;

    const seen = new Set();
    const targets = navLinks
      .map(l => l.getAttribute("href"))
      .filter(h => {
        if (!h || !h.startsWith("#") || seen.has(h)) return false;
        seen.add(h);
        return true;
      })
      .map(id => ({ id, el: document.querySelector(id) }))
      .filter(({ el }) => el !== null);

    if (!targets.length) return;

    function update() {
      const threshold = window.scrollY + window.innerHeight * 0.25;
      let active = targets[0];
      targets.forEach(t => { if (t.el.offsetTop <= threshold) active = t; });
      const activeId = active.id;
      navLinks.forEach(l => l.classList.toggle("is-active", l.getAttribute("href") === activeId));
      $$(".nav-mobile a[href^='#']").forEach(l =>
        l.classList.toggle("is-active", l.getAttribute("href") === activeId)
      );
    }

    let raf = null;
    window.addEventListener("scroll", () => {
      if (!raf) raf = requestAnimationFrame(() => { update(); raf = null; });
    }, { passive: true });
    update();
  }

  /* ─────────────────────────────────────────────
     BOOT — run everything
  ───────────────────────────────────────────── */
  function boot() {
    safe(initSplash,        "splash");
    safe(initNav,           "nav");
    safe(initNavSpy,        "navspy");
    safe(initScrollProgress,"scrollprogress");
    safe(initReveals,       "reveals");
    safe(initCursor,        "cursor");
    safe(initMagnetic,      "magnetic");
    safe(initCountUp,       "countup");
    safe(initTilt,          "tilt");
    safe(initProductTabs,   "tabs");
    safe(initTestimonials,  "testimonials");
    safe(initTechBars,      "techbars");
    safe(initCalculator,    "calculator");
    safe(initContactForm,   "contactform");
    safe(initNewsletter,    "newsletter");
    safe(initDragScroll,    "dragscroll");
    safe(initThreeHero,     "three");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

})();
