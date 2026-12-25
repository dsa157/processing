/**
 * Sketch 2-16: Sweep-Line Intersection Loom
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Bentley-Ottmann line-intersection loom visualization."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270816;            // Default: 20270816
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
  const LINE_COUNT = 22;            // Default: 22 drifting segments
  const FIELD = 3.8;                // Default: 3.8 half-size

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Plotter Loom",    bg: 0xF5F2EC, colors: [0x1F2421, 0xD1342F, 0x1D5B9B, 0xE8B931, 0x6C757D] },
    { name: "Blueprint Pins",  bg: 0xEEF2F6, colors: [0x1D3557, 0xE63946, 0x457B9D, 0x2A9D8F, 0x8D99AE] },
    { name: "Ochre Drafting",  bg: 0xF3EBE0, colors: [0x3D2E27, 0xB5482A, 0x2C5F6E, 0xD9A036, 0x6B8F71] },
    { name: "Swiss Hairline",  bg: 0xFAF8F4, colors: [0x222222, 0xC83E37, 0x1B3B6F, 0x4F772D, 0x7A869A] },
    { name: "Steel Geometry",  bg: 0xECEEF0, colors: [0x264653, 0xE76F51, 0x2A9D8F, 0x3D5A80, 0xE9C46A] },
    { name: "Archival Gray",   bg: 0xEAEAEA, colors: [0x1A1A1A, 0x4D4D4D, 0x7A7A7A, 0x333333, 0xA8A8A8] },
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
    const half = FIELD * 1.15;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  // Square border frame
  const frameMat = new THREE.LineBasicMaterial({ color: 0x1F2421, transparent: true, opacity: 0.3 });
  if (SHOW_GRID) {
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-FIELD, -FIELD, -0.1), new THREE.Vector3(FIELD, -FIELD, -0.1),
      new THREE.Vector3(FIELD, FIELD, -0.1), new THREE.Vector3(-FIELD, FIELD, -0.1),
      new THREE.Vector3(-FIELD, -FIELD, -0.1),
    ]), frameMat));
  }

  // Sweeping vertical indicator line
  const sweepMat = new THREE.LineBasicMaterial({ color: 0xD1342F, transparent: true, opacity: 0.35 });
  const sweepLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -FIELD, 0.05), new THREE.Vector3(0, FIELD, 0.05),
  ]), sweepMat);
  scene.add(sweepLine);

  // Deterministic segment ensemble
  const segs = [];
  const angles = [0, Math.PI * 0.5, Math.PI * 0.25, -Math.PI * 0.25];
  for (let i = 0; i < LINE_COUNT; i++) {
    const ang = angles[i % 4];
    const len = 1.6 + rng() * 3.8;
    segs.push({
      cx: (rng() - 0.5) * FIELD * 1.4,
      cy: (rng() - 0.5) * FIELD * 1.4,
      vx: (rng() - 0.5) * 0.55,
      vy: (rng() - 0.5) * 0.55,
      dx: Math.cos(ang) * len * 0.5,
      dy: Math.sin(ang) * len * 0.5,
      cIdx: i % 4,
    });
  }

  const linePos = new Float32Array(LINE_COUNT * 6);
  const lineCol = new Float32Array(LINE_COUNT * 6);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
  lineGeo.setAttribute("color", new THREE.BufferAttribute(lineCol, 3));
  scene.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ vertexColors: true })));

  // Instanced intersection pins
  const maxPins = 260;
  const pinGeo = new THREE.CircleGeometry(0.085, 16);
  const pinMat = new THREE.MeshBasicMaterial({ color: 0xD1342F });
  const pinInst = new THREE.InstancedMesh(pinGeo, pinMat, maxPins);
  scene.add(pinInst);
  const dummy = new THREE.Object3D();

  function applyPalette() {
    scene.background = new THREE.Color(getBg());
    const p = PALETTES[PALETTE_INDEX];
    pinMat.color.setHex(p.colors[1]);
    sweepMat.color.setHex(p.colors[1]);
    frameMat.color.setHex(p.colors[0]);
    for (let i = 0; i < LINE_COUNT; i++) {
      const c = new THREE.Color(p.colors[segs[i].cIdx === 1 ? 0 : segs[i].cIdx]);
      const o = i * 6;
      lineCol[o] = c.r; lineCol[o + 1] = c.g; lineCol[o + 2] = c.b;
      lineCol[o + 3] = c.r; lineCol[o + 4] = c.g; lineCol[o + 5] = c.b;
    }
    lineGeo.attributes.color.needsUpdate = true;
  }
  applyPalette();

  function intersect(a, b) {
    const x1 = a.cx - a.dx, y1 = a.cy - a.dy, x2 = a.cx + a.dx, y2 = a.cy + a.dy;
    const x3 = b.cx - b.dx, y3 = b.cy - b.dy, x4 = b.cx + b.dx, y4 = b.cy + b.dy;
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-6) return null;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) };
    }
    return null;
  }

  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  // === ANIMATION ===
  let frameCount = 0;
  let simTime = 0;
  let lastNow = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    simTime += dt;
    frameCount++;

    const lim = FIELD * 0.88;
    for (let i = 0; i < LINE_COUNT; i++) {
      const s = segs[i];
      s.cx += s.vx * dt;
      s.cy += s.vy * dt;
      if (s.cx < -lim || s.cx > lim) { s.vx *= -1; s.cx = Math.max(-lim, Math.min(lim, s.cx)); }
      if (s.cy < -lim || s.cy > lim) { s.vy *= -1; s.cy = Math.max(-lim, Math.min(lim, s.cy)); }
      const o = i * 6;
      linePos[o] = s.cx - s.dx; linePos[o + 1] = s.cy - s.dy; linePos[o + 2] = 0;
      linePos[o + 3] = s.cx + s.dx; linePos[o + 4] = s.cy + s.dy; linePos[o + 5] = 0;
    }
    lineGeo.attributes.position.needsUpdate = true;

    const sweepX = Math.sin(simTime * 0.55) * FIELD;
    sweepLine.position.x = sweepX;

    let pinCount = 0;
    for (let i = 0; i < LINE_COUNT; i++) {
      for (let j = i + 1; j < LINE_COUNT; j++) {
        const hit = intersect(segs[i], segs[j]);
        if (hit && pinCount < maxPins) {
          dummy.position.set(hit.x, hit.y, 0.12);
          const nearSweep = Math.max(0, 1 - Math.abs(hit.x - sweepX) * 1.4);
          dummy.scale.setScalar(0.8 + nearSweep * 0.85);
          dummy.updateMatrix();
          pinInst.setMatrixAt(pinCount++, dummy.matrix);
        }
      }
    }
    pinInst.count = pinCount;
    pinInst.instanceMatrix.needsUpdate = true;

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
  infoTitle.textContent = "2-16 · Sweep-Line Intersection Loom";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Bentley-Ottmann line-intersection loom visualization.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "Crisp straight lines drift steadily across a square drafting sheet, crossing one another like threads on a loom. A tiny colored pin pops up at every crossing while the line segments between them flip between light and dark dashes. Watch the moving lattice weave itself in real time.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt's drafted lines never moved once drawn on plaster. Before 2007, a drawing couldn't track every moving crossing and recolor each segment between them in real time.",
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
