/**
 * Sketch 2-1: Incomplete Open Cubes in 4D
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 4D tesseract incomplete open cubes permutation."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270801;            // Default: 20270801
  const MAX_WIDTH = 800;            // Default: 800
  const MAX_HEIGHT = 800;           // Default: 800
  const PADDING = 40;               // Default: 40
  const INVERT_BG = false;          // Default: false
  const MAX_FRAMES = 900;           // Default: 900
  const SAVE_FRAMES = false;        // Default: false
  const ANIMATION_SPEED = 30;       // Default: 30 (fps target)
  const RECORD_VIDEO = false;       // Default: false
  let PALETTE_INDEX = 0;            // Default: 0 (0..6)
  const SHOW_GRID = true;           // Default: true
  const LATTICE_COLS = 4;           // Default: 4
  const LATTICE_ROWS = 4;           // Default: 4
  const CUBE_SCALE = 0.72;          // Default: 0.72
  const CELL_SPACING = 2.55;        // Default: 2.55
  const ROT_XW_SPEED = 0.42;        // Default: 0.42
  const ROT_YW_SPEED = 0.29;        // Default: 0.29
  const PERSP_4D = 3.2;             // Default: 3.2

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Bauhaus Draft",      bg: 0xF4F1EA, colors: [0xD63230, 0xE8B931, 0x1D5B9B, 0x1F2421, 0x5C6B73] },
    { name: "Wall Drawing Slate", bg: 0xECEEF0, colors: [0x264653, 0x2A9D8F, 0xE76F51, 0xE9C46A, 0x3A506B] },
    { name: "Swiss Construct",    bg: 0xFAF6F0, colors: [0xC83E37, 0x1B3B6F, 0xD99B26, 0x2D3142, 0x4F772D] },
    { name: "Terracotta Studio",  bg: 0xF2EAE1, colors: [0xB5482A, 0x2C5F6E, 0xD9A036, 0x3D2E27, 0x6B8F71] },
    { name: "Cobalt Gouache",     bg: 0xEEF2F7, colors: [0x1D3557, 0x457B9D, 0xE63946, 0xF4A261, 0x2A324B] },
    { name: "Archival Grayscale", bg: 0xE8E8E8, colors: [0x1A1A1A, 0x424242, 0x6B6B6B, 0x949494, 0x303030] },
    { name: "Pure Monochrome",    bg: 0xFFFFFF, colors: [0x000000, 0x000000, 0x000000, 0x000000, 0x000000] },
  ];

  // === DETERMINISTIC PRNG (Mulberry32) ===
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

  function getActiveBg() {
    const p = PALETTES[PALETTE_INDEX];
    return INVERT_BG ? (0xFFFFFF - p.bg) : p.bg;
  }

  // === CANVAS & SIZING ===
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
  const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 100);
  camera.position.set(0, 0, 20);
  camera.lookAt(0, 0, 0);

  function computeSize() {
    const mobile = document.body.dataset.mobileView === "true" ||
                   localStorage.getItem("cc_mobile_view") === "true";
    if (mobile) return { w: 480, h: 800 };
    const availW = Math.max(240, window.innerWidth - PADDING * 2);
    const availH = Math.max(240, window.innerHeight - PADDING * 2);
    const size = Math.min(MAX_WIDTH, MAX_HEIGHT, availW, availH);
    return { w: Math.round(Math.min(MAX_WIDTH, availW, size)), h: Math.round(Math.min(MAX_HEIGHT, availH, size)) };
  }

  function resize() {
    const { w, h } = computeSize();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
    const aspect = w / h;
    const halfH = (LATTICE_ROWS * CELL_SPACING) * 0.54;
    const halfW = halfH * aspect;
    camera.left = -Math.max(halfW, LATTICE_COLS * CELL_SPACING * 0.52);
    camera.right = Math.max(halfW, LATTICE_COLS * CELL_SPACING * 0.52);
    camera.top = camera.right / aspect;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  // === TESSERACT GRAPH ===
  const verts4D = [];
  for (let i = 0; i < 16; i++) {
    verts4D.push([
      (i & 1) ? 1 : -1,
      (i & 2) ? 1 : -1,
      (i & 4) ? 1 : -1,
      (i & 8) ? 1 : -1,
    ]);
  }
  const allEdges = [];
  for (let i = 0; i < 16; i++) {
    for (let bit = 0; bit < 4; bit++) {
      const j = i | (1 << bit);
      if (j !== i) allEdges.push([i, j, bit]);
    }
  }

  function isConnectedAndSpans(edgeIndices) {
    const adj = Array.from({ length: 16 }, () => []);
    const activeVerts = new Set();
    let axesMask = 0;
    for (const ei of edgeIndices) {
      const [u, v, axis] = allEdges[ei];
      adj[u].push(v);
      adj[v].push(u);
      activeVerts.add(u);
      activeVerts.add(v);
      axesMask |= (1 << axis);
    }
    if (axesMask !== 15) return false;
    const start = activeVerts.values().next().value;
    const visited = new Set([start]);
    const stack = [start];
    while (stack.length) {
      const cur = stack.pop();
      for (const nxt of adj[cur]) {
        if (!visited.has(nxt)) { visited.add(nxt); stack.push(nxt); }
      }
    }
    return visited.size === activeVerts.size;
  }

  // Generate 16 distinct connected incomplete tesseract edge subsets
  const subsets = [];
  const targetEdgeCounts = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24];
  for (let s = 0; s < LATTICE_COLS * LATTICE_ROWS; s++) {
    const targetCount = targetEdgeCounts[s % targetEdgeCounts.length];
    let chosen = null;
    for (let attempt = 0; attempt < 200; attempt++) {
      const pool = Array.from({ length: 32 }, (_, i) => i);
      // Fisher-Yates shuffle with seeded rng
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      const cand = pool.slice(0, targetCount);
      if (isConnectedAndSpans(cand)) { chosen = cand; break; }
    }
    if (!chosen) chosen = allEdges.map((_, i) => i).slice(0, Math.max(8, targetCount));
    subsets.push(chosen);
  }

  // === CUSTOM 4D PROJECTION SHADER ===
  const vertShader = `
    attribute vec4 aPos4;
    attribute float aColorIdx;
    uniform float uAngleXW;
    uniform float uAngleYW;
    uniform float uAngleXZ;
    uniform float uScale;
    uniform float uPersp4D;
    uniform vec3 uColors[5];
    varying vec3 vColor;
    varying float vDepth4;

    void main() {
      vec4 p = aPos4;

      // XW rotation
      float cx = cos(uAngleXW), sx = sin(uAngleXW);
      float x1 = p.x * cx - p.w * sx;
      float w1 = p.x * sx + p.w * cx;
      p.x = x1; p.w = w1;

      // YW rotation
      float cy = cos(uAngleYW), sy = sin(uAngleYW);
      float y2 = p.y * cy - p.w * sy;
      float w2 = p.y * sy + p.w * cy;
      p.y = y2; p.w = w2;

      // XZ rotation
      float cz = cos(uAngleXZ), sz = sin(uAngleXZ);
      float x3 = p.x * cz - p.z * sz;
      float z3 = p.x * sz + p.z * cz;
      p.x = x3; p.z = z3;

      float wFactor = uPersp4D / (uPersp4D - p.w);
      vec3 p3 = p.xyz * wFactor * uScale;

      vDepth4 = clamp((p.w + 2.0) * 0.25, 0.0, 1.0);
      int idx = int(aColorIdx + 0.5);
      if (idx == 0) vColor = uColors[0];
      else if (idx == 1) vColor = uColors[1];
      else if (idx == 2) vColor = uColors[2];
      else if (idx == 3) vColor = uColors[3];
      else vColor = uColors[4];

      gl_Position = projectionMatrix * modelViewMatrix * vec4(p3, 1.0);
    }
  `;

  const fragShader = `
    uniform vec3 uBg;
    varying vec3 vColor;
    varying float vDepth4;
    void main() {
      float mixAmt = mix(0.28, 1.0, vDepth4);
      vec3 col = mix(uBg, vColor, mixAmt);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const sharedUniforms = {
    uAngleXW: { value: 0.5 },
    uAngleYW: { value: 0.3 },
    uAngleXZ: { value: 0.45 },
    uScale: { value: CUBE_SCALE },
    uPersp4D: { value: PERSP_4D },
    uBg: { value: new THREE.Color(getActiveBg()) },
    uColors: { value: PALETTES[PALETTE_INDEX].colors.map(c => new THREE.Color(c)) },
  };

  // Optional architectural grid
  const gridGroup = new THREE.Group();
  const gridMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12 });
  function buildGrid() {
    while (gridGroup.children.length) gridGroup.remove(gridGroup.children[0]);
    if (!SHOW_GRID) return;
    const w = LATTICE_COLS * CELL_SPACING;
    const h = LATTICE_ROWS * CELL_SPACING;
    const pts = [];
    for (let c = 0; c <= LATTICE_COLS; c++) {
      const x = -w / 2 + c * CELL_SPACING;
      pts.push(new THREE.Vector3(x, -h / 2, -2), new THREE.Vector3(x, h / 2, -2));
    }
    for (let r = 0; r <= LATTICE_ROWS; r++) {
      const y = -h / 2 + r * CELL_SPACING;
      pts.push(new THREE.Vector3(-w / 2, y, -2), new THREE.Vector3(w / 2, y, -2));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    gridGroup.add(new THREE.LineSegments(geo, gridMat));
  }
  buildGrid();
  scene.add(gridGroup);

  // Build 16 incomplete tesseract meshes as quads (line thickness encoding 4D depth) or LineSegments
  const cubeMeshes = [];
  for (let r = 0; r < LATTICE_ROWS; r++) {
    for (let c = 0; c < LATTICE_COLS; c++) {
      const idx = r * LATTICE_COLS + c;
      const subset = subsets[idx];
      const pos4 = [];
      const pos3 = [];
      const colIdx = [];
      for (const ei of subset) {
        const [u, v, axis] = allEdges[ei];
        const vu = verts4D[u];
        const vv = verts4D[v];
        pos4.push(vu[0], vu[1], vu[2], vu[3], vv[0], vv[1], vv[2], vv[3]);
        pos3.push(vu[0], vu[1], vu[2], vv[0], vv[1], vv[2]);
        colIdx.push(axis, axis);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos3, 3));
      geo.setAttribute("aPos4", new THREE.Float32BufferAttribute(pos4, 4));
      geo.setAttribute("aColorIdx", new THREE.Float32BufferAttribute(colIdx, 1));

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uAngleXW: sharedUniforms.uAngleXW,
          uAngleYW: sharedUniforms.uAngleYW,
          uAngleXZ: { value: 0.35 + (idx % 4) * 0.2 },
          uScale: sharedUniforms.uScale,
          uPersp4D: sharedUniforms.uPersp4D,
          uBg: sharedUniforms.uBg,
          uColors: sharedUniforms.uColors,
        },
        vertexShader: vertShader,
        fragmentShader: fragShader,
      });

      // Double-pass subtle offset lines to create crisp architectural thickness
      const grp = new THREE.Group();
      const lines = new THREE.LineSegments(geo, mat);
      const lines2 = new THREE.LineSegments(geo, mat);
      lines2.position.set(0.018, 0.018, 0);
      grp.add(lines, lines2);

      const x = (c - (LATTICE_COLS - 1) / 2) * CELL_SPACING;
      const y = ((LATTICE_ROWS - 1) / 2 - r) * CELL_SPACING;
      grp.position.set(x, y, 0);
      scene.add(grp);
      cubeMeshes.push({ grp, mat, phase: idx * 0.14 });
    }
  }

  function applyPalette() {
    const bg = getActiveBg();
    scene.background = new THREE.Color(bg);
    sharedUniforms.uBg.value.setHex(bg);
    const p = PALETTES[PALETTE_INDEX];
    for (let i = 0; i < 5; i++) {
      sharedUniforms.uColors.value[i].setHex(p.colors[i]);
    }
    gridMat.color.setHex(INVERT_BG ? 0xFFFFFF : 0x000000);
    gridMat.opacity = INVERT_BG ? 0.16 : 0.11;
  }
  applyPalette();

  // === POINTER INTERACTION ===
  let isDragging = false;
  let dragDist = 0;
  let lastX = 0, lastY = 0;
  let dragXW = 0, dragYW = 0;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.target !== renderer.domElement) return;
    isDragging = true;
    dragDist = 0;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    dragDist += Math.hypot(dx, dy);
    dragXW += dx * 0.008;
    dragYW += dy * 0.008;
  });
  window.addEventListener("pointerup", (e) => {
    if (isDragging && e.target === renderer.domElement && dragDist < 6) {
      PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
      applyPalette();
    }
    isDragging = false;
  });

  // === OPTIONAL VIDEO RECORDING ===
  let recorder = null;
  if (RECORD_VIDEO && typeof MediaRecorder !== "undefined" && renderer.domElement.captureStream) {
    const stream = renderer.domElement.captureStream(ANIMATION_SPEED);
    recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    const chunks = [];
    recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
    recorder.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
      const a = document.createElement("a");
      a.href = url; a.download = "sketch2-1-incomplete-open-cubes-4d.webm"; a.click();
    };
    recorder.start();
  }

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let simTime = 0;
  let lastNow = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) {
      if (recorder && recorder.state === "recording") recorder.stop();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    simTime += dt;
    frameCount++;

    sharedUniforms.uAngleXW.value = simTime * ROT_XW_SPEED + dragXW;
    sharedUniforms.uAngleYW.value = simTime * ROT_YW_SPEED + dragYW;

    for (let i = 0; i < cubeMeshes.length; i++) {
      cubeMeshes[i].mat.uniforms.uAngleXZ.value = 0.35 + simTime * 0.12 + cubeMeshes[i].phase;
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
  infoTitle.textContent = "2-1 · Incomplete Open Cubes in 4D";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 4D tesseract incomplete open cubes permutation.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "A neat grid of partial 4D cube frames rotates smoothly in space. Thick, bold colored edges mark the sides closest to you as familiar box shapes twist into shifting patterns. Drag your pointer to change the rotation angle.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt worked out all 122 3D open cubes by hand in 1974. Rotating a 4D cube smoothly on screen wasn't possible in his lifetime before 2007.",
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
