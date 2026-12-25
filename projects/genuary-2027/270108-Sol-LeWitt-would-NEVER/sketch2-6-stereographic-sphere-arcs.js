/**
 * Sketch 2-6: Stereographic Sphere of Arcs
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js stereographic projection of systematic wall arcs."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270806;            // Default: 20270806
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
  const ARC_COUNT = 12;             // Default: 12 per anchor
  const SPHERE_RADIUS = 2.15;       // Default: 2.15
  const MORPH_SPEED = 0.35;         // Default: 0.35

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Graphite Chalk",  bg: 0xF3F1EC, colors: [0x2B2D42, 0x4A5759, 0xB5482A, 0x2E5D82, 0x8D99AE] },
    { name: "Riemann Cobalt",  bg: 0xEEF2F6, colors: [0x1D3557, 0x457B9D, 0xD1495B, 0x264653, 0x6C757D] },
    { name: "Warm Parchment",  bg: 0xF2EAE0, colors: [0x3D2E27, 0x9B2226, 0x0A9396, 0xBB3E03, 0x5C6B73] },
    { name: "Architectural",   bg: 0xECEEEF, colors: [0x222222, 0x1D5B9B, 0xC83E37, 0xD99B26, 0x4A5568] },
    { name: "Drafting Sage",   bg: 0xEEF2EE, colors: [0x2F3E46, 0x52796F, 0xB5482A, 0x354F52, 0x84A98C] },
    { name: "Archival Gray",   bg: 0xEAEAEA, colors: [0x1A1A1A, 0x3E3E3E, 0x616161, 0x848484, 0x303030] },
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
  const seedTilt = (rng() - 0.5) * 0.2;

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
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 1.4, 8.2);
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

  // === STEREOGRAPHIC PROJECTION VERTEX SHADER ===
  const vertShader = `
    attribute float aColorIdx;
    uniform float uMorph;
    uniform float uRadius;
    uniform vec3 uColors[5];
    varying vec3 vColor;

    void main() {
      // Flat architectural plane coordinates (x, y)
      vec2 p = position.xy;
      vec3 flatPos = vec3(p.x, p.y, 0.0);

      // Inverse stereographic projection onto Riemann sphere
      float d2 = dot(p, p) / (uRadius * uRadius * 0.8);
      vec3 spherePos = vec3(
        2.0 * p.x / (1.0 + d2),
        2.0 * p.y / (1.0 + d2),
        uRadius * (1.0 - d2) / (1.0 + d2)
      );

      vec3 morphed = mix(flatPos, spherePos, uMorph);

      int idx = int(aColorIdx + 0.5);
      if (idx == 0) vColor = uColors[0];
      else if (idx == 1) vColor = uColors[1];
      else if (idx == 2) vColor = uColors[2];
      else if (idx == 3) vColor = uColors[3];
      else vColor = uColors[4];

      gl_Position = projectionMatrix * modelViewMatrix * vec4(morphed, 1.0);
    }
  `;
  const fragShader = `
    varying vec3 vColor;
    void main() {
      gl_FragColor = vec4(vColor, 0.92);
    }
  `;

  // Generate LeWitt's "arcs from corners and midpoints"
  const positions = [];
  const colorIndices = [];
  const half = 2.6;
  const anchors = [
    [-half, -half, 0], [half, -half, 1], [half, half, 2], [-half, half, 3],
    [0, -half, 0], [half, 0, 1], [0, half, 2], [-half, 0, 3],
  ];

  function addArc(cx, cy, r, a0, a1, segs, cIdx) {
    for (let i = 0; i < segs; i++) {
      const t0 = a0 + (i / segs) * (a1 - a0);
      const t1 = a0 + ((i + 1) / segs) * (a1 - a0);
      const x0 = cx + Math.cos(t0) * r;
      const y0 = cy + Math.sin(t0) * r;
      const x1 = cx + Math.cos(t1) * r;
      const y1 = cy + Math.sin(t1) * r;
      if (Math.abs(x0) <= half + 0.05 && Math.abs(y0) <= half + 0.05 &&
          Math.abs(x1) <= half + 0.05 && Math.abs(y1) <= half + 0.05) {
        positions.push(x0, y0, 0, x1, y1, 0);
        colorIndices.push(cIdx, cIdx);
      }
    }
  }

  for (const [ax, ay, cIdx] of anchors) {
    for (let k = 1; k <= ARC_COUNT; k++) {
      const r = (k / ARC_COUNT) * (half * 2.15);
      addArc(ax, ay, r, 0, Math.PI * 2, 96, cIdx);
    }
  }

  if (SHOW_GRID) {
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const v = -half + (i / steps) * (half * 2);
      positions.push(-half, v, 0, half, v, 0);
      colorIndices.push(4, 4);
      positions.push(v, -half, 0, v, half, 0);
      colorIndices.push(4, 4);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("aColorIdx", new THREE.Float32BufferAttribute(colorIndices, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uMorph: { value: 0.5 },
      uRadius: { value: SPHERE_RADIUS },
      uColors: { value: PALETTES[PALETTE_INDEX].colors.map(c => new THREE.Color(c)) },
    },
    vertexShader: vertShader,
    fragmentShader: fragShader,
    transparent: true,
  });

  const group = new THREE.Group();
  group.add(new THREE.LineSegments(geo, mat));
  scene.add(group);

  function applyPalette() {
    scene.background = new THREE.Color(getBg());
    const p = PALETTES[PALETTE_INDEX];
    for (let i = 0; i < 5; i++) mat.uniforms.uColors.value[i].setHex(p.colors[i]);
  }
  applyPalette();

  // === POINTER ORBIT & CLICK ===
  let isDragging = false, dragDist = 0;
  let lastX = 0, lastY = 0;
  let orbitY = 0, orbitX = 0.25 + seedTilt;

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
    orbitX = Math.max(-1.2, Math.min(1.2, orbitX + dy * 0.008));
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

    const m = 0.5 - 0.5 * Math.cos(simTime * MORPH_SPEED);
    mat.uniforms.uMorph.value = m;
    group.rotation.y = orbitY + simTime * 0.14;
    group.rotation.x = orbitX + Math.sin(simTime * 0.2) * 0.12;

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
  infoTitle.textContent = "2-6 · Stereographic Sphere of Arcs";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js stereographic projection of systematic wall arcs.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "A crisp drawing of compass arcs from corners and edges smoothly peels up from a flat sheet into a 3D sphere, then unfolds flat again. Every graphite line stays sharp and even as the shapes bend from flat geometry into a dome. Drag to orbit around the sphere and watch the arcs from any angle.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt drew compass arcs on flat plaster walls. Before 2007, he couldn't smoothly peel a 3D sphere open into a flat drawing and fold it back up live.",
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
