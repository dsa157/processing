/**
 * Sketch 2-8: Planar Dual Graph Subdivision
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Delaunay/Voronoi planar dual architectural blueprint."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270808;            // Default: 20270808
  const MAX_WIDTH = 800;            // Default: 800
  const MAX_HEIGHT = 800;           // Default: 800
  const PADDING = 40;               // Default: 40
  const INVERT_BG = false;          // Default: false
  const MAX_FRAMES = 900;           // Default: 900
  const SAVE_FRAMES = false;        // Default: false
  const ANIMATION_SPEED = 30;       // Default: 30
  const RECORD_VIDEO = false;       // Default: false
  let PALETTE_INDEX = 0;            // Default: 0
  const SHOW_GRID = true;           // Default: true
  const POINT_COUNT = 28;           // Default: 28
  const BOUNDS = 3.8;               // Default: 3.8

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Plotter Dual",    bg: 0xF5F3EE, colors: [0x2B4C6F, 0xD6402A, 0x1F2421, 0x8D99AE, 0xE6B422] },
    { name: "Blueprint Slate", bg: 0xEEF2F5, colors: [0x264653, 0xE76F51, 0x2A9D8F, 0x5C6B73, 0xE9C46A] },
    { name: "Swiss Editorial", bg: 0xFAF7F2, colors: [0x1B3B6F, 0xC83E37, 0x2D3142, 0x7A869A, 0xD9A441] },
    { name: "Warm Studio",     bg: 0xF2EBE1, colors: [0x3D405B, 0xB5482A, 0x2F3E46, 0x81B29A, 0xE07A5F] },
    { name: "Drafting Steel",  bg: 0xEDF0F2, colors: [0x355070, 0xB56576, 0x22223B, 0x6D597A, 0xEAAC8B] },
    { name: "Archival Gray",   bg: 0xEAEAEA, colors: [0x1E1E1E, 0x6E6E6E, 0x000000, 0x9E9E9E, 0x454545] },
    { name: "Pure Monochrome", bg: 0xFFFFFF, colors: [0x000000, 0x000000, 0x000000, 0x000000, 0x000000] },
  ];

  function createRNG(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = createRNG(SEED);

  function getBg() {
    return INVERT_BG ? (0xFFFFFF - PALETTES[PALETTE_INDEX].bg) : PALETTES[PALETTE_INDEX].bg;
  }

  // === SETUP ===
  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    const old = container.querySelector("canvas");
    if (old) container.removeChild(old);
  }
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 50);
  camera.position.set(0, 0, 10);

  function computeSize() {
    const mobile = document.body.dataset.mobileView === "true" ||
                   localStorage.getItem("cc_mobile_view") === "true";
    if (mobile) return { w: 480, h: 800 };
    const availW = Math.max(240, window.innerWidth - PADDING * 2);
    const availH = Math.max(240, window.innerHeight - PADDING * 2);
    const s = Math.min(MAX_WIDTH, MAX_HEIGHT, availW, availH);
    return { w: Math.round(s), h: Math.round(s) };
  }

  function resize() {
    const { w, h } = computeSize();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
    const aspect = w / h;
    const half = BOUNDS * 1.16;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  // Subtle architectural frame
  const frameMat = new THREE.LineBasicMaterial({ color: 0x1F2421, transparent: true, opacity: 0.25 });
  if (SHOW_GRID) {
    const b = BOUNDS;
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-b, -b, -0.2), new THREE.Vector3(b, -b, -0.2),
      new THREE.Vector3(b, b, -0.2), new THREE.Vector3(-b, b, -0.2),
      new THREE.Vector3(-b, -b, -0.2),
    ]), frameMat));
  }

  // Halton low-discrepancy sequence
  function halton(idx, base) {
    let f = 1, r = 0, i = idx;
    while (i > 0) {
      f /= base;
      r += f * (i % base);
      i = Math.floor(i / base);
    }
    return r;
  }

  const sites = [];
  for (let i = 1; i <= POINT_COUNT; i++) {
    const hx = (halton(i, 2) - 0.5) * BOUNDS * 1.8;
    const hy = (halton(i, 3) - 0.5) * BOUNDS * 1.8;
    sites.push({
      x: hx, y: hy,
      vx: (rng() - 0.5) * 0.48,
      vy: (rng() - 0.5) * 0.48,
      phase: rng() * Math.PI * 2,
    });
  }
  // Pointer live generator point
  const liveSite = { x: 0, y: 0, vx: 0, vy: 0, active: false };

  // Bowyer-Watson Delaunay triangulation + circumcenters for Voronoi dual
  function circumcircle(ax, ay, bx, by, cx, cy) {
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-8) return null;
    const a2 = ax * ax + ay * ay;
    const b2 = bx * bx + by * by;
    const c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
    const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    const r2 = (ux - ax) * (ux - ax) + (uy - ay) * (uy - ay);
    return { x: ux, y: uy, r2 };
  }

  function computeDelaunay(pts) {
    const M = BOUNDS * 10;
    const all = pts.slice();
    const s0 = all.length;
    all.push({ x: -M, y: -M }, { x: M, y: -M }, { x: 0, y: M });
    let tris = [{ a: s0, b: s0 + 1, c: s0 + 2 }];
    tris[0].cc = circumcircle(all[s0].x, all[s0].y, all[s0 + 1].x, all[s0 + 1].y, all[s0 + 2].x, all[s0 + 2].y);

    for (let i = 0; i < pts.length; i++) {
      const p = all[i];
      const bad = [];
      for (const t of tris) {
        if (!t.cc) continue;
        const dx = p.x - t.cc.x, dy = p.y - t.cc.y;
        if (dx * dx + dy * dy <= t.cc.r2) bad.push(t);
      }
      const edgeCount = new Map();
      const addEdge = (u, v) => {
        const k = u < v ? `${u}_${v}` : `${v}_${u}`;
        edgeCount.set(k, (edgeCount.get(k) || 0) + 1);
      };
      for (const t of bad) {
        addEdge(t.a, t.b); addEdge(t.b, t.c); addEdge(t.c, t.a);
      }
      const badSet = new Set(bad);
      tris = tris.filter(t => !badSet.has(t));
      for (const [k, cnt] of edgeCount.entries()) {
        if (cnt === 1) {
          const [u, v] = k.split("_").map(Number);
          const nt = { a: u, b: v, c: i };
          nt.cc = circumcircle(all[u].x, all[u].y, all[v].x, all[v].y, all[i].x, all[i].y);
          if (nt.cc) tris.push(nt);
        }
      }
    }
    return tris.filter(t => t.a < s0 && t.b < s0 && t.c < s0);
  }

  // Dynamic line buffers
  const maxDelaunaySegs = 220;
  const delArr = new Float32Array(maxDelaunaySegs * 6);
  const delGeo = new THREE.BufferGeometry();
  delGeo.setAttribute("position", new THREE.BufferAttribute(delArr, 3));
  const delMat = new THREE.LineBasicMaterial({ color: 0x2B4C6F, transparent: true, opacity: 0.85 });
  const delLines = new THREE.LineSegments(delGeo, delMat);
  scene.add(delLines);

  const vorArr = new Float32Array(maxDelaunaySegs * 6);
  const vorGeo = new THREE.BufferGeometry();
  vorGeo.setAttribute("position", new THREE.BufferAttribute(vorArr, 3));
  const vorMat = new THREE.LineBasicMaterial({ color: 0xD6402A, transparent: true, opacity: 0.9 });
  const vorLines = new THREE.LineSegments(vorGeo, vorMat);
  scene.add(vorLines);

  // Site nodes (instanced dots)
  const dotGeo = new THREE.CircleGeometry(0.065, 16);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0x1F2421 });
  const dotInst = new THREE.InstancedMesh(dotGeo, dotMat, POINT_COUNT + 1);
  scene.add(dotInst);
  const dummy = new THREE.Object3D();

  function applyPalette() {
    scene.background = new THREE.Color(getBg());
    const p = PALETTES[PALETTE_INDEX];
    delMat.color.setHex(p.colors[0]);
    vorMat.color.setHex(p.colors[1]);
    dotMat.color.setHex(p.colors[2]);
    frameMat.color.setHex(p.colors[2]);
  }
  applyPalette();

  // === POINTER INTERACTION ===
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    liveSite.x = camera.left + (nx * 0.5 + 0.5) * (camera.right - camera.left);
    liveSite.y = camera.bottom + (ny * 0.5 + 0.5) * (camera.top - camera.bottom);
    liveSite.active = true;
  });
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  // === ANIMATION ===
  let frameCount = 0;
  let lastNow = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    frameCount++;

    const lim = BOUNDS * 0.92;
    for (const s of sites) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.x < -lim || s.x > lim) { s.vx *= -1; s.x = Math.max(-lim, Math.min(lim, s.x)); }
      if (s.y < -lim || s.y > lim) { s.vy *= -1; s.y = Math.max(-lim, Math.min(lim, s.y)); }
    }

    const activePts = liveSite.active ? sites.concat([liveSite]) : sites;
    const tris = computeDelaunay(activePts);

    // Build primal edges (Delaunay) & dual edges (Voronoi between triangles sharing an edge)
    const edgeToTri = new Map();
    let di = 0, vi = 0;
    const seenEdges = new Set();

    const recordTriEdge = (u, v, triIdx) => {
      const k = u < v ? `${u}_${v}` : `${v}_${u}`;
      if (!seenEdges.has(k) && di + 6 < delArr.length) {
        seenEdges.add(k);
        delArr[di++] = activePts[u].x; delArr[di++] = activePts[u].y; delArr[di++] = 0;
        delArr[di++] = activePts[v].x; delArr[di++] = activePts[v].y; delArr[di++] = 0;
      }
      if (edgeToTri.has(k)) {
        const other = edgeToTri.get(k);
        const c1 = tris[triIdx].cc, c2 = tris[other].cc;
        if (c1 && c2 && vi + 6 < vorArr.length) {
          const clamp = (v) => Math.max(-BOUNDS * 1.1, Math.min(BOUNDS * 1.1, v));
          vorArr[vi++] = clamp(c1.x); vorArr[vi++] = clamp(c1.y); vorArr[vi++] = 0.05;
          vorArr[vi++] = clamp(c2.x); vorArr[vi++] = clamp(c2.y); vorArr[vi++] = 0.05;
        }
      } else {
        edgeToTri.set(k, triIdx);
      }
    };

    for (let ti = 0; ti < tris.length; ti++) {
      const t = tris[ti];
      recordTriEdge(t.a, t.b, ti);
      recordTriEdge(t.b, t.c, ti);
      recordTriEdge(t.c, t.a, ti);
    }

    delGeo.attributes.position.needsUpdate = true;
    delGeo.setDrawRange(0, di / 3);
    vorGeo.attributes.position.needsUpdate = true;
    vorGeo.setDrawRange(0, vi / 3);

    for (let i = 0; i < activePts.length; i++) {
      dummy.position.set(activePts[i].x, activePts[i].y, 0.12);
      dummy.scale.setScalar(i === sites.length ? 1.4 : 1.0);
      dummy.updateMatrix();
      dotInst.setMatrixAt(i, dummy.matrix);
    }
    dotInst.count = activePts.length;
    dotInst.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  // === INFO OVERLAY (toggled with I) ===
  if (container.id === "canvas-container") {
    container.style.position = "relative";
  }
  const oldInfoBtn = document.getElementById("cc-info-btn");
  if (oldInfoBtn) oldInfoBtn.remove();
  const oldInfoOverlay = document.getElementById("cc-info-overlay");
  if (oldInfoOverlay) oldInfoOverlay.remove();

  const infoBtn = document.createElement("button");
  infoBtn.id = "cc-info-btn";
  infoBtn.type = "button";
  infoBtn.textContent = "I · Info";
  infoBtn.style.cssText = [
    "position:absolute",
    "top:12px",
    "left:12px",
    "z-index:20",
    "background:rgba(15,16,18,0.72)",
    "color:#e8eaed",
    "border:1px solid rgba(255,255,255,0.18)",
    "border-radius:6px",
    "padding:5px 9px",
    "font:11px/1 ui-monospace,SFMono-Regular,Menlo,monospace",
    "letter-spacing:0.04em",
    "cursor:pointer",
    "backdrop-filter:blur(6px)",
  ].join(";");

  const infoOverlay = document.createElement("div");
  infoOverlay.id = "cc-info-overlay";
  infoOverlay.style.cssText = [
    "position:absolute",
    "top:44px",
    "left:12px",
    "z-index:21",
    "max-width:340px",
    "display:none",
    "flex-direction:column",
    "gap:8px",
    "background:rgba(15,16,18,0.88)",
    "color:#e8eaed",
    "border:1px solid rgba(255,255,255,0.18)",
    "border-radius:8px",
    "padding:12px 14px",
    "font:11px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace",
    "backdrop-filter:blur(10px)",
    "box-shadow:0 12px 30px rgba(0,0,0,0.45)",
  ].join(";");

  const infoTitle = document.createElement("div");
  infoTitle.textContent = "2-8 · Planar Dual Graph Subdivision";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Delaunay/Voronoi planar dual architectural blueprint.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "A cluster of points drifts gently across the frame, connected by two matching line webs at the same time—cool slate triangles and warm red cell borders. Every time a point moves, both webs instantly redraw themselves in sync. Move your pointer across the canvas to add your own live moving point.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt's geometric networks were fixed once drawn on a wall. Before 2007, a drawing couldn't instantly rebuild every triangle and cell border as the points—and your cursor—move.",
  };
  const lewittEl = document.createElement("div");
  lewittEl.style.cssText = "font-size:10.5px;color:#d6dce6;background:rgba(240,180,41,0.08);border-left:2px solid #f0b429;padding:6px 8px;border-radius:0 4px 4px 0;";
  const lewittLabel = document.createElement("span");
  lewittLabel.textContent = "Why Sol LeWitt couldn't yet: ";
  lewittLabel.style.cssText = "color:#f0b429;font-weight:600;";
  lewittEl.appendChild(lewittLabel);
  lewittEl.appendChild(document.createTextNode(meta.lewittNote));
  infoOverlay.appendChild(lewittEl);

  const infoFooter = document.createElement("div");
  infoFooter.textContent = "Press I to close · Click canvas to cycle palette";
  infoFooter.style.cssText = "font-size:10px;color:#8e96a4;border-top:1px solid rgba(255,255,255,0.12);padding-top:6px;margin-top:2px;";
  infoOverlay.appendChild(infoFooter);

  let infoOpen = false;
  function toggleInfo() {
    infoOpen = !infoOpen;
    infoOverlay.style.display = infoOpen ? "flex" : "none";
  }

  infoBtn.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  infoBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleInfo(); });
  infoOverlay.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  infoOverlay.addEventListener("click", (e) => { e.stopPropagation(); });

  window.addEventListener("keydown", (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "i" || e.key === "I") {
      e.preventDefault();
      toggleInfo();
    }
  });

  container.appendChild(infoBtn);
  container.appendChild(infoOverlay);
})();
