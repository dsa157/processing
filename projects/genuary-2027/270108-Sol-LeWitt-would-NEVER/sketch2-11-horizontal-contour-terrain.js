/**
 * Sketch 2-11: Constraint Wildcard — Pure Horizontal Contour Terrain
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js topographic horizontal-line-only 3D wave terrain."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270811;            // Default: 20270811
  const MAX_WIDTH = 800;            // Default: 800
  const MAX_HEIGHT = 800;           // Default: 800
  const PADDING = 40;               // Default: 40
  const INVERT_BG = false;          // Default: false
  const MAX_FRAMES = 900;           // Default: 900
  const SAVE_FRAMES = false;        // Default: false
  const ANIMATION_SPEED = 30;       // Default: 30
  const RECORD_VIDEO = false;       // Default: false
  let PALETTE_INDEX = 0;            // Default: 0
  const SHOW_GRID = false;          // Default: false
  const LINE_COUNT = 80;            // Default: 80 parallel horizontal lines
  const SAMPLES_PER_LINE = 120;     // Default: 120
  const FIELD_SIZE = 7.4;           // Default: 7.4

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Drafting Ink",    bg: 0xF4F1EA, colors: [0x1F2421, 0x2B4C6F, 0xB5482A, 0x4A5759, 0x8D99AE] },
    { name: "Topographic Map", bg: 0xF2EFE6, colors: [0x264653, 0x2A9D8F, 0xE76F51, 0x3D5A80, 0xE9C46A] },
    { name: "Cobalt Survey",   bg: 0xEEF2F7, colors: [0x1D3557, 0x457B9D, 0xE63946, 0x2A324B, 0x5C6B73] },
    { name: "Warm Cartography",bg: 0xF5ECE0, colors: [0x3D2E27, 0x9B2226, 0x0A9396, 0xBB3E03, 0x6B8F71] },
    { name: "Slate Relief",    bg: 0xECEEF0, colors: [0x222629, 0x495057, 0xC83E37, 0x1D5B9B, 0x6C757D] },
    { name: "Archival Gray",   bg: 0xEAEAEA, colors: [0x1A1A1A, 0x3F3F3F, 0x666666, 0x8C8C8C, 0x333333] },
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
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 5.2, 9.6);
  camera.lookAt(0, -0.35, 0);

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
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  // 3 radial cosine wave centers
  const centers = [
    { x: -1.6 + rng() * 0.6, z: -1.2 + rng() * 0.6, freq: 2.3, amp: 0.52 },
    { x: 1.5 - rng() * 0.6,  z: 0.6 + rng() * 0.5,  freq: 3.1, amp: 0.44 },
    { x: (rng() - 0.5) * 1.4, z: 1.8 - rng() * 0.6, freq: 1.9, amp: 0.36 },
  ];

  // Build 80 horizontal line strips
  const lines = [];
  const baseMat = new THREE.LineBasicMaterial({ color: 0x1F2421, transparent: true, opacity: 0.92 });
  const accentMat = new THREE.LineBasicMaterial({ color: 0xB5482A, transparent: true, opacity: 0.85 });

  for (let i = 0; i < LINE_COUNT; i++) {
    const z = ((i / (LINE_COUNT - 1)) - 0.5) * FIELD_SIZE;
    const pos = new Float32Array(SAMPLES_PER_LINE * 3);
    for (let s = 0; s < SAMPLES_PER_LINE; s++) {
      const x = ((s / (SAMPLES_PER_LINE - 1)) - 0.5) * FIELD_SIZE;
      pos[s * 3] = x;
      pos[s * 3 + 1] = 0;
      pos[s * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = (i % 10 === 0) ? accentMat : baseMat;
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    lines.push({ line, geo, pos, z, idx: i });
  }

  function applyPalette() {
    scene.background = new THREE.Color(getBg());
    const p = PALETTES[PALETTE_INDEX];
    baseMat.color.setHex(p.colors[0]);
    accentMat.color.setHex(p.colors[2]);
  }
  applyPalette();

  // === POINTER DRAG SHIFTS WAVE CENTERS ===
  let isDragging = false, dragDist = 0;
  let lastX = 0, lastY = 0;
  let shiftX = 0, shiftZ = 0;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.target !== renderer.domElement) return;
    isDragging = true; dragDist = 0;
    lastX = e.clientX; lastY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    dragDist += Math.hypot(dx, dy);
    shiftX = Math.max(-2.5, Math.min(2.5, shiftX + dx * 0.01));
    shiftZ = Math.max(-2.5, Math.min(2.5, shiftZ + dy * 0.01));
  });
  window.addEventListener("pointerup", (e) => {
    if (isDragging && e.target === renderer.domElement && dragDist < 6) {
      PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
      applyPalette();
    }
    isDragging = false;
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

    for (let i = 0; i < LINE_COUNT; i++) {
      const ln = lines[i];
      const pos = ln.pos;
      const z = ln.z;
      for (let s = 0; s < SAMPLES_PER_LINE; s++) {
        const x = pos[s * 3];
        let y = 0;
        for (let k = 0; k < 3; k++) {
          const c = centers[k];
          const cx = c.x + shiftX * (k === 0 ? 1 : -0.5);
          const cz = c.z + shiftZ * (k === 1 ? 1 : -0.5);
          const d = Math.hypot(x - cx, z - cz);
          const env = Math.exp(-d * 0.16);
          y += Math.cos(d * c.freq - simTime * (1.2 + k * 0.35)) * c.amp * env;
        }
        pos[s * 3 + 1] = y;
      }
      ln.geo.attributes.position.needsUpdate = true;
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
  infoTitle.textContent = "2-11 · Constraint Wildcard: Pure Horizontal Contour Terrain";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js topographic horizontal-line-only 3D wave terrain.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "Eighty strictly horizontal ink lines rise and dip across pale paper to carve out rolling ripples like a map of invisible hills. Three overlapping wave centers keep the ridges gently shifting in space. Drag your pointer to move the wave centers around.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt's wavy wall bands stayed completely still once painted. Before 2007, he couldn't make 80 layered lines ripple in 3D like water and shift wherever you move your pointer.",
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
