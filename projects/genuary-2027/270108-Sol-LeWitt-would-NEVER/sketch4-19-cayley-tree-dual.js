/**
 * 4-19: Hyperbolic Tree & Dual Grid (Cayley Graph Architecture)
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D hyperbolic Cayley tree and dual grid.
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 27010819; // default: 27010819
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0
  const SHOW_GRID = true; // default: true

  const TREE_DEPTH = 4; // default: 4
  const HYP_STEP = 0.44; // default: 0.44
  const ELEVATION_SCALE = 0.55; // default: 0.55
  const ORBIT_SPEED = 0.22; // default: 0.22

  // === PRNG (Mulberry32) ===
  function createPRNG(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = createPRNG(SEED);
  const initialAngle = rand() * Math.PI * 2.0;

  // === PALETTES ===
  const PALETTES = [
    // 0: Architectural Pavilion (Kuler)
    ["#f5f2eb", "#1a1f26", "#c84b31", "#2d6a8e", "#d4cfc4"],
    // 1: Blueprint Pavilion (Kuler)
    ["#0e1a2b", "#f0f4f8", "#ff6b6b", "#4ecdc4", "#243b55"],
    // 2: Swiss Drafting (Kuler)
    ["#f8f7f3", "#111111", "#e63946", "#457b9d", "#d8d5ce"],
    // 3: Terracotta & Slate (Kuler)
    ["#efeae2", "#232528", "#b5482e", "#5b7c7e", "#ccc5b9"],
    // 4: Minimalist Ink (Kuler)
    ["#ffffff", "#181818", "#0066cc", "#e05a2b", "#dcdcdc"],
    // 5: Grayscale
    ["#f2f2f2", "#161616", "#555555", "#888888", "#cccccc"],
    // 6: Pure B&W
    ["#ffffff", "#000000", "#000000", "#000000", "#000000"],
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: new THREE.Color(INVERT_BG ? pal[1] : pal[0]),
      ink: new THREE.Color(INVERT_BG ? pal[0] : pal[1]),
      branch: new THREE.Color(pal[2]),
      dual: new THREE.Color(pal[3]),
      grid: new THREE.Color(pal[4]),
    };
  }

  // === SIZING ===
  function isMobileView() {
    return (
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true"
    );
  }

  function getDimensions() {
    if (isMobileView()) {
      return { width: 480, height: 800 };
    }
    const maxW = Math.min(MAX_WIDTH, window.innerWidth || MAX_WIDTH);
    const maxH = Math.min(MAX_HEIGHT, window.innerHeight || MAX_HEIGHT);
    const size = Math.max(240, Math.min(maxW, maxH));
    return { width: size, height: size };
  }

  // === RENDERER & MOUNT ===
  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    const existing = container.querySelectorAll("canvas");
    for (let i = 0; i < existing.length; i++) {
      existing[i].remove();
    }
  }

  const dims = getDimensions();
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(dims.width, dims.height);
  container.appendChild(renderer.domElement);

  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const colors = getActiveColors();
  scene.background = colors.bg;

  const camera = new THREE.PerspectiveCamera(42, dims.width / dims.height, 0.1, 100);
  camera.position.set(0, 2.35, 2.55);
  camera.lookAt(0, 0.15, 0);

  const ambLight = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambLight);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.65);
  dirLight.position.set(3, 5, 4);
  scene.add(dirLight);

  // === COMPLEX / MÖBIUS HELPERS ===
  function mobiusAdd(a, b) {
    // (a + b) / (1 + conj(a)*b)
    const numR = a.x + b.x;
    const numI = a.y + b.y;
    const denR = 1.0 + (a.x * b.x + a.y * b.y);
    const denI = a.x * b.y - a.y * b.x;
    const den2 = Math.max(denR * denR + denI * denI, 1e-8);
    return {
      x: (numR * denR + numI * denI) / den2,
      y: (numI * denR - numR * denI) / den2,
    };
  }

  function mobiusShift(z, center) {
    return mobiusAdd(z, { x: -center.x, y: -center.y });
  }

  // === BUILD 4-REGULAR CAYLEY TREE ===
  const nodes = [];
  const edges = [];

  function buildTree() {
    nodes.push({ x: 0, y: 0, depth: 0, dir: -1 });
    const queue = [0];

    while (queue.length > 0) {
      const parentIdx = queue.shift();
      const parent = nodes[parentIdx];
      if (parent.depth >= TREE_DEPTH) continue;

      for (let d = 0; d < 4; d++) {
        // Avoid going back along parent's incoming direction
        if (parent.dir !== -1 && d === (parent.dir + 2) % 4) continue;
        const ang = (d * Math.PI) / 2.0 + initialAngle;
        const stepVec = { x: Math.cos(ang) * HYP_STEP, y: Math.sin(ang) * HYP_STEP };
        const childPos = mobiusAdd(parent, stepVec);
        const childIdx = nodes.length;
        nodes.push({
          x: childPos.x,
          y: childPos.y,
          depth: parent.depth + 1,
          dir: d,
        });
        edges.push({ a: parentIdx, b: childIdx, depth: parent.depth + 1 });
        queue.push(childIdx);
      }
    }
  }
  buildTree();

  // Instanced nodes (architectural pillars/spheres)
  const nodeGeo = new THREE.SphereGeometry(1, 14, 14);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: colors.branch,
    roughness: 0.45,
    metalness: 0.1,
  });
  const nodeInstanced = new THREE.InstancedMesh(nodeGeo, nodeMat, nodes.length);
  scene.add(nodeInstanced);

  // Tree branch lines
  const branchPositions = new Float32Array(edges.length * 2 * 3);
  const branchGeo = new THREE.BufferGeometry();
  branchGeo.setAttribute("position", new THREE.BufferAttribute(branchPositions, 3));
  const branchMat = new THREE.LineBasicMaterial({ color: colors.ink });
  const branchLines = new THREE.LineSegments(branchGeo, branchMat);
  scene.add(branchLines);

  // Orthogonal dual arcs (perpendicular bisectors at edge midpoints)
  const dualPositions = new Float32Array(edges.length * 2 * 3);
  const dualGeo = new THREE.BufferGeometry();
  dualGeo.setAttribute("position", new THREE.BufferAttribute(dualPositions, 3));
  const dualMat = new THREE.LineBasicMaterial({
    color: colors.dual,
    transparent: true,
    opacity: 0.72,
  });
  const dualLines = new THREE.LineSegments(dualGeo, dualMat);
  scene.add(dualLines);

  // Pale drafting disk & grid underneath
  const diskRingGeo = new THREE.RingGeometry(0.99, 1.01, 96);
  const diskRingMat = new THREE.MeshBasicMaterial({
    color: colors.ink,
    side: THREE.DoubleSide,
  });
  const diskRing = new THREE.Mesh(diskRingGeo, diskRingMat);
  diskRing.rotation.x = -Math.PI / 2;
  scene.add(diskRing);

  const gridHelper = new THREE.GridHelper(2.4, 12, colors.grid, colors.grid);
  gridHelper.position.y = -0.02;
  gridHelper.visible = SHOW_GRID;
  scene.add(gridHelper);

  // Möbius re-centering state
  const currentCenter = { x: 0, y: 0 };
  const targetCenter = { x: 0, y: 0 };
  const dummy = new THREE.Object3D();

  function updateGeometry(time) {
    // Smoothly interpolate currentCenter toward targetCenter + gentle ambient drift
    const driftX = Math.cos(time * 0.35) * 0.18;
    const driftY = Math.sin(time * 0.27) * 0.18;
    currentCenter.x += (targetCenter.x + driftX - currentCenter.x) * 0.05;
    currentCenter.y += (targetCenter.y + driftY - currentCenter.y) * 0.05;

    const transformed = new Array(nodes.length);
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const p = mobiusShift(n, currentCenter);
      const r2 = p.x * p.x + p.y * p.y;
      const conf = Math.max(0.06, 1.0 - r2);
      const elev = (1.0 - Math.sqrt(r2)) * ELEVATION_SCALE + (TREE_DEPTH - n.depth) * 0.05;
      transformed[i] = { x: p.x, y: elev, z: p.y, conf };

      const radius = 0.028 * conf;
      dummy.position.set(p.x, elev, p.y);
      dummy.scale.set(radius, radius, radius);
      dummy.updateMatrix();
      nodeInstanced.setMatrixAt(i, dummy.matrix);
    }
    nodeInstanced.instanceMatrix.needsUpdate = true;

    // Update branch lines & orthogonal dual hairlines
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const a = transformed[e.a];
      const b = transformed[e.b];
      const idx = i * 6;
      branchPositions[idx] = a.x;
      branchPositions[idx + 1] = a.y;
      branchPositions[idx + 2] = a.z;
      branchPositions[idx + 3] = b.x;
      branchPositions[idx + 4] = b.y;
      branchPositions[idx + 5] = b.z;

      // Orthogonal dual segment centered on edge midpoint in XZ plane
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const mz = (a.z + b.z) * 0.5;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz) || 0.001;
      const px = (-dz / len) * len * 0.45;
      const pz = (dx / len) * len * 0.45;

      dualPositions[idx] = mx - px;
      dualPositions[idx + 1] = my - 0.04;
      dualPositions[idx + 2] = mz - pz;
      dualPositions[idx + 3] = mx + px;
      dualPositions[idx + 4] = my - 0.04;
      dualPositions[idx + 5] = mz + pz;
    }
    branchGeo.attributes.position.needsUpdate = true;
    dualGeo.attributes.position.needsUpdate = true;
  }

  function updatePalette() {
    const c = getActiveColors();
    scene.background = c.bg;
    nodeMat.color.copy(c.branch);
    branchMat.color.copy(c.ink);
    dualMat.color.copy(c.dual);
    diskRingMat.color.copy(c.ink);
  }

  // === INTERACTION ===
  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    // Pull a branch node smoothly toward the center
    const pickIdx = Math.floor(rand() * Math.min(nodes.length, 25));
    const chosen = nodes[pickIdx];
    targetCenter.x = chosen.x * 0.78;
    targetCenter.y = chosen.y * 0.78;

    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    updatePalette();
  });

  function handleResize() {
    const d = getDimensions();
    renderer.setSize(d.width, d.height);
    camera.aspect = d.width / d.height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let elapsed = 0;
  let lastTime = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    elapsed += dt * (ANIMATION_SPEED / 30.0);

    const camAngle = elapsed * ORBIT_SPEED;
    camera.position.x = Math.sin(camAngle) * 2.55;
    camera.position.z = Math.cos(camAngle) * 2.55;
    camera.position.y = 2.15 + Math.sin(elapsed * 0.3) * 0.2;
    camera.lookAt(0, 0.18, 0);

    updateGeometry(elapsed);
    renderer.render(scene, camera);
    frameCount++;
  }
  requestAnimationFrame(animate);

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
    titleEl.textContent = "4-19. Hyperbolic Tree & Dual Grid (Cayley Graph Architecture)";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D hyperbolic Cayley tree and dual grid.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A branching 3D lattice rises gently above a pale drafting grid, linked by fine crossing curves. Outer branches keep shrinking toward the edge of the circle, while the view drifts to bring distant sections forward. Click any branch to pull it smoothly to the center.";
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
    lewittEl.appendChild(document.createTextNode("This branching grid doubles over and over until the branches pack together endlessly at the rim. On a real wall, pencils would run out of space long before the pattern could ever finish or move."));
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
