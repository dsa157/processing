/**
 * Sketch 2-2: Wall Drawing #1180 (Live Infinite Execution)
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js autonomous drafting agents executing wall-drawing rules."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270802;            // Default: 20270802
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
  const BAY_COUNT = 12;             // Default: 12 (4x3 asymmetric grid)
  const LINES_PER_BAY = 24;         // Default: 24
  const DRAW_SPEED = 12.0;          // Default: 12.0 (lines per second)
  const HOLD_DURATION = 2.4;        // Default: 2.4 (seconds)

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Drafting Linen",    bg: 0xF5F2EB, colors: [0xD1342F, 0xE6B422, 0x1D5D9B, 0x222222, 0x5A6670] },
    { name: "Museum Chalk",      bg: 0xF0EEE9, colors: [0xC94C4C, 0x3E6B89, 0xD9A441, 0x2D3142, 0x6B8E78] },
    { name: "Sol Primary",       bg: 0xFAFAFA, colors: [0xE63946, 0xF4D35E, 0x1D3557, 0x457B9D, 0x1A1A1A] },
    { name: "Ochre Blueprint",   bg: 0xEFE8DC, colors: [0x9B2226, 0x0A9396, 0xEE9B00, 0x001219, 0xBB3E03] },
    { name: "Graphite Wash",     bg: 0xECEFF1, colors: [0x2B4C7E, 0xB85042, 0xA7BEAE, 0x263238, 0xD4A373] },
    { name: "Archival Gray",     bg: 0xE6E6E6, colors: [0x1C1C1C, 0x454545, 0x6E6E6E, 0x999999, 0x333333] },
    { name: "Pure Black White",  bg: 0xFFFFFF, colors: [0x000000, 0x000000, 0x000000, 0x000000, 0x000000] },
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

  const WALL_W = 8.4;
  const WALL_H = 8.4;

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
    const halfH = WALL_H * 0.56;
    const halfW = halfH * aspect;
    camera.left = -Math.max(halfW, WALL_W * 0.56);
    camera.right = Math.max(halfW, WALL_W * 0.56);
    camera.top = camera.right / aspect;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  // Asymmetric 4x3 bay coordinates
  const colWeights = [0.22, 0.28, 0.19, 0.31];
  const rowWeights = [0.34, 0.29, 0.37];
  const colEdges = [0];
  colWeights.forEach(w => colEdges.push(colEdges[colEdges.length - 1] + w));
  const rowEdges = [0];
  rowWeights.forEach(w => rowEdges.push(rowEdges[rowEdges.length - 1] + w));

  // Rule builders: vertical, horizontal, diag+, diag-, cross, chevron, arcs-as-chords, alternating
  const RULE_COUNT = 8;
  function generateBayGeometry(x, y, w, h, ruleIdx) {
    const pad = 0.08;
    const x0 = x + pad, y0 = y + pad, x1 = x + w - pad, y1 = y + h - pad;
    const bw = x1 - x0, bh = y1 - y0;
    const segs = [];
    const n = LINES_PER_BAY;

    if (ruleIdx === 0) { // Vertical parallels
      for (let i = 0; i < n; i++) {
        const px = x0 + (i / (n - 1)) * bw;
        segs.push(px, y0, 0, px, y1, 0, i % 3);
      }
    } else if (ruleIdx === 1) { // Horizontal parallels
      for (let i = 0; i < n; i++) {
        const py = y0 + (i / (n - 1)) * bh;
        segs.push(x0, py, 0, x1, py, 0, i % 3);
      }
    } else if (ruleIdx === 2) { // +45 diagonals
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const ax = x0 + t * (bw + bh);
        const sx = Math.min(x1, ax), sy = y0 + Math.max(0, ax - x1);
        const ex = Math.max(x0, ax - bh), ey = Math.min(y1, y0 + (ax - ex));
        if (Math.hypot(ex - sx, ey - sy) > 0.02) segs.push(sx, sy, 0, ex, ey, 0, 2);
      }
    } else if (ruleIdx === 3) { // -45 diagonals
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const ax = x0 + t * (bw + bh);
        const sx = Math.min(x1, ax), sy = y1 - Math.max(0, ax - x1);
        const ex = Math.max(x0, ax - bh), ey = Math.max(y0, y1 - (ax - ex));
        if (Math.hypot(ex - sx, ey - sy) > 0.02) segs.push(sx, sy, 0, ex, ey, 0, 0);
      }
    } else if (ruleIdx === 4) { // Cross-hatch V+H alternating
      const m = Math.floor(n / 2);
      for (let i = 0; i < m; i++) {
        const px = x0 + (i / (m - 1)) * bw;
        segs.push(px, y0, 0, px, y1, 0, 0);
        const py = y0 + (i / (m - 1)) * bh;
        segs.push(x0, py, 0, x1, py, 0, 1);
      }
    } else if (ruleIdx === 5) { // Corner fan rays
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const tx = t < 0.5 ? x1 : x1 - (t - 0.5) * 2 * bw;
        const ty = t < 0.5 ? y0 + t * 2 * bh : y1;
        segs.push(x0, y0, 0, tx, ty, 0, i % 2 === 0 ? 2 : 3);
      }
    } else if (ruleIdx === 6) { // Nested rectangle chords
      const m = Math.floor(n / 4);
      for (let i = 0; i < m; i++) {
        const d = (i / m) * Math.min(bw, bh) * 0.44;
        segs.push(x0 + d, y0 + d, 0, x1 - d, y0 + d, 0, 1);
        segs.push(x1 - d, y0 + d, 0, x1 - d, y1 - d, 0, 2);
        segs.push(x1 - d, y1 - d, 0, x0 + d, y1 - d, 0, 0);
        segs.push(x0 + d, y1 - d, 0, x0 + d, y0 + d, 0, 3);
      }
    } else { // Opposing quarter-arcs approximated by clean chords
      const steps = n;
      for (let i = 0; i < steps; i++) {
        const a0 = (i / steps) * (Math.PI * 0.5);
        const a1 = ((i + 1) / steps) * (Math.PI * 0.5);
        const r = Math.min(bw, bh) * (0.28 + 0.62 * ((i % 4) / 3));
        const px0 = x0 + Math.cos(a0) * r;
        const py0 = y0 + Math.sin(a0) * r;
        const px1 = x0 + Math.cos(a1) * r;
        const py1 = y0 + Math.sin(a1) * r;
        segs.push(Math.min(x1, px0), Math.min(y1, py0), 0, Math.min(x1, px1), Math.min(y1, py1), 0, i % 4);
      }
    }
    return segs;
  }

  const bays = [];
  const frameMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.06, side: THREE.DoubleSide });

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const x = -WALL_W / 2 + colEdges[c] * WALL_W;
      const y = WALL_H / 2 - rowEdges[r + 1] * WALL_H;
      const w = colWeights[c] * WALL_W;
      const h = rowWeights[r] * WALL_H;

      // Border frame
      const borderPts = [
        new THREE.Vector3(x, y, 0.02), new THREE.Vector3(x + w, y, 0.02),
        new THREE.Vector3(x + w, y + h, 0.02), new THREE.Vector3(x, y + h, 0.02),
        new THREE.Vector3(x, y, 0.02),
      ];
      const borderLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(borderPts), frameMat);
      if (SHOW_GRID) scene.add(borderLine);

      // Hover highlight plane
      const hlGeo = new THREE.PlaneGeometry(w, h);
      const hlMesh = new THREE.Mesh(hlGeo, highlightMat.clone());
      hlMesh.position.set(x + w / 2, y + h / 2, -0.05);
      hlMesh.visible = false;
      scene.add(hlMesh);

      // Drafter cursor
      const cursorGeo = new THREE.RingGeometry(0.055, 0.095, 16);
      const cursorMat = new THREE.MeshBasicMaterial({ color: 0xD1342F });
      const cursor = new THREE.Mesh(cursorGeo, cursorMat);
      cursor.position.set(x + w / 2, y + h / 2, 0.1);
      scene.add(cursor);

      // Line buffer for this bay
      const maxVerts = LINES_PER_BAY * 2 + 16;
      const posArr = new Float32Array(maxVerts * 3);
      const colArr = new Float32Array(maxVerts * 3);
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      lineGeo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
      lineGeo.setDrawRange(0, 0);
      const lineMat = new THREE.LineBasicMaterial({ vertexColors: true });
      const lineObj = new THREE.LineSegments(lineGeo, lineMat);
      scene.add(lineObj);

      const ruleIdx = Math.floor(rng() * RULE_COUNT);
      const bay = {
        idx, x, y, w, h, ruleIdx,
        segs: [],
        progress: rng() * 0.6,
        state: "drawing", // "drawing" | "holding" | "erasing"
        timer: 0,
        speedScale: 0.75 + rng() * 0.55,
        lineGeo, posArr, colArr, cursor, cursorMat, hlMesh,
      };
      rebuildBayRule(bay, ruleIdx);
      bays.push(bay);
    }
  }

  function rebuildBayRule(bay, ruleIdx) {
    bay.ruleIdx = ruleIdx % RULE_COUNT;
    bay.segs = generateBayGeometry(bay.x, bay.y, bay.w, bay.h, bay.ruleIdx);
    const totalSegs = bay.segs.length / 7;
    const p = PALETTES[PALETTE_INDEX];
    for (let i = 0; i < totalSegs; i++) {
      const o = i * 7;
      const vi = i * 6;
      bay.posArr[vi] = bay.segs[o];
      bay.posArr[vi + 1] = bay.segs[o + 1];
      bay.posArr[vi + 2] = bay.segs[o + 2];
      bay.posArr[vi + 3] = bay.segs[o + 3];
      bay.posArr[vi + 4] = bay.segs[o + 4];
      bay.posArr[vi + 5] = bay.segs[o + 5];
      const c = new THREE.Color(p.colors[bay.segs[o + 6] % p.colors.length]);
      bay.colArr[vi] = c.r; bay.colArr[vi + 1] = c.g; bay.colArr[vi + 2] = c.b;
      bay.colArr[vi + 3] = c.r; bay.colArr[vi + 4] = c.g; bay.colArr[vi + 5] = c.b;
    }
    bay.lineGeo.attributes.position.needsUpdate = true;
    bay.lineGeo.attributes.color.needsUpdate = true;
    bay.cursorMat.color.setHex(p.colors[bay.ruleIdx % p.colors.length]);
  }

  function applyPalette() {
    scene.background = new THREE.Color(getBg());
    frameMat.color.setHex(INVERT_BG ? 0xFFFFFF : 0x000000);
    for (const b of bays) {
      b.hlMesh.material.color.setHex(INVERT_BG ? 0xFFFFFF : 0x000000);
      rebuildBayRule(b, b.ruleIdx);
    }
  }
  applyPalette();

  // === POINTER INTERACTION (hover bay + click to step rule / cycle palette) ===
  let hoveredBay = null;
  function screenToWorld(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    return {
      wx: camera.left + (nx * 0.5 + 0.5) * (camera.right - camera.left),
      wy: camera.bottom + (ny * 0.5 + 0.5) * (camera.top - camera.bottom),
    };
  }

  renderer.domElement.addEventListener("pointermove", (e) => {
    const { wx, wy } = screenToWorld(e.clientX, e.clientY);
    hoveredBay = null;
    for (const b of bays) {
      const inside = wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h;
      b.hlMesh.visible = inside;
      if (inside) hoveredBay = b;
    }
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    hoveredBay = null;
    for (const b of bays) b.hlMesh.visible = false;
  });
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    if (hoveredBay) {
      hoveredBay.progress = 0;
      hoveredBay.state = "drawing";
      rebuildBayRule(hoveredBay, hoveredBay.ruleIdx + 1);
    }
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

    for (const b of bays) {
      const totalSegs = Math.max(1, b.segs.length / 7);
      if (b.state === "drawing") {
        b.progress += (dt * DRAW_SPEED * b.speedScale) / totalSegs;
        if (b.progress >= 1) {
          b.progress = 1;
          b.state = "holding";
          b.timer = HOLD_DURATION + (b.idx % 3) * 0.4;
        }
      } else if (b.state === "holding") {
        b.timer -= dt;
        if (b.timer <= 0) b.state = "erasing";
      } else {
        b.progress -= (dt * DRAW_SPEED * 1.4 * b.speedScale) / totalSegs;
        if (b.progress <= 0) {
          b.progress = 0;
          b.state = "drawing";
          rebuildBayRule(b, b.ruleIdx + 1 + Math.floor(rng() * 3));
        }
      }

      const drawnCount = Math.floor(b.progress * totalSegs);
      b.lineGeo.setDrawRange(0, drawnCount * 2);

      // Move drafter cursor to active tip
      if (drawnCount > 0 && drawnCount <= totalSegs) {
        const o = (drawnCount - 1) * 7;
        b.cursor.position.set(b.segs[o + 3], b.segs[o + 4], 0.1);
        b.cursor.visible = true;
      } else {
        b.cursor.visible = false;
      }
    }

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
  infoTitle.textContent = "2-2 · Wall Drawing #1180 (Live Infinite Execution)";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js autonomous drafting agents executing wall-drawing rules.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "Twelve wall panels fill themselves in as tiny automatic pens draw colored vertical, horizontal, and diagonal lines. Each panel slowly draws, clears, and tries a fresh line pattern on its own. Hover over a panel to see its rule number, and click it to jump to a new pattern.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "Wall Drawing #1180 took assistants weeks to draw ten thousand lines on a wall. Before 2007, LeWitt couldn't have a live computer redraw all ten thousand lines every second.",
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
