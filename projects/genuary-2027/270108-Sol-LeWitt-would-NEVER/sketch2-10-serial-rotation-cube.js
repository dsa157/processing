/**
 * Sketch 2-10: Serial Rotation of a Single Cube (120°/45°/15°)
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js rhythmic staccato grid of rotating wireframe cubes."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270810;            // Default: 20270810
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
  const COLS = 6;                   // Default: 6
  const ROWS = 6;                   // Default: 6
  const SPACING = 1.48;             // Default: 1.48
  const BASE_TICK_HZ = 1.8;         // Default: 1.8 (Solari split-flap ticks/sec)

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Drafting Carbon", bg: 0xF5F2EC, colors: [0x1F2421, 0xC83E37, 0x1D5B9B, 0xD99B26, 0x5C6B73] },
    { name: "Solari Steel",    bg: 0xECEEF0, colors: [0x264653, 0xE76F51, 0x2A9D8F, 0x3D5A80, 0xE9C46A] },
    { name: "Warm Linen",      bg: 0xF2EAE0, colors: [0x3D2E27, 0xB5482A, 0x2C5F6E, 0xD9A036, 0x6B8F71] },
    { name: "Swiss Cobalt",    bg: 0xEEF2F6, colors: [0x1D3557, 0x457B9D, 0xE63946, 0x2A324B, 0x8D99AE] },
    { name: "Ochre Modern",    bg: 0xF6F1E7, colors: [0x2D3142, 0x9B2226, 0x0A9396, 0xEE9B00, 0x005F73] },
    { name: "Archival Gray",   bg: 0xEAEAEA, colors: [0x1A1A1A, 0x3D3D3D, 0x616161, 0x858585, 0xA8A8A8] },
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
  const seedShift = Math.floor(rng() * 12);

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
  camera.position.set(0, 0, 14);

  const WALL_W = COLS * SPACING;
  const WALL_H = ROWS * SPACING;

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

  // Grid backdrop
  const gridMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.08 });
  if (SHOW_GRID) {
    const pts = [];
    for (let c = 0; c <= COLS; c++) {
      const x = -WALL_W / 2 + c * SPACING;
      pts.push(new THREE.Vector3(x, -WALL_H / 2, -2), new THREE.Vector3(x, WALL_H / 2, -2));
    }
    for (let r = 0; r <= ROWS; r++) {
      const y = -WALL_H / 2 + r * SPACING;
      pts.push(new THREE.Vector3(-WALL_W / 2, y, -2), new THREE.Vector3(WALL_W / 2, y, -2));
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
  }

  // Modular angle increments (15°, 45°, 120°)
  const stepAngles = [Math.PI / 12, Math.PI / 4, (Math.PI * 2) / 3];
  const cubeEdgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.86, 0.86, 0.86));
  const cubes = [];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const colorIdx = (r + c) % 4;
      const mat = new THREE.LineBasicMaterial({ color: PALETTES[PALETTE_INDEX].colors[colorIdx] });
      const lines = new THREE.LineSegments(cubeEdgeGeo, mat);
      const x = (c - (COLS - 1) / 2) * SPACING;
      const y = ((ROWS - 1) / 2 - r) * SPACING;
      lines.position.set(x, y, 0);
      scene.add(lines);

      cubes.push({
        lines, mat, r, c, colorIdx,
        incX: stepAngles[r % 3],
        incY: stepAngles[c % 3],
        incZ: stepAngles[(r + c) % 3] * 0.5,
        targetRx: 0, targetRy: 0, targetRz: 0,
        stepOffset: r + c + seedShift,
      });
    }
  }

  function applyPalette() {
    scene.background = new THREE.Color(getBg());
    const p = PALETTES[PALETTE_INDEX];
    for (const cb of cubes) cb.mat.color.setHex(p.colors[cb.colorIdx]);
    gridMat.color.setHex(INVERT_BG ? 0xFFFFFF : 0x000000);
  }
  applyPalette();

  // === POINTER MODULATES STEP FREQUENCY ===
  let freqScale = 1.0;
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    freqScale = 0.4 + nx * 2.4;
  });
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  // === ANIMATION ===
  let frameCount = 0;
  let tickAccum = 0;
  let tickCount = 0;
  let lastNow = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    frameCount++;

    tickAccum += dt * BASE_TICK_HZ * freqScale;
    if (tickAccum >= 1.0) {
      tickAccum -= 1.0;
      tickCount++;
      for (const cb of cubes) {
        // Staccato diagonal wave trigger
        if ((tickCount + cb.stepOffset) % 3 === 0) {
          cb.targetRx += cb.incX;
          cb.targetRy += cb.incY;
          cb.targetRz += cb.incZ;
        }
      }
    }

    for (const cb of cubes) {
      cb.lines.rotation.x += (cb.targetRx - cb.lines.rotation.x) * 0.28;
      cb.lines.rotation.y += (cb.targetRy - cb.lines.rotation.y) * 0.28;
      cb.lines.rotation.z += (cb.targetRz - cb.lines.rotation.z) * 0.28;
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
  infoTitle.textContent = "2-10 · Serial Rotation of a Single Cube (120°/45°/15°)";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js rhythmic staccato grid of rotating wireframe cubes.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "A wall of open wireframe cubes turns together in crisp, clicking ticks like a mechanical departure board. Each cube's position in the grid sets its own tilt and turn step, while dimmer back lines keep the overlaps clear. Move your pointer to speed up or slow down the ticking.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt's turning cube series was frozen in books and still wall grids. Before 2007, he couldn't make hundreds of cubes tick together in real time and speed up as you move your pointer.",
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
