/**
 * 4-11. Constraint Wildcard: Zero Circles, Pure Hyperbolic Geodesic Chords
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js hyperbolic grid built strictly from straight polygons."
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // --- Parameters ---
  const SEED = 41108; // default: 41108
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0
  const SHOW_GRID = false; // default: false
  const RINGS = 11; // default: 11
  const SEGMENTS = 42; // default: 42
  const RUFFLE_AMP = 0.62; // default: 0.62

  // --- Seeded Mulberry32 PRNG ---
  function createPRNG(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = createPRNG(SEED);
  const SEED_PHASE = rng() * Math.PI * 2;

  // --- 7 Color Palettes ---
  const PALETTES = [
    // 0: Origami Paper Fold (Warm Paper, Ink, Terracotta, Cobalt, Ochre)
    ["#F5F2EB", "#18181B", "#EFEAE0", "#D93829", "#1E56A0"],
    // 1: Bauhaus Pleat (Bone, Charcoal, Cream, Crimson, Prussian)
    ["#EFECE4", "#222428", "#E6E1D5", "#C83E37", "#234E70"],
    // 2: Nocturnal Sculpture (Deep Navy, Chalk, Slate, Coral, Sky)
    ["#111827", "#F3F4F6", "#1E293B", "#F97316", "#38BDF8"],
    // 3: Architectural Clay (Limestone, Obsidian, Sand, Sienna, Sage)
    ["#F4EFE6", "#1F1D1A", "#E8DFD1", "#C45B3B", "#4A6B5D"],
    // 4: Swiss Studio (Concrete, Carbon, White, Signal Red, Steel Blue)
    ["#E5E7EB", "#16181C", "#F8FAFC", "#E11D48", "#2563EB"],
    // 5: Grayscale
    ["#F2F2F2", "#1A1A1A", "#D9D9D9", "#525252", "#888888"],
    // 6: Pure B&W
    ["#FFFFFF", "#000000", "#FFFFFF", "#000000", "#000000"],
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: new THREE.Color(INVERT_BG ? pal[1] : pal[0]),
      ink: new THREE.Color(INVERT_BG ? pal[0] : pal[1]),
      paper: new THREE.Color(pal[2]),
      accent: new THREE.Color(pal[3]),
    };
  }

  // --- Container & Sizing ---
  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    container.querySelectorAll("canvas").forEach((c) => c.remove());
  }

  function isMobileView() {
    return (
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true"
    );
  }

  function getTargetSize() {
    if (isMobileView()) return { w: 480, h: 800 };
    const w = Math.min(MAX_WIDTH, window.innerWidth || MAX_WIDTH);
    const h = Math.min(MAX_HEIGHT, window.innerHeight || MAX_HEIGHT);
    return { w: Math.max(200, w), h: Math.max(200, h) };
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const initSize = getTargetSize();
  renderer.setSize(initSize.w, initSize.h);
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const colors = getActiveColors();
  scene.background = colors.bg.clone();

  const camera = new THREE.PerspectiveCamera(38, initSize.w / initSize.h, 0.1, 100);
  camera.position.set(0, 3.6, 5.2);
  camera.lookAt(0, 0, 0);

  // Architectural directional lighting for crisp flat-shaded triangular pleats
  const ambLight = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambLight);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
  dirLight.position.set(4, 7, 5);
  scene.add(dirLight);
  const rimLight = new THREE.DirectionalLight(0xffffff, 0.35);
  rimLight.position.set(-5, -2, -4);
  scene.add(rimLight);

  // Build strictly straight-edged triangulated hyperbolic crochet ruffle mesh (zero curves)
  const vertexCount = (RINGS + 1) * (SEGMENTS + 1);
  const positions = new Float32Array(vertexCount * 3);
  const indices = [];

  for (let r = 0; r < RINGS; r++) {
    for (let s = 0; s < SEGMENTS; s++) {
      const a = r * (SEGMENTS + 1) + s;
      const b = a + 1;
      const c = (r + 1) * (SEGMENTS + 1) + s;
      const d = c + 1;
      // Alternating diagonal triangulation mimicking {3, 7} flat paper pleats
      if ((r + s) % 2 === 0) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, c, d, a, d, b);
      }
    }
  }

  const meshGeo = new THREE.BufferGeometry();
  meshGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  meshGeo.setIndex(indices);

  const solidMat = new THREE.MeshStandardMaterial({
    color: colors.paper.clone(),
    roughness: 0.88,
    metalness: 0.02,
    flatShading: true,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const wireMat = new THREE.MeshBasicMaterial({
    color: colors.ink.clone(),
    wireframe: true,
    transparent: true,
    opacity: 0.72,
  });

  const root = new THREE.Group();
  const solidMesh = new THREE.Mesh(meshGeo, solidMat);
  const wireMesh = new THREE.Mesh(meshGeo, wireMat);
  root.add(solidMesh);
  root.add(wireMesh);
  scene.add(root);

  function updateRuffle(time) {
    const pos = meshGeo.attributes.position.array;
    let ptr = 0;
    for (let r = 0; r <= RINGS; r++) {
      const u = r / RINGS;
      const rad = 0.25 + u * 2.15;
      // Exponential hyperbolic perimeter growth forces multi-harmonic buckling (7-fold + 14-fold ruffles)
      const buckle = Math.pow(u, 1.85) * RUFFLE_AMP;
      for (let s = 0; s <= SEGMENTS; s++) {
        const theta = (s / SEGMENTS) * Math.PI * 2;
        const x = Math.cos(theta) * rad;
        const z = Math.sin(theta) * rad;
        const wave1 = Math.sin(theta * 7.0 + SEED_PHASE + time * 0.75);
        const wave2 = Math.cos(theta * 14.0 - time * 0.55) * 0.32 * u;
        const y = buckle * (wave1 + wave2);
        pos[ptr++] = x;
        pos[ptr++] = y;
        pos[ptr++] = z;
      }
    }
    meshGeo.attributes.position.needsUpdate = true;
    meshGeo.computeVertexNormals();
  }

  function updatePalette() {
    const c = getActiveColors();
    scene.background.copy(c.bg);
    solidMat.color.copy(c.paper);
    wireMat.color.copy(c.ink);
  }

  // --- Interaction: Pointer drag orbits folded saddle; click cycles palette ---
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let dragDist = 0;
  let targetRotY = 0.3;
  let targetRotX = 0.25;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    dragDist = 0;
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    dragDist += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
    targetRotY += dx * 0.008;
    targetRotX = Math.max(-1.1, Math.min(1.1, targetRotX + dy * 0.008));
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    if (dragDist > 6) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    updatePalette();
  });

  // --- Resize & Mobile View ---
  function handleResize() {
    const s = getTargetSize();
    renderer.setSize(s.w, s.h);
    camera.aspect = s.w / s.h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // --- Animation Loop ---
  let frameCount = 0;
  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    frameCount++;
    const t = frameCount / ANIMATION_SPEED;
    updateRuffle(t);
    root.rotation.y += (targetRotY + t * 0.14 - root.rotation.y) * 0.08;
    root.rotation.x += (targetRotX - root.rotation.x) * 0.08;
    renderer.render(scene, camera);
  }
  animate();

  // === INFO OVERLAY (toggled with I) ===
  (() => {
    const host = (typeof container !== "undefined" && container) || document.getElementById("canvas-container") || document.body;
    if (!host) return;
    if (!host.style.position || host.style.position === "static") {
      host.style.position = "relative";
    }
    const oldBtn = document.getElementById("cc-info-btn");
    if (oldBtn) oldBtn.remove();
    const oldOverlay = document.getElementById("cc-info-overlay");
    if (oldOverlay) oldOverlay.remove();

    const btn = document.createElement("button");
    btn.id = "cc-info-btn";
    btn.type = "button";
    btn.textContent = "I \u00b7 Info";
    Object.assign(btn.style, {
      position: "absolute",
      top: "12px",
      left: "12px",
      zIndex: "20",
      padding: "5px 10px",
      font: "500 11px/1.2 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      letterSpacing: "0.04em",
      color: "rgba(255,255,255,0.88)",
      background: "rgba(18,18,22,0.58)",
      border: "1px solid rgba(255,255,255,0.18)",
      borderRadius: "6px",
      backdropFilter: "blur(6px)",
      WebkitBackdropFilter: "blur(6px)",
      cursor: "pointer",
      userSelect: "none",
      transition: "background 150ms ease, opacity 150ms ease"
    });

    const overlay = document.createElement("div");
    overlay.id = "cc-info-overlay";
    Object.assign(overlay.style, {
      position: "absolute",
      top: "44px",
      left: "12px",
      zIndex: "21",
      maxWidth: "340px",
      padding: "14px 16px",
      color: "rgba(248,248,250,0.94)",
      background: "rgba(16,16,20,0.82)",
      border: "1px solid rgba(255,255,255,0.16)",
      borderRadius: "10px",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
      font: "400 12px/1.5 -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif",
      display: "none",
      textAlign: "left"
    });

    const titleEl = document.createElement("div");
    titleEl.textContent = "4-11. Constraint Wildcard: Zero Circles, Pure Hyperbolic Geodesic Chords";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js hyperbolic grid built strictly from straight polygons.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Built only from flat, straight-edged triangles of the same size, this paper-like sheet has too much edge to lie flat and curls into deep ruffles. A slow breathing wave ripples through the folds while light catches each crisp seam. Drag to spin the sculpture around.";
    Object.assign(descEl.style, {
      fontSize: "11.5px",
      lineHeight: "1.48",
      color: "rgba(240,240,245,0.88)",
      marginBottom: "10px"
    });

    const lewittEl = document.createElement("div");
    const lewittLabel = document.createElement("span");
    lewittLabel.textContent = "Why Sol LeWitt couldn't yet: ";
    Object.assign(lewittLabel.style, {
      fontWeight: "600",
      color: "#f5c77e"
    });
    lewittEl.appendChild(lewittLabel);
    lewittEl.appendChild(document.createTextNode("A flat wall can't bend and ripple like a ruffled coral reef while keeping every connecting line taut. Assistants with pencils could never redraw this endless, shifting web in real time."));
    Object.assign(lewittEl.style, {
      fontSize: "11px",
      lineHeight: "1.45",
      color: "rgba(245,232,210,0.9)",
      marginBottom: "10px",
      paddingLeft: "8px",
      borderLeft: "2px solid rgba(245,199,126,0.55)"
    });

    const footerEl = document.createElement("div");
    footerEl.textContent = "Press I to close \u00b7 Click canvas to cycle palette";
    Object.assign(footerEl.style, {
      fontSize: "10.5px",
      lineHeight: "1.3",
      color: "rgba(200,205,218,0.7)",
      borderTop: "1px solid rgba(255,255,255,0.12)",
      paddingTop: "8px",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    });

    overlay.appendChild(titleEl);
    overlay.appendChild(promptEl);
    overlay.appendChild(descEl);
    overlay.appendChild(lewittEl);
    overlay.appendChild(footerEl);

    let visible = false;
    function toggleInfo() {
      visible = !visible;
      overlay.style.display = visible ? "block" : "none";
      btn.style.background = visible ? "rgba(38,38,48,0.88)" : "rgba(18,18,22,0.58)";
    }

    btn.addEventListener("pointerdown", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleInfo();
    });
    overlay.addEventListener("pointerdown", (e) => e.stopPropagation());
    overlay.addEventListener("click", (e) => e.stopPropagation());

    if (window.__ccInfoKeyHandler) {
      window.removeEventListener("keydown", window.__ccInfoKeyHandler);
    }
    window.__ccInfoKeyHandler = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "i" || e.key === "I") {
        toggleInfo();
      }
    };
    window.addEventListener("keydown", window.__ccInfoKeyHandler);

    host.appendChild(btn);
    host.appendChild(overlay);
  })();
})();
