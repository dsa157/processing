/**
 * Sketch 2-4: Constraint Wildcard — Four Directions, Zero Diagonal Overlap
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D Moiré planes built from 4 line directions."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270804;            // Default: 20270804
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
  const LINE_FREQ = 26.0;           // Default: 26.0
  const LINE_THICKNESS = 0.24;      // Default: 0.24
  const PLANE_SPACING = 0.42;       // Default: 0.42

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Four Ink Wall",   bg: 0xF5F2EC, colors: [0x1F2421, 0xC83E37, 0x1D5B9B, 0xD9A441, 0x4A5759] },
    { name: "Op Art Indigo",   bg: 0xEEF1F6, colors: [0x1D3557, 0x457B9D, 0xE63946, 0x2A9D8F, 0x264653] },
    { name: "Warm Vermilion",  bg: 0xFAF6F0, colors: [0x222222, 0xB5482A, 0x3C6E71, 0xE0A458, 0x5C6B73] },
    { name: "Editorial Ochre", bg: 0xF0EADF, colors: [0x2D3142, 0x9B2226, 0x0A9396, 0xCA6702, 0x005F73] },
    { name: "Drafting Slate",  bg: 0xECEFF1, colors: [0x263238, 0x546E7A, 0xD84315, 0x1565C0, 0xF9A825] },
    { name: "Archival Gray",   bg: 0xEAEAEA, colors: [0x1A1A1A, 0x3D3D3D, 0x616161, 0x858585, 0x000000] },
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
  const seedPhase = rng() * Math.PI * 2;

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
  camera.position.set(0, 0, 10.5);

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

  // === FOUR-DIRECTION MOIRE SHADER ===
  const vertShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const fragShader = `
    uniform vec3 uColor;
    uniform float uFreq;
    uniform float uThick;
    uniform float uAngle;
    uniform float uOffset;
    varying vec2 vUv;

    void main() {
      vec2 p = vUv - 0.5;
      float c = cos(uAngle), s = sin(uAngle);
      float coord = (p.x * c - p.y * s) * uFreq + uOffset;
      float fw = fwidth(coord);
      float f = abs(fract(coord) - 0.5);
      float line = 1.0 - smoothstep(uThick * 0.5 - fw, uThick * 0.5 + fw, f);

      // Clean architectural square border
      float border = max(abs(p.x), abs(p.y));
      float frame = step(0.494, border);
      float alpha = clamp(max(line * 0.88, frame * 0.45), 0.0, 1.0);
      if (alpha < 0.02) discard;
      gl_FragColor = vec4(uColor, alpha);
    }
  `;

  const directions = [
    { angle: 0.0, freq: LINE_FREQ, ratio: 0.13 },
    { angle: Math.PI * 0.5, freq: LINE_FREQ * 1.02, ratio: -0.17 },
    { angle: Math.PI * 0.25, freq: LINE_FREQ * 0.97, ratio: 0.11 },
    { angle: -Math.PI * 0.25, freq: LINE_FREQ * 1.04, ratio: -0.19 },
  ];

  const group = new THREE.Group();
  scene.add(group);
  const planes = [];
  const planeGeo = new THREE.PlaneGeometry(5.2, 5.2);

  directions.forEach((d, idx) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(PALETTES[PALETTE_INDEX].colors[idx]) },
        uFreq: { value: d.freq },
        uThick: { value: LINE_THICKNESS },
        uAngle: { value: d.angle },
        uOffset: { value: seedPhase },
      },
      vertexShader: vertShader,
      fragmentShader: fragShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      extensions: { derivatives: true },
    });
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.z = (idx - 1.5) * PLANE_SPACING;
    group.add(mesh);
    planes.push({ mesh, mat, d });
  });

  function applyPalette() {
    scene.background = new THREE.Color(getBg());
    const p = PALETTES[PALETTE_INDEX];
    planes.forEach((pl, i) => {
      pl.mat.uniforms.uColor.value.setHex(p.colors[i]);
    });
  }
  applyPalette();

  // === POINTER TILT & CLICK ===
  let targetRotX = 0.08, targetRotY = -0.06;
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetRotY = nx * 0.55;
    targetRotX = ny * 0.45;
  });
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

    group.rotation.x += (targetRotX - group.rotation.x) * 0.08;
    group.rotation.y += (targetRotY - group.rotation.y) * 0.08;

    planes.forEach((pl, i) => {
      pl.mat.uniforms.uOffset.value = seedPhase + simTime * pl.d.ratio;
      pl.mesh.position.x = Math.sin(simTime * (0.29 + i * 0.07)) * 0.14;
      pl.mesh.position.y = Math.cos(simTime * (0.23 + i * 0.11)) * 0.14;
    });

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
  infoTitle.textContent = "2-4 · Constraint Wildcard: Four Directions, Zero Diagonal Overlap";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D Moiré planes built from 4 line directions.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "Four thin sheets of parallel lines—flat, upright, and slanted both ways—float stacked in front of each other. As the sheets gently slide, the overlapping stripes create shimmering ripple patterns out of nothing but straight lines. Tilt or move your pointer to shift the sheets and amplify the shimmer.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt drew his four line directions in still pencil on flat walls. Before 2007, he couldn't slide layered 3D grids past each other live to make shifting Moiré patterns.",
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
