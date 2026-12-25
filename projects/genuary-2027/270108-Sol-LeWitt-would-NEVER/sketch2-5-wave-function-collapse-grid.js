/**
 * Sketch 2-5: Wave Function Collapse Wall Grid
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D Wave Function Collapse geometric mural."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270805;            // Default: 20270805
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
  const COLS = 8;                   // Default: 8
  const ROWS = 8;                   // Default: 8
  const TILE_SIZE = 0.92;           // Default: 0.92
  const STEP_INTERVAL = 0.085;      // Default: 0.085 (staccato collapse beat)

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Relief Mural",    bg: 0xF3EFE8, colors: [0xD1342F, 0xE8B931, 0x1D5D9B, 0x222629, 0xFAF8F5] },
    { name: "Concrete Ochre",  bg: 0xEAE6DF, colors: [0xB5482A, 0x2C5F6E, 0xD9A036, 0x2D3142, 0xF7F5F0] },
    { name: "Modernist Primary", bg: 0xF6F6F2, colors: [0xE63946, 0xF4D35E, 0x1D3557, 0x457B9D, 0xFFFFFF] },
    { name: "Ceramic Teal",    bg: 0xEDF2F0, colors: [0x264653, 0x2A9D8F, 0xE76F51, 0xE9C46A, 0xF8F9F7] },
    { name: "Museum Slate",    bg: 0xEDEFF2, colors: [0x3D5A80, 0xEE6C4D, 0x98C1D9, 0x293241, 0xF4F6F8] },
    { name: "Archival Gray",   bg: 0xE8E8E8, colors: [0x1C1C1C, 0x525252, 0x878787, 0xBDBDBD, 0xF5F5F5] },
    { name: "Pure Monochrome", bg: 0xFFFFFF, colors: [0x000000, 0x000000, 0x000000, 0x000000, 0xFFFFFF] },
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
  camera.position.set(0, 0, 12);

  const GRID_W = COLS * TILE_SIZE;
  const GRID_H = ROWS * TILE_SIZE;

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
    const halfH = GRID_H * 0.57;
    const halfW = halfH * aspect;
    camera.left = -Math.max(halfW, GRID_W * 0.57);
    camera.right = Math.max(halfW, GRID_W * 0.57);
    camera.top = camera.right / aspect;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  // Subtle ambient + directional lighting for crisp flat relief depth
  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.45);
  dirLight.position.set(4, 6, 10);
  scene.add(dirLight);

  // === TILE DEFINITIONS (socket connectivity: [N, E, S, W]) ===
  const TILE_DEFS = [
    { name: "blank",    s: [0, 0, 0, 0], type: 0 },
    { name: "horiz",    s: [0, 1, 0, 1], type: 1 },
    { name: "vert",     s: [1, 0, 1, 0], type: 2 },
    { name: "arc_NE",   s: [1, 1, 0, 0], type: 3 },
    { name: "arc_SE",   s: [0, 1, 1, 0], type: 4 },
    { name: "arc_SW",   s: [0, 0, 1, 1], type: 5 },
    { name: "arc_NW",   s: [1, 0, 0, 1], type: 6 },
    { name: "cross",    s: [1, 1, 1, 1], type: 7 },
    { name: "tee_N",    s: [1, 1, 0, 1], type: 8 },
    { name: "tee_S",    s: [0, 1, 1, 1], type: 9 },
  ];

  // Build crisp 3D relief textures using CanvasTexture for each tile type
  function makeTileTexture(type, palette) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const hex = (n) => "#" + n.toString(16).padStart(6, "0");
    ctx.fillStyle = hex(palette.colors[4]);
    ctx.fillRect(0, 0, 128, 128);

    const primary = hex(palette.colors[type % 3]);
    const secondary = hex(palette.colors[3]);
    ctx.strokeStyle = primary;
    ctx.fillStyle = primary;
    ctx.lineWidth = 26;
    ctx.lineCap = "butt";

    if (type === 0) {
      // subtle diagonal hatch
      ctx.strokeStyle = secondary;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 4;
      for (let i = -128; i < 256; i += 24) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (type === 1) {
      ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(128, 64); ctx.stroke();
    } else if (type === 2) {
      ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 128); ctx.stroke();
    } else if (type === 3) { // NE
      ctx.beginPath(); ctx.arc(128, 0, 64, Math.PI * 0.5, Math.PI); ctx.stroke();
    } else if (type === 4) { // SE
      ctx.beginPath(); ctx.arc(128, 128, 64, Math.PI, Math.PI * 1.5); ctx.stroke();
    } else if (type === 5) { // SW
      ctx.beginPath(); ctx.arc(0, 128, 64, Math.PI * 1.5, Math.PI * 2); ctx.stroke();
    } else if (type === 6) { // NW
      ctx.beginPath(); ctx.arc(0, 0, 64, 0, Math.PI * 0.5); ctx.stroke();
    } else if (type === 7) { // cross
      ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(128, 64); ctx.stroke();
      ctx.strokeStyle = secondary;
      ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 128); ctx.stroke();
    } else if (type === 8) { // tee N
      ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(128, 64); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 64); ctx.stroke();
    } else if (type === 9) { // tee S
      ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(128, 64); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64, 128); ctx.stroke();
    }

    if (SHOW_GRID) {
      ctx.strokeStyle = secondary;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, 125, 125);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  let tileTextures = [];
  function rebuildTextures() {
    tileTextures.forEach(t => t.dispose());
    tileTextures = TILE_DEFS.map(d => makeTileTexture(d.type, PALETTES[PALETTE_INDEX]));
  }
  rebuildTextures();

  // === WFC STATE ===
  const cells = [];
  const boxGeo = new THREE.BoxGeometry(TILE_SIZE * 0.94, TILE_SIZE * 0.94, 0.24);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: tileTextures[0] });
      const mesh = new THREE.Mesh(boxGeo, mat);
      const x = (c - (COLS - 1) / 2) * TILE_SIZE;
      const y = ((ROWS - 1) / 2 - r) * TILE_SIZE;
      mesh.position.set(x, y, 0);
      scene.add(mesh);
      cells.push({
        r, c, idx: r * COLS + c,
        mesh, mat,
        options: TILE_DEFS.map((_, i) => i),
        collapsed: false,
        tile: 0,
        targetZ: -0.1,
      });
    }
  }

  function resetAll(seedIdx) {
    for (const cell of cells) {
      cell.options = TILE_DEFS.map((_, i) => i);
      cell.collapsed = false;
      cell.targetZ = -0.12;
      cell.mat.map = tileTextures[0];
      cell.mat.color.setHex(0xDDDDDD);
      cell.mat.needsUpdate = true;
    }
    if (seedIdx !== undefined && cells[seedIdx]) {
      collapseCell(cells[seedIdx]);
    }
  }

  function propagate(startCell) {
    const queue = [startCell];
    while (queue.length > 0) {
      const cur = queue.pop();
      const dirs = [
        { dr: -1, dc: 0, me: 0, opp: 2 }, // N
        { dr: 0, dc: 1, me: 1, opp: 3 },  // E
        { dr: 1, dc: 0, me: 2, opp: 0 },  // S
        { dr: 0, dc: -1, me: 3, opp: 1 }, // W
      ];
      for (const d of dirs) {
        const nr = cur.r + d.dr;
        const nc = cur.c + d.dc;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        const nb = cells[nr * COLS + nc];
        if (nb.collapsed) continue;
        const validSockets = new Set(cur.options.map(oi => TILE_DEFS[oi].s[d.me]));
        const filtered = nb.options.filter(oi => validSockets.has(TILE_DEFS[oi].s[d.opp]));
        if (filtered.length > 0 && filtered.length < nb.options.length) {
          nb.options = filtered;
          queue.push(nb);
        }
      }
    }
  }

  function collapseCell(cell) {
    const pick = cell.options[Math.floor(rng() * cell.options.length)] || 0;
    cell.options = [pick];
    cell.collapsed = true;
    cell.tile = pick;
    cell.mat.map = tileTextures[pick];
    cell.mat.color.setHex(0xFFFFFF);
    cell.mat.needsUpdate = true;
    cell.targetZ = (pick === 0 ? -0.05 : 0.08 + (pick % 3) * 0.05);
    propagate(cell);
  }

  function stepWFC() {
    const uncollapsed = cells.filter(c => !c.collapsed);
    if (uncollapsed.length === 0) return false;
    let minEnt = Infinity;
    for (const c of uncollapsed) minEnt = Math.min(minEnt, c.options.length);
    const candidates = uncollapsed.filter(c => c.options.length === minEnt);
    const chosen = candidates[Math.floor(rng() * candidates.length)];
    collapseCell(chosen);
    return true;
  }

  function applyPalette() {
    scene.background = new THREE.Color(getBg());
    rebuildTextures();
    for (const c of cells) {
      c.mat.map = tileTextures[c.collapsed ? c.tile : 0];
      c.mat.needsUpdate = true;
    }
  }
  applyPalette();
  resetAll(Math.floor((ROWS * COLS) / 2));

  // === CLICK INTERACTION ===
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const wx = camera.left + (nx * 0.5 + 0.5) * (camera.right - camera.left);
    const wy = camera.bottom + (ny * 0.5 + 0.5) * (camera.top - camera.bottom);
    const col = Math.floor((wx + GRID_W / 2) / TILE_SIZE);
    const row = Math.floor((GRID_H / 2 - wy) / TILE_SIZE);
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
    if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
      resetAll(row * COLS + col);
    }
  });

  // === ANIMATION ===
  let frameCount = 0;
  let accum = 0;
  let pauseTimer = 0;
  let lastNow = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    frameCount++;

    if (pauseTimer > 0) {
      pauseTimer -= dt;
      if (pauseTimer <= 0) resetAll(Math.floor(rng() * cells.length));
    } else {
      accum += dt;
      if (accum >= STEP_INTERVAL) {
        accum = 0;
        const ok = stepWFC();
        if (!ok) pauseTimer = 2.0;
      }
    }

    for (const c of cells) {
      c.mesh.position.z += (c.targetZ - c.mesh.position.z) * 0.22;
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
  infoTitle.textContent = "2-5 · Wave Function Collapse Wall Grid";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D Wave Function Collapse geometric mural.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "A grid of colorful geometric tiles—arcs, stripes, and hatches—assembles itself piece by piece like a puzzle until every neighbor matches. Once the pattern locks into place, it pauses and then reshuffles to solve a brand-new layout. Click any tile to start a reset wave from that spot.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "The puzzle-solving rule behind this grid wasn't invented until 2016, nine years after LeWitt died. A painted wall also could never erase and re-solve itself when you click.",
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
