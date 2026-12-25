/**
 * 4-2. Hyperbolic Saddle Wireframe (Pringle Lattice)
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js hyperbolic paraboloid saddle grid."
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // --- Parameters ---
  const SEED = 40208; // default: 40208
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
  const GRID_DIVS = 14; // default: 14
  const SADDLE_SCALE = 2.1; // default: 2.1
  const SADDLE_CURVATURE = 0.58; // default: 0.58
  const ROD_RADIUS = 0.018; // default: 0.018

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

  // --- 7 Color Palettes ---
  const PALETTES = [
    // 0: LeWitt Chalk Primary
    ["#F7F5F0", "#1A1A1D", "#D63229", "#1D4ED8", "#EAB308"],
    // 1: Bauhaus Studio
    ["#EFECE3", "#202226", "#C84B31", "#2D4263", "#ECDBBA"],
    // 2: Swiss Architectural
    ["#141820", "#F3F4F6", "#EF4444", "#3B82F6", "#FACC15"],
    // 3: Terracotta Drafting
    ["#F5F0E6", "#1F1B18", "#B84A39", "#3B6978", "#D9A05B"],
    // 4: Minimalist Cobalt
    ["#EEF2F6", "#111827", "#E11D48", "#0284C7", "#F59E0B"],
    // 5: Grayscale
    ["#F4F4F4", "#181818", "#4D4D4D", "#808080", "#B5B5B5"],
    // 6: Pure B&W
    ["#FFFFFF", "#000000", "#000000", "#FFFFFF", "#000000"],
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: new THREE.Color(INVERT_BG ? pal[1] : pal[0]),
      ink: new THREE.Color(INVERT_BG ? pal[0] : pal[1]),
      c1: new THREE.Color(pal[2]),
      c2: new THREE.Color(pal[3]),
      c3: new THREE.Color(pal[4]),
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

  const camera = new THREE.PerspectiveCamera(34, initSize.w / initSize.h, 0.1, 100);
  camera.position.set(5.2, 4.4, 7.2);
  camera.lookAt(0, -0.1, 0);

  const root = new THREE.Group();
  root.position.set(0.28, -0.15, 0); // Asymmetrical gallery framing with generous negative space
  scene.add(root);

  // Optional reference grid
  let gridHelper = null;
  if (SHOW_GRID) {
    gridHelper = new THREE.GridHelper(10, 20, colors.ink, colors.ink);
    gridHelper.position.y = -2.2;
    gridHelper.material.opacity = 0.15;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);
  }

  // Straight rulings of hyperbolic paraboloid: z = k*(x^2 - y^2) = k*(x-y)(x+y)
  // Parameterized by u = x+y, v = x-y -> x = (u+v)/2, y = (u-v)/2, z = k*u*v
  function saddlePoint(u, v) {
    const x = 0.5 * (u + v) * SADDLE_SCALE;
    const z = 0.5 * (u - v) * SADDLE_SCALE;
    const y = SADDLE_CURVATURE * u * v * SADDLE_SCALE;
    return new THREE.Vector3(x, y, z);
  }

  const rodMat = new THREE.MeshBasicMaterial({ color: colors.ink.clone() });
  const rodGeo = new THREE.CylinderGeometry(ROD_RADIUS, ROD_RADIUS, 1, 6);

  const uRods = [];
  const vRods = [];
  for (let i = 0; i <= GRID_DIVS; i++) {
    const mU = new THREE.Mesh(rodGeo, rodMat);
    const mV = new THREE.Mesh(rodGeo, rodMat);
    root.add(mU);
    root.add(mV);
    uRods.push(mU);
    vRods.push(mV);
  }

  // Alternating flat-shaded primary quad faces inside the lattice
  const quadUniforms = {
    uC1: { value: colors.c1.clone() },
    uC2: { value: colors.c2.clone() },
    uC3: { value: colors.c3.clone() },
    uTime: { value: 0 },
  };

  const quadMat = new THREE.ShaderMaterial({
    uniforms: quadUniforms,
    side: THREE.DoubleSide,
    transparent: true,
    vertexShader: `
      attribute float aColorIdx;
      varying float vColorIdx;
      varying vec3 vNormalDir;
      void main() {
        vColorIdx = aColorIdx;
        vNormalDir = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying float vColorIdx;
      varying vec3 vNormalDir;
      uniform vec3 uC1;
      uniform vec3 uC2;
      uniform vec3 uC3;
      void main() {
        vec3 base = uC1;
        if (vColorIdx > 0.5 && vColorIdx < 1.5) base = uC2;
        else if (vColorIdx >= 1.5) base = uC3;
        float shade = 0.85 + 0.15 * abs(vNormalDir.y);
        gl_FragColor = vec4(base * shade, 0.9);
      }
    `,
  });

  // Pre-select deterministic sparse architectural quad cells
  const activeCells = [];
  for (let i = 0; i < GRID_DIVS; i++) {
    for (let j = 0; j < GRID_DIVS; j++) {
      if ((i + j) % 2 === 0 && rng() < 0.34) {
        activeCells.push({ i, j, colorIdx: Math.floor(rng() * 3) });
      }
    }
  }

  const quadPositions = new Float32Array(activeCells.length * 6 * 3);
  const quadColorIdx = new Float32Array(activeCells.length * 6);
  for (let c = 0; c < activeCells.length; c++) {
    for (let k = 0; k < 6; k++) {
      quadColorIdx[c * 6 + k] = activeCells[c].colorIdx;
    }
  }
  const quadGeo = new THREE.BufferGeometry();
  quadGeo.setAttribute("position", new THREE.BufferAttribute(quadPositions, 3));
  quadGeo.setAttribute("aColorIdx", new THREE.BufferAttribute(quadColorIdx, 1));
  const quadMesh = new THREE.Mesh(quadGeo, quadMat);
  root.add(quadMesh);

  const upVec = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();
  const midVec = new THREE.Vector3();

  function placeRod(mesh, p0, p1) {
    dirVec.subVectors(p1, p0);
    const len = dirVec.length();
    midVec.addVectors(p0, p1).multiplyScalar(0.5);
    mesh.position.copy(midVec);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(upVec, dirVec.normalize());
  }

  function updateSaddle(time) {
    const phase = Math.sin(time * 0.55) * 0.14;
    const uVals = [];
    const vVals = [];
    for (let i = 0; i <= GRID_DIVS; i++) {
      const t = (i / GRID_DIVS) * 2 - 1;
      const waveU = t + Math.sin(t * Math.PI + time * 0.8) * 0.06;
      const waveV = t + Math.cos(t * Math.PI - time * 0.7) * 0.06 + phase * 0.3;
      uVals.push(waveU);
      vVals.push(waveV);
    }

    for (let i = 0; i <= GRID_DIVS; i++) {
      placeRod(uRods[i], saddlePoint(uVals[i], vVals[0]), saddlePoint(uVals[i], vVals[GRID_DIVS]));
      placeRod(vRods[i], saddlePoint(uVals[0], vVals[i]), saddlePoint(uVals[GRID_DIVS], vVals[i]));
    }

    const posAttr = quadGeo.attributes.position;
    let ptr = 0;
    for (let c = 0; c < activeCells.length; c++) {
      const { i, j } = activeCells[c];
      const p00 = saddlePoint(uVals[i], vVals[j]);
      const p10 = saddlePoint(uVals[i + 1], vVals[j]);
      const p11 = saddlePoint(uVals[i + 1], vVals[j + 1]);
      const p01 = saddlePoint(uVals[i], vVals[j + 1]);
      const tris = [p00, p10, p11, p00, p11, p01];
      for (let k = 0; k < 6; k++) {
        posAttr.array[ptr++] = tris[k].x;
        posAttr.array[ptr++] = tris[k].y;
        posAttr.array[ptr++] = tris[k].z;
      }
    }
    posAttr.needsUpdate = true;
    quadGeo.computeVertexNormals();
  }

  function updatePalette() {
    const c = getActiveColors();
    scene.background.copy(c.bg);
    rodMat.color.copy(c.ink);
    quadUniforms.uC1.value.copy(c.c1);
    quadUniforms.uC2.value.copy(c.c2);
    quadUniforms.uC3.value.copy(c.c3);
  }

  // --- Interaction: Drag tilts saddle principal axes; click cycles palette ---
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let dragDist = 0;
  let targetRotY = -0.35;
  let targetRotX = 0.18;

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
    targetRotX = Math.max(-1.2, Math.min(1.2, targetRotX + dy * 0.008));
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
    updateSaddle(t);
    root.rotation.y += (targetRotY + t * 0.16 - root.rotation.y) * 0.08;
    root.rotation.x += (targetRotX + Math.sin(t * 0.25) * 0.12 - root.rotation.x) * 0.08;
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
    titleEl.textContent = "4-2. Hyperbolic Saddle Wireframe (Pringle Lattice)";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js hyperbolic paraboloid saddle grid.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Straight rods criss-cross over a wide white space to build a curving, saddle-shaped grid with shifting colored panels inside. A slow wave slides the crossing lines along the frame so the shape seems to breathe. Drag to tilt and turn the sculpture.";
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
    lewittEl.appendChild(document.createTextNode("A pencil drawing on a flat wall can only freeze one still view of a curved saddle. Here, the whole wireframe grid bends, breathes, and spins smoothly in front of you."));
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
