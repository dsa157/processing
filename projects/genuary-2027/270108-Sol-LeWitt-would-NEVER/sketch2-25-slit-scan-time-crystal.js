/**
 * Sketch 2-25: Planar Slit-Scan Time-Crystal
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js extruded slit-scan timeline sculpture."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270825;            // Default: 20270825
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
  const SLICE_COUNT = 52;           // Default: 52 time-crystal slices along Z
  const SLICE_GAP = 0.11;           // Default: 0.11

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Crystal Draft",   bg: 0xF5F2EB, colors: [0x1D5B9B, 0xD1342F, 0xE8B931, 0x1F2421, 0x6C757D] },
    { name: "Chrono Slate",    bg: 0xECEFF1, colors: [0x264653, 0x2A9D8F, 0xE76F51, 0x1A2024, 0x8D99AE] },
    { name: "Ochre Timeline",  bg: 0xF3ECE2, colors: [0x2C5F6E, 0xB5482A, 0xD9A036, 0x3D2E27, 0x6B8F71] },
    { name: "Swiss Ribbon",    bg: 0xFAF7F2, colors: [0x1B3B6F, 0xC83E37, 0xF4D35E, 0x222222, 0x7A869A] },
    { name: "Cobalt Prism",    bg: 0xEEF2F7, colors: [0x1D3557, 0x457B9D, 0xE63946, 0x1D252C, 0xA8DADC] },
    { name: "Archival Gray",   bg: 0xEAEAEA, colors: [0x1A1A1A, 0x4D4D4D, 0x858585, 0x2B2B2B, 0xB3B3B3] },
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
  const startPhase = rng() * 6.28;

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
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(5.4, 3.2, 7.6);
  camera.lookAt(0, 0, 0);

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

  // Build ring-buffer of 52 stacked LeWitt geometric slices along Z
  const root = new THREE.Group();
  scene.add(root);

  const slices = [];
  const barPts = [];
  const sq = 1.5;
  // Orthogonal bar + diagonal + inner frame motif
  const motifs = [
    new THREE.Vector3(-sq, 0, 0), new THREE.Vector3(sq, 0, 0),
    new THREE.Vector3(0, -sq, 0), new THREE.Vector3(0, sq, 0),
    new THREE.Vector3(-sq * 0.7, -sq * 0.7, 0), new THREE.Vector3(sq * 0.7, sq * 0.7, 0),
  ];
  const baseGeo = new THREE.BufferGeometry().setFromPoints(motifs);

  const frameGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(3.2, 3.2));
  const frameMat = new THREE.LineBasicMaterial({ color: 0x1F2421, transparent: true, opacity: 0.14 });

  for (let i = 0; i < SLICE_COUNT; i++) {
    const t = i / (SLICE_COUNT - 1);
    const grp = new THREE.Group();
    grp.position.z = (t - 0.5) * SLICE_COUNT * SLICE_GAP;

    const colIdx = i % 3;
    const mat = new THREE.LineBasicMaterial({
      color: PALETTES[PALETTE_INDEX].colors[colIdx],
      transparent: true,
      opacity: 0.25 + 0.7 * (1.0 - t * 0.55),
    });
    const lineObj = new THREE.LineSegments(baseGeo, mat);
    grp.add(lineObj);

    if (SHOW_GRID && i % 8 === 0) {
      grp.add(new THREE.LineSegments(frameGeo, frameMat));
    }

    root.add(grp);
    slices.push({ grp, lineObj, mat, t, i, colIdx });
  }

  function applyPalette() {
    scene.background = new THREE.Color(getBg());
    const p = PALETTES[PALETTE_INDEX];
    frameMat.color.setHex(INVERT_BG ? 0xFFFFFF : p.colors[3]);
    for (const s of slices) s.mat.color.setHex(p.colors[s.colIdx]);
  }
  applyPalette();

  // === POINTER DRAG ORBITS & SCRUBS PHASE ===
  let isDragging = false, dragDist = 0;
  let lastX = 0, lastY = 0;
  let orbitY = 0.65, orbitX = 0.28;
  let phaseOffset = 0;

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
    orbitY += dx * 0.008;
    orbitX = Math.max(-1.0, Math.min(1.0, orbitX + dy * 0.008));
    phaseOffset += dx * 0.01;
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
  let simTime = startPhase;
  let lastNow = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    if (!isDragging) simTime += dt;
    frameCount++;

    for (const s of slices) {
      const histT = simTime + phaseOffset - s.t * 3.8;
      s.lineObj.rotation.z = Math.sin(histT * 0.65) * 1.2 + histT * 0.3;
      s.lineObj.scale.set(
        0.55 + 0.45 * Math.cos(histT * 0.9),
        0.55 + 0.45 * Math.sin(histT * 0.72),
        1
      );
      s.lineObj.position.x = Math.sin(histT * 0.48) * 0.35;
      s.lineObj.position.y = Math.cos(histT * 0.52) * 0.25;
    }

    root.rotation.y = orbitY + Math.sin(simTime * 0.16) * 0.28;
    root.rotation.x = orbitX;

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
  infoTitle.textContent = "2-25 · Planar Slit-Scan Time-Crystal";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js extruded slit-scan timeline sculpture.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "A simple moving 2D pattern of rotating bars and curved arcs leaves its recent past stacked behind it in depth, turning time into a solid 3D ribbon. Looking from the side lets you see dozens of past moments lined up all at once. Drag to orbit around the sculpture or scrub through its motion.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "A flat wall can only show one moment at a time. Before 2007, LeWitt couldn't stack recent frames of a moving drawing into a solid 3D sculpture you can spin around.",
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
