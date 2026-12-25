/**
 * Sketch 2-9: Constraint Wildcard — Single Continuous Hilbert Cube
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js animated 3D Hilbert space-filling curve sculpture."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270809;            // Default: 20270809
  const MAX_WIDTH = 800;            // Default: 800
  const MAX_HEIGHT = 800;           // Default: 800
  const PADDING = 40;               // Default: 40
  const INVERT_BG = false;          // Default: false
  const MAX_FRAMES = 900;           // Default: 900
  const SAVE_FRAMES = false;        // Default: false
  const ANIMATION_SPEED = 30;       // Default: 30
  const RECORD_VIDEO = false;       // Default: false
  let PALETTE_INDEX = 6;            // Default: 6 (Pure B&W)
  const SHOW_GRID = true;           // Default: true
  const HILBERT_ORDER = 3;          // Default: 3 (512 vertices)
  const CUBE_SIZE = 4.2;            // Default: 4.2
  const MORPH_SPEED = 0.45;         // Default: 0.45

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Brutalist Red",   bg: 0xF5F3EF, colors: [0xC83E37, 0x1A1A1A, 0x1D5B9B, 0xE8B931, 0x5C6B73] },
    { name: "Cobalt Ink",      bg: 0xEEF2F6, colors: [0x1D3557, 0x457B9D, 0xE63946, 0x2A9D8F, 0x264653] },
    { name: "Drafting Ochre",  bg: 0xF4ECE1, colors: [0xB5482A, 0x2D3142, 0xD99B26, 0x3C6E71, 0x5C6B73] },
    { name: "Gallery Slate",   bg: 0xECEEF0, colors: [0x264653, 0x2A9D8F, 0xE76F51, 0xE9C46A, 0x3D5A80] },
    { name: "Modernist Green", bg: 0xF0F4F0, colors: [0x2F3E46, 0x52796F, 0xB5482A, 0x84A98C, 0x354F52] },
    { name: "Archival Gray",   bg: 0xEAEAEA, colors: [0x262626, 0x525252, 0x7A7A7A, 0xA3A3A3, 0x121212] },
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
  const startAngle = rng() * 0.4;
  let polarityFlip = false;

  function getBg() {
    const base = PALETTES[PALETTE_INDEX].bg;
    return (INVERT_BG !== polarityFlip) ? (0xFFFFFF - base) : base;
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
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
  camera.position.set(0, 0, 18);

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
    const half = CUBE_SIZE * 0.92;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  // 3D Hilbert curve generator (recursive)
  function hilbert3D(center, size, iterations, v0, v1, v2, v3, v4, v5, v6, v7) {
    const half = size / 2;
    const vecS = [
      new THREE.Vector3(center.x - half, center.y + half, center.z - half),
      new THREE.Vector3(center.x - half, center.y + half, center.z + half),
      new THREE.Vector3(center.x - half, center.y - half, center.z + half),
      new THREE.Vector3(center.x - half, center.y - half, center.z - half),
      new THREE.Vector3(center.x + half, center.y - half, center.z - half),
      new THREE.Vector3(center.x + half, center.y - half, center.z + half),
      new THREE.Vector3(center.x + half, center.y + half, center.z + half),
      new THREE.Vector3(center.x + half, center.y + half, center.z - half),
    ];
    const vec = [vecS[v0], vecS[v1], vecS[v2], vecS[v3], vecS[v4], vecS[v5], vecS[v6], vecS[v7]];
    if (--iterations >= 0) {
      let tmp = [];
      tmp = tmp.concat(hilbert3D(vec[0], half, iterations, v0, v3, v4, v7, v6, v5, v2, v1));
      tmp = tmp.concat(hilbert3D(vec[1], half, iterations, v0, v7, v6, v1, v2, v5, v4, v3));
      tmp = tmp.concat(hilbert3D(vec[2], half, iterations, v0, v7, v6, v1, v2, v5, v4, v3));
      tmp = tmp.concat(hilbert3D(vec[3], half, iterations, v2, v3, v0, v1, v6, v7, v4, v5));
      tmp = tmp.concat(hilbert3D(vec[4], half, iterations, v2, v3, v0, v1, v6, v7, v4, v5));
      tmp = tmp.concat(hilbert3D(vec[5], half, iterations, v4, v3, v2, v5, v6, v1, v0, v7));
      tmp = tmp.concat(hilbert3D(vec[6], half, iterations, v4, v3, v2, v5, v6, v1, v0, v7));
      tmp = tmp.concat(hilbert3D(vec[7], half, iterations, v6, v5, v2, v1, v0, v3, v4, v7));
      return tmp;
    }
    return vec;
  }

  const pts3 = hilbert3D(new THREE.Vector3(0, 0, 0), CUBE_SIZE * 0.5, HILBERT_ORDER - 1, 0, 1, 2, 3, 4, 5, 6, 7);
  const pts2 = hilbert3D(new THREE.Vector3(0, 0, 0), CUBE_SIZE * 0.5, HILBERT_ORDER - 2, 0, 1, 2, 3, 4, 5, 6, 7);

  // Upsample lower-order curve to match higher-order vertex count for clean morphing
  const count = pts3.length;
  const targetA = new Float32Array(count * 3);
  const targetB = new Float32Array(count * 3);
  const current = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const pa = pts3[i];
    const pb = pts2[Math.floor((i / count) * pts2.length)];
    targetA[i * 3] = pa.x; targetA[i * 3 + 1] = pa.y; targetA[i * 3 + 2] = pa.z;
    targetB[i * 3] = pb.x; targetB[i * 3 + 1] = pb.y; targetB[i * 3 + 2] = pb.z;
    current[i * 3] = pa.x; current[i * 3 + 1] = pa.y; current[i * 3 + 2] = pa.z;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(current, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x000000 });
  const curveLine = new THREE.Line(geo, lineMat);

  // Subtle bounding cube wireframe
  const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(CUBE_SIZE * 1.05, CUBE_SIZE * 1.05, CUBE_SIZE * 1.05));
  const boxMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.14 });
  const group = new THREE.Group();
  group.add(curveLine);
  // Thickening companion pass via instanced orthogonal bar segments
  const barGeo = new THREE.BoxGeometry(1, 1, 1);
  const barMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const segInst = new THREE.InstancedMesh(barGeo, barMat, count - 1);
  group.add(segInst);
  if (SHOW_GRID) group.add(new THREE.LineSegments(boxEdges, boxMat));
  scene.add(group);

  const dummy = new THREE.Object3D();
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const thickness = 0.085;

  function applyPalette() {
    const bg = getBg();
    scene.background = new THREE.Color(bg);
    const colHex = (INVERT_BG !== polarityFlip) ? 0xFFFFFF : PALETTES[PALETTE_INDEX].colors[0];
    lineMat.color.setHex(colHex);
    barMat.color.setHex(colHex);
    boxMat.color.setHex(colHex);
  }
  applyPalette();

  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    polarityFlip = !polarityFlip;
    if (!polarityFlip) PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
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

    const t = 0.5 - 0.5 * Math.cos(simTime * MORPH_SPEED);
    // Ease between crisp order-2 and order-3 plateaus
    const morph = Math.pow(t, 1.4);
    for (let i = 0; i < count * 3; i++) {
      current[i] = targetA[i] * (1 - morph) + targetB[i] * morph;
    }
    geo.attributes.position.needsUpdate = true;

    for (let i = 0; i < count - 1; i++) {
      vA.set(current[i * 3], current[i * 3 + 1], current[i * 3 + 2]);
      vB.set(current[(i + 1) * 3], current[(i + 1) * 3 + 1], current[(i + 1) * 3 + 2]);
      const len = vA.distanceTo(vB);
      if (len < 0.001) {
        dummy.scale.set(0.001, 0.001, 0.001);
      } else {
        dummy.position.lerpVectors(vA, vB, 0.5);
        dir.subVectors(vB, vA).normalize();
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
        dummy.scale.set(len + thickness, thickness, thickness);
      }
      dummy.updateMatrix();
      segInst.setMatrixAt(i, dummy.matrix);
    }
    segInst.instanceMatrix.needsUpdate = true;

    group.rotation.y = startAngle + simTime * 0.22;
    group.rotation.x = Math.sin(simTime * 0.17) * 0.42 + 0.35;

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
  infoTitle.textContent = "2-9 · Constraint Wildcard: Single Continuous Hilbert Cube";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js animated 3D Hilbert space-filling curve sculpture.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "One unbroken line makes only sharp 90-degree turns as it folds back and forth to fill a 3D cube. It smoothly shifts between simpler and more detailed versions of the same tangled path while the camera slowly turns around it. Click anywhere to swap the black-and-white colors.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt built static wooden grids and flat wall drawings. Before 2007, he couldn't animate one unbroken 3D path smoothly folding into deeper levels of detail right in front of you.",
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
