/**
 * Sketch 2-1: Incomplete Open Cubes in 4D
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 4D tesseract incomplete open cubes permutation."
 * Version: 2026.12.29.15.23.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270801;            // Default: 20270801
  const MAX_WIDTH = 800;            // Default: 800
  const MAX_HEIGHT = 800;           // Default: 800
  const PADDING = 40;               // Default: 40
  const INVERT_BG = false;          // Default: false
  const MAX_FRAMES = 450;           // Default: 450 (exact 15.0s seamless cycle at 30fps)
  const SAVE_FRAMES = false;        // Default: false
  const ANIMATION_SPEED = 30;       // Default: 30 (fps target)
  const RECORD_VIDEO = false;       // Default: false
  const CUBE_COLOR_INDEX = 0;       // Default: 0 (single color swatch from active palette for all cubes)
  const SHOW_GRID = false;          // Default: true
  const LATTICE_COLS = 4;           // Default: 4
  const LATTICE_ROWS = 4;           // Default: 4
  const CUBE_SCALE = 0.60;          // Default: 0.72 (size of each 4D cube; lower = smaller, higher = larger)
  const CELL_SPACING = 2.55;        // Default: 2.55
  const GRID_FIT_MARGIN = 1.08;     // Default: 1.08 (outer margin multiplier so full grid fits cleanly inside canvas)
  const LINE_THICKNESS = 0.08;      // Default: 0.042 (screen-space thickness in NDC units / 10)
  const STRUCTURED_CUBES = true;    // Default: false (false = calligraphic tapered strokes, true = structured uniform open cubes)
  const ROT_XW_TURNS = 1;           // Default: 1 (exact integer 360° XW turns per 450-frame loop)
  const ROT_YW_TURNS = 1;           // Default: 1 (exact integer 360° YW turns per 450-frame loop)
  const ROT_XZ_TURNS = 1;           // Default: 1 (exact integer 360° XZ turns per 450-frame loop)
  const PERSP_4D = 3.2;             // Default: 3.2
  const GRAVITY = 18.0;             // Default: 18.0 (downward acceleration when dropped)
  const BOUNCE = 0.34;              // Default: 0.34 (floor bounce restitution)
  const DROP_TRIGGER_RADIUS = 1.45; // Default: 1.45 (mouse proximity radius to knock a cube loose)
  const AUTO_DROP_SECONDS = 4.0;    // Default: 6.0 (seconds before cubes drop on their own; 0 disables)
  const AUTO_DROP_STAGGER = 0.14;   // Default: 0.14 (seconds between each cube in auto-drop cascade)
  const RESET_WAIT_SECONDS = 1.0;   // Default: 3.0 (wait time after all cubes land before resetting)
  const RESET_DURATION = 0.9;       // Default: 0.9 (smooth return-to-grid animation duration)

  let PALETTE_INDEX = 0;            // Default: 0 (0..6)
  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Bauhaus Draft", bg: 0xF4F1EA, colors: [0xD63230, 0xE8B931, 0x1D5B9B, 0x1F2421, 0x5C6B73] },
    { name: "Wall Drawing Slate", bg: 0xECEEF0, colors: [0x264653, 0x2A9D8F, 0xE76F51, 0xE9C46A, 0x3A506B] },
    { name: "Swiss Construct", bg: 0xFAF6F0, colors: [0xC83E37, 0x1B3B6F, 0xD99B26, 0x2D3142, 0x4F772D] },
    { name: "Terracotta Studio", bg: 0xF2EAE1, colors: [0xB5482A, 0x2C5F6E, 0xD9A036, 0x3D2E27, 0x6B8F71] },
    { name: "Cobalt Gouache", bg: 0xEEF2F7, colors: [0x1D3557, 0x457B9D, 0xE63946, 0xF4A261, 0x2A324B] },
    { name: "Archival Grayscale", bg: 0xE8E8E8, colors: [0x1A1A1A, 0x424242, 0x6B6B6B, 0x949494, 0x303030] },
    { name: "Pure Monochrome", bg: 0xFFFFFF, colors: [0x000000, 0x000000, 0x000000, 0x000000, 0x000000] },
  ];

  // === DETERMINISTIC PRNG (Mulberry32) ===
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

  function getActiveBg() {
    const p = PALETTES[PALETTE_INDEX];
    return INVERT_BG ? (0xFFFFFF - p.bg) : p.bg;
  }

  // === CANVAS & SIZING ===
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
  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_FPS = ANIMATION_SPEED;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 100);
  camera.position.set(0, 0, 20);
  camera.lookAt(0, 0, 0);

  // Track responsive layout metrics so mobile portrait fills the canvas evenly
  let viewHalfW = 5.5;
  let viewHalfH = 5.5;
  let cellSpacingX = CELL_SPACING;
  let cellSpacingY = CELL_SPACING;
  let currentAspect = 1.0;

  let layoutReady = false;

  function isMobileView() {
    if (document.body && document.body.dataset && document.body.dataset.mobileView === "true") {
      return true;
    }
    try {
      return window.localStorage && window.localStorage.getItem("cc_mobile_view") === "true";
    } catch (err) {
      return false;
    }
  }

  function computeSize() {
    if (isMobileView()) return { w: 480, h: 800 };
    const availW = Math.max(240, window.innerWidth - PADDING * 2);
    const availH = Math.max(240, window.innerHeight - PADDING * 2);
    const size = Math.min(MAX_WIDTH, MAX_HEIGHT, availW, availH);
    return { w: Math.round(Math.min(MAX_WIDTH, availW, size)), h: Math.round(Math.min(MAX_HEIGHT, availH, size)) };
  }

  function layoutCubesAndGrid() {
    if (!layoutReady) return;
    buildGrid();
    for (let i = 0; i < cubeMeshes.length; i++) {
      const item = cubeMeshes[i];
      const hx = (item.col - (LATTICE_COLS - 1) / 2) * cellSpacingX;
      const hy = ((LATTICE_ROWS - 1) / 2 - item.row) * cellSpacingY;
      item.homeX = hx;
      item.homeY = hy;
      if (item.state === "grid") {
        item.grp.position.set(hx, hy, 0);
      }
      // Keep pile floor aligned to current canvas bottom
      item.floorY = -viewHalfH + item.pileOffsetY;
    }
  }

  function resize() {
    const { w, h } = computeSize();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
    currentAspect = w / h;

    if (currentAspect < 0.85) {
      // Portrait / mobile view (480x800): keep full cell width for cubes and match grid aspect to canvas
      cellSpacingX = CELL_SPACING;
      cellSpacingY = (cellSpacingX * LATTICE_COLS) / (LATTICE_ROWS * currentAspect);
      viewHalfW = (LATTICE_COLS * cellSpacingX * 0.5) * GRID_FIT_MARGIN;
      viewHalfH = viewHalfW / currentAspect;
    } else {
      cellSpacingX = CELL_SPACING;
      cellSpacingY = CELL_SPACING;
      const gridHalfH = (LATTICE_ROWS * cellSpacingY * 0.5) * GRID_FIT_MARGIN;
      const gridHalfW = (LATTICE_COLS * cellSpacingX * 0.5) * GRID_FIT_MARGIN;
      if (gridHalfW / currentAspect >= gridHalfH) {
        viewHalfW = gridHalfW;
        viewHalfH = gridHalfW / currentAspect;
      } else {
        viewHalfH = gridHalfH;
        viewHalfW = gridHalfH * currentAspect;
      }
    }

    camera.left = -viewHalfW;
    camera.right = viewHalfW;
    camera.top = viewHalfH;
    camera.bottom = -viewHalfH;
    camera.updateProjectionMatrix();
    if (layoutReady) {
      sharedUniforms.uAspect.value = currentAspect;
    }
    layoutCubesAndGrid();
  }
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  // === TESSERACT GRAPH ===
  const verts4D = [];
  for (let i = 0; i < 16; i++) {
    verts4D.push([
      (i & 1) ? 1 : -1,
      (i & 2) ? 1 : -1,
      (i & 4) ? 1 : -1,
      (i & 8) ? 1 : -1,
    ]);
  }
  const allEdges = [];
  for (let i = 0; i < 16; i++) {
    for (let bit = 0; bit < 4; bit++) {
      const j = i | (1 << bit);
      if (j !== i) allEdges.push([i, j, bit]);
    }
  }

  function isConnectedAndSpans(edgeIndices) {
    const adj = Array.from({ length: 16 }, () => []);
    const activeVerts = new Set();
    let axesMask = 0;
    for (const ei of edgeIndices) {
      const [u, v, axis] = allEdges[ei];
      adj[u].push(v);
      adj[v].push(u);
      activeVerts.add(u);
      activeVerts.add(v);
      axesMask |= (1 << axis);
    }
    if (axesMask !== 15) return false;
    const start = activeVerts.values().next().value;
    const visited = new Set([start]);
    const stack = [start];
    while (stack.length) {
      const cur = stack.pop();
      for (const nxt of adj[cur]) {
        if (!visited.has(nxt)) { visited.add(nxt); stack.push(nxt); }
      }
    }
    return visited.size === activeVerts.size;
  }

  // Generate 16 distinct connected incomplete tesseract edge subsets
  const subsets = [];
  const targetEdgeCounts = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24];
  for (let s = 0; s < LATTICE_COLS * LATTICE_ROWS; s++) {
    const targetCount = targetEdgeCounts[s % targetEdgeCounts.length];
    let chosen = null;
    for (let attempt = 0; attempt < 200; attempt++) {
      const pool = Array.from({ length: 32 }, (_, i) => i);
      // Fisher-Yates shuffle with seeded rng
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      const cand = pool.slice(0, targetCount);
      if (isConnectedAndSpans(cand)) { chosen = cand; break; }
    }
    if (!chosen) chosen = allEdges.map((_, i) => i).slice(0, Math.max(8, targetCount));
    subsets.push(chosen);
  }

  // === CUSTOM 4D PROJECTION SHADER (true thick screen-space edge quads) ===
  const vertShader = `
    attribute vec4 aPos4;
    attribute vec4 aOtherPos4;
    attribute float aSide;
    attribute float aIsEnd;
    attribute float aColorIdx;
    uniform float uAngleXW;
    uniform float uAngleYW;
    uniform float uAngleXZ;
    uniform float uScale;
    uniform float uPersp4D;
    uniform float uLineThickness;
    uniform float uStructured;
    uniform float uAspect;
    uniform vec3 uCubeColor;
    uniform vec3 uColors[5];
    varying vec3 vColor;
    varying float vDepth4;

    vec4 project4D(vec4 raw, out float depthNorm) {
      vec4 p = raw;

      // XW rotation
      float cx = cos(uAngleXW), sx = sin(uAngleXW);
      float x1 = p.x * cx - p.w * sx;
      float w1 = p.x * sx + p.w * cx;
      p.x = x1; p.w = w1;

      // YW rotation
      float cy = cos(uAngleYW), sy = sin(uAngleYW);
      float y2 = p.y * cy - p.w * sy;
      float w2 = p.y * sy + p.w * cy;
      p.y = y2; p.w = w2;

      // XZ rotation
      float cz = cos(uAngleXZ), sz = sin(uAngleXZ);
      float x3 = p.x * cz - p.z * sz;
      float z3 = p.x * sz + p.z * cz;
      p.x = x3; p.z = z3;

      float wFactor = uPersp4D / (uPersp4D - p.w);
      vec3 p3 = p.xyz * wFactor * uScale;
      depthNorm = clamp((p.w + 2.0) * 0.25, 0.0, 1.0);
      return projectionMatrix * modelViewMatrix * vec4(p3, 1.0);
    }

    void main() {
      float depthA = 0.5;
      float depthB = 0.5;
      vec4 clipA = project4D(aPos4, depthA);
      vec4 clipB = project4D(aOtherPos4, depthB);

      vec2 ndcA = clipA.xy / max(abs(clipA.w), 0.0001);
      vec2 ndcB = clipB.xy / max(abs(clipB.w), 0.0001);
      // Keep edge direction consistent across both endpoints so the quad never twists into a bowtie
      vec2 pStart = aIsEnd < 0.5 ? ndcA : ndcB;
      vec2 pEnd = aIsEnd < 0.5 ? ndcB : ndcA;
      vec2 delta = vec2((pEnd.x - pStart.x) * uAspect, pEnd.y - pStart.y);
      float len = length(delta);
      vec2 dir = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
      vec2 perp = vec2(-dir.y, dir.x);
      float endSign = aIsEnd < 0.5 ? -1.0 : 1.0;

      // Calligraphic mode: depth-tapered expressive strokes
      // Structured mode: razor-straight uniform bars with clean square corner caps
      float isStruct = step(0.5, uStructured);
      float calligThick = uLineThickness * 0.14 * mix(0.65, 1.35, depthA);
      float structThick = uLineThickness * 0.11;
      float thick = mix(calligThick, structThick, isStruct);
      vec2 capNdc = vec2(dir.x / max(uAspect, 0.0001), dir.y) * structThick * 0.65 * endSign * isStruct;
      vec2 offsetNdc = vec2(perp.x / max(uAspect, 0.0001), perp.y) * thick * aSide + capNdc;
      clipA.xy += offsetNdc * clipA.w;

      vDepth4 = depthA;
      // Each cube uses a single monochromatic color from the active palette
      vColor = uCubeColor;

      gl_Position = clipA;
    }
  `;

  const fragShader = `
    uniform vec3 uBg;
    uniform float uStructured;
    varying vec3 vColor;
    varying float vDepth4;
    void main() {
      float calligMix = mix(0.32, 1.0, vDepth4);
      float structMix = mix(0.62, 1.0, vDepth4);
      float mixAmt = mix(calligMix, structMix, step(0.5, uStructured));
      vec3 col = mix(uBg, vColor, mixAmt);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const sharedUniforms = {
    uAngleXW: { value: 0.5 },
    uAngleYW: { value: 0.3 },
    uAngleXZ: { value: 0.45 },
    uScale: { value: CUBE_SCALE },
    uPersp4D: { value: PERSP_4D },
    uLineThickness: { value: LINE_THICKNESS },
    uStructured: { value: STRUCTURED_CUBES ? 1.0 : 0.0 },
    uAspect: { value: 1.0 },
    uBg: { value: new THREE.Color(getActiveBg()) },
    uColors: { value: PALETTES[PALETTE_INDEX].colors.map(c => new THREE.Color(c)) },
  };

  // Optional architectural grid (mutable via G key / H menu)
  let showGrid = SHOW_GRID;
  const gridGroup = new THREE.Group();
  const gridMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12 });
  function buildGrid() {
    while (gridGroup.children.length) gridGroup.remove(gridGroup.children[0]);
    if (!showGrid) return;
    const w = LATTICE_COLS * cellSpacingX;
    const h = LATTICE_ROWS * cellSpacingY;
    const pts = [];
    for (let c = 0; c <= LATTICE_COLS; c++) {
      const x = -w / 2 + c * cellSpacingX;
      pts.push(new THREE.Vector3(x, -h / 2, -2), new THREE.Vector3(x, h / 2, -2));
    }
    for (let r = 0; r <= LATTICE_ROWS; r++) {
      const y = -h / 2 + r * cellSpacingY;
      pts.push(new THREE.Vector3(-w / 2, y, -2), new THREE.Vector3(w / 2, y, -2));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    gridGroup.add(new THREE.LineSegments(geo, gridMat));
  }
  scene.add(gridGroup);

  // Build 16 incomplete tesseract meshes using thick screen-space edge quads
  const cubeMeshes = [];
  for (let r = 0; r < LATTICE_ROWS; r++) {
    for (let c = 0; c < LATTICE_COLS; c++) {
      const idx = r * LATTICE_COLS + c;
      const subset = subsets[idx];
      const pos4 = [];
      const otherPos4 = [];
      const pos3 = [];
      const sides = [];
      const isEnds = [];
      const colIdx = [];
      const indices = [];
      let vCursor = 0;

      for (const ei of subset) {
        const [u, v, axis] = allEdges[ei];
        const vu = verts4D[u];
        const vv = verts4D[v];

        // 4 vertices per edge quad: (vu, -1), (vu, +1), (vv, -1), (vv, +1)
        pos4.push(
          vu[0], vu[1], vu[2], vu[3],
          vu[0], vu[1], vu[2], vu[3],
          vv[0], vv[1], vv[2], vv[3],
          vv[0], vv[1], vv[2], vv[3]
        );
        otherPos4.push(
          vv[0], vv[1], vv[2], vv[3],
          vv[0], vv[1], vv[2], vv[3],
          vu[0], vu[1], vu[2], vu[3],
          vu[0], vu[1], vu[2], vu[3]
        );
        pos3.push(
          vu[0], vu[1], vu[2],
          vu[0], vu[1], vu[2],
          vv[0], vv[1], vv[2],
          vv[0], vv[1], vv[2]
        );
        sides.push(-1, 1, -1, 1);
        isEnds.push(0, 0, 1, 1);
        colIdx.push(axis, axis, axis, axis);
        indices.push(vCursor, vCursor + 1, vCursor + 2, vCursor + 2, vCursor + 1, vCursor + 3);
        vCursor += 4;
      }

      const geo = new THREE.BufferGeometry();
      geo.setIndex(indices);
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos3, 3));
      geo.setAttribute("aPos4", new THREE.Float32BufferAttribute(pos4, 4));
      geo.setAttribute("aOtherPos4", new THREE.Float32BufferAttribute(otherPos4, 4));
      geo.setAttribute("aSide", new THREE.Float32BufferAttribute(sides, 1));
      geo.setAttribute("aIsEnd", new THREE.Float32BufferAttribute(isEnds, 1));
      geo.setAttribute("aColorIdx", new THREE.Float32BufferAttribute(colIdx, 1));

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uAngleXW: sharedUniforms.uAngleXW,
          uAngleYW: sharedUniforms.uAngleYW,
          uAngleXZ: { value: 0.35 + (idx % 4) * 0.2 },
          uScale: sharedUniforms.uScale,
          uPersp4D: sharedUniforms.uPersp4D,
          uLineThickness: sharedUniforms.uLineThickness,
          uStructured: sharedUniforms.uStructured,
          uAspect: sharedUniforms.uAspect,
          uCubeColor: { value: new THREE.Color(PALETTES[PALETTE_INDEX].colors[CUBE_COLOR_INDEX % 5]) },
          uBg: sharedUniforms.uBg,
          uColors: sharedUniforms.uColors,
        },
        vertexShader: vertShader,
        fragmentShader: fragShader,
        side: THREE.DoubleSide,
      });

      const grp = new THREE.Group();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      grp.add(mesh);

      const x = (c - (LATTICE_COLS - 1) / 2) * cellSpacingX;
      const y = ((LATTICE_ROWS - 1) / 2 - r) * cellSpacingY;
      grp.position.set(x, y, 0);
      scene.add(grp);

      // Randomized messy heap landing height near bottom of canvas (scaled by CUBE_SCALE)
      const sizeRatio = CUBE_SCALE / 0.72;
      const pileOffsetY = (0.65 + (r * 0.16) + rng() * 1.15) * sizeRatio;
      cubeMeshes.push({
        grp,
        mat,
        row: r,
        col: c,
        homeX: x,
        homeY: y,
        phase: idx * 0.14,
        state: "grid",       // "grid" | "falling" | "down" | "resetting"
        vx: 0,
        vy: 0,
        rotZ: 0,
        angVel: 0,
        bounces: 0,
        pileOffsetY,
        floorY: -viewHalfH + pileOffsetY,
        resetStartX: x,
        resetStartY: y,
        resetStartRotZ: 0,
      });
    }
  }
  layoutReady = true;
  resize();

  function applyPalette() {
    const bg = getActiveBg();
    scene.background = new THREE.Color(bg);
    sharedUniforms.uBg.value.setHex(bg);
    const p = PALETTES[PALETTE_INDEX];
    for (let i = 0; i < 5; i++) {
      sharedUniforms.uColors.value[i].setHex(p.colors[i]);
    }
    for (let i = 0; i < cubeMeshes.length; i++) {
      cubeMeshes[i].mat.uniforms.uCubeColor.value.setHex(p.colors[i % p.colors.length])
    }
    for (let i = 0; i < cubeMeshes.length; i++) {
      cubeMeshes[i].mat.uniforms.uCubeColor.value.setHex(p.colors[CUBE_COLOR_INDEX % p.colors.length]);
    }
    gridMat.color.setHex(INVERT_BG ? 0xFFFFFF : 0x000000);
    gridMat.opacity = INVERT_BG ? 0.16 : 0.11;
  }
  applyPalette();

  // === POINTER INTERACTION (hover knocks cubes into a messy pile; drag rotates 4D) ===
  let isDragging = false;
  let dragDist = 0;
  let lastX = 0, lastY = 0;
  let dragXW = 0, dragYW = 0;
  let resetWaitTimer = 0;
  let isResetting = false;
  let resetElapsed = 0;
  let autoDropTimer = 0;
  let autoDropActive = false;
  let autoDropStaggerTimer = 0;
  let autoDropQueue = [];

  function startAutoDropCascade() {
    const remaining = [];
    for (let i = 0; i < cubeMeshes.length; i++) {
      if (cubeMeshes[i].state === "grid") remaining.push(i);
    }
    if (!remaining.length) return;
    // Shuffle drop order with seeded PRNG
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = remaining[i]; remaining[i] = remaining[j]; remaining[j] = tmp;
    }
    autoDropQueue = remaining;
    autoDropActive = true;
    autoDropStaggerTimer = 0;
  }

  function triggerResetNow() {
    autoDropActive = false;
    autoDropQueue = [];
    autoDropTimer = 0;
    resetWaitTimer = 0;
    isResetting = true;
    resetElapsed = 0;
    for (let i = 0; i < cubeMeshes.length; i++) {
      const item = cubeMeshes[i];
      item.state = "resetting";
      item.resetStartX = item.grp.position.x;
      item.resetStartY = item.grp.position.y;
      item.resetStartRotZ = item.rotZ;
    }
  }

  function clientToWorld(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    return { x: nx * viewHalfW, y: ny * viewHalfH };
  }

  function dropCube(item, kickX) {
    if (item.state !== "grid") return;
    item.state = "falling";
    item.vx = (kickX || 0) * 1.6 + (rng() - 0.5) * 3.4;
    item.vy = 1.2 + rng() * 1.8; // tiny pop before falling
    item.angVel = (rng() - 0.5) * 6.5;
    item.bounces = 0;
    item.floorY = -viewHalfH + item.pileOffsetY;
    item.grp.position.z = (rng() - 0.5) * 0.8;
  }

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.target !== renderer.domElement) return;
    isDragging = true;
    dragDist = 0;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragDist += Math.hypot(dx, dy);
      dragXW += dx * 0.008;
      dragYW += dy * 0.008;
    }

    // Hover over canvas knocks nearby cubes loose into the messy pile
    if (isResetting || e.target !== renderer.domElement) return;
    const wPos = clientToWorld(e.clientX, e.clientY);
    if (!wPos) return;
    for (let i = 0; i < cubeMeshes.length; i++) {
      const item = cubeMeshes[i];
      if (item.state !== "grid") continue;
      const dx = item.grp.position.x - wPos.x;
      const dy = item.grp.position.y - wPos.y;
      if (dx * dx + dy * dy < DROP_TRIGGER_RADIUS * DROP_TRIGGER_RADIUS) {
        dropCube(item, dx);
      }
    }
  });
  window.addEventListener("pointerup", (e) => {
    const wasDragging = isDragging;
    isDragging = false;
    if (wasDragging && e.target === renderer.domElement && dragDist < 6) {
      PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
      applyPalette();
    }
  });

  // === OPTIONAL VIDEO RECORDING ===
  let recorder = null;
  if (RECORD_VIDEO && typeof MediaRecorder !== "undefined" && renderer.domElement.captureStream) {
    const stream = renderer.domElement.captureStream(ANIMATION_SPEED);
    recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    const chunks = [];
    recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
    recorder.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
      const a = document.createElement("a");
      a.href = url; a.download = "sketch2-1-incomplete-open-cubes-4d.webm"; a.click();
    };
    recorder.start();
  }

  // === ANIMATION LOOP (exact seamless 450-frame cycle) ===
  let frameCount = 0;
  let simTime = 0;
  let lastNow = performance.now();
  const TAU = Math.PI * 2.0;
  const LOOP_SECONDS = MAX_FRAMES / ANIMATION_SPEED; // 450 / 30 = 15.0s exact seamless loop
  let loopElapsed = 0;
  let prevU = 0;

  // Deterministic drop schedule within the 450-frame loop (fractions of LOOP_SECONDS)
  const LOOP_DROP_START = 0.20;
  const LOOP_DROP_END = 0.44;
  const autoDropTriggerU = [];
  const dropOrder = Array.from({ length: cubeMeshes.length }, (_, i) => i);
  for (let i = dropOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = dropOrder[i]; dropOrder[i] = dropOrder[j]; dropOrder[j] = tmp;
  }
  for (let i = 0; i < dropOrder.length; i++) {
    const frac = dropOrder.length > 1 ? i / (dropOrder.length - 1) : 0;
    autoDropTriggerU[dropOrder[i]] = LOOP_DROP_START + frac * (LOOP_DROP_END - LOOP_DROP_START);
  }
  const LOOP_RESET_START = 0.84;

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) {
      if (recorder && recorder.state === "recording") recorder.stop();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    simTime += dt;
    loopElapsed = SAVE_FRAMES
      ? (frameCount / ANIMATION_SPEED)
      : (loopElapsed + dt);
    const u = (loopElapsed % LOOP_SECONDS) / LOOP_SECONDS;
    const angle = u * TAU;
    frameCount++;

    // Exact integer turns so frame 0 === frame 450 seamlessly
    sharedUniforms.uAngleXW.value = angle * ROT_XW_TURNS + dragXW;
    sharedUniforms.uAngleYW.value = angle * ROT_YW_TURNS + dragYW;

    // Trigger each cube's scheduled auto-drop as u crosses its slot inside the 450-frame loop
    if (AUTO_DROP_SECONDS > 0) {
      for (let i = 0; i < cubeMeshes.length; i++) {
        const tU = autoDropTriggerU[i];
        const crossed = prevU <= u ? (prevU < tU && u >= tU) : (tU > prevU || tU <= u);
        if (crossed && cubeMeshes[i].state === "grid") {
          dropCube(cubeMeshes[i], (rng() - 0.5) * 1.4);
        }
      }
      // Begin smooth reset back to home grid so all cubes land cleanly at u = 1.0 (=== 0.0)
      if (!isResetting && prevU < LOOP_RESET_START && u >= LOOP_RESET_START) {
        triggerResetNow();
      }
    }
    prevU = u;

    // Update 4D rotations, falling physics pile, and reset animation
    let downCount = 0;
    for (let i = 0; i < cubeMeshes.length; i++) {
      const item = cubeMeshes[i];
      item.mat.uniforms.uAngleXZ.value = 0.35 + angle * ROT_XZ_TURNS + item.phase;

      if (isResetting) {
        const p = Math.min(1, resetElapsed / RESET_DURATION);
        const ease = p * p * (3 - 2 * p);
        item.grp.position.x = item.resetStartX + (item.homeX - item.resetStartX) * ease;
        item.grp.position.y = item.resetStartY + (item.homeY - item.resetStartY) * ease;
        item.grp.position.z *= (1 - ease);
        item.rotZ = item.resetStartRotZ * (1 - ease);
        item.grp.rotation.z = item.rotZ;
        if (p >= 1) {
          item.state = "grid";
          item.grp.position.set(item.homeX, item.homeY, 0);
          item.grp.rotation.z = 0;
          item.rotZ = 0;
          item.vx = 0;
          item.vy = 0;
          item.angVel = 0;
        }
      } else if (item.state === "falling") {
        item.vy -= GRAVITY * dt;
        item.grp.position.x += item.vx * dt;
        item.grp.position.y += item.vy * dt;
        item.rotZ += item.angVel * dt;
        item.grp.rotation.z = item.rotZ;

        // Soft horizontal walls so the messy pile stays visible on canvas (scaled by CUBE_SCALE)
        const wallX = Math.max(0.2, viewHalfW - 0.85 * (CUBE_SCALE / 0.72));
        if (item.grp.position.x < -wallX) {
          item.grp.position.x = -wallX;
          item.vx = Math.abs(item.vx) * 0.55;
        } else if (item.grp.position.x > wallX) {
          item.grp.position.x = wallX;
          item.vx = -Math.abs(item.vx) * 0.55;
        }

        // Floor bounce into messy bottom heap
        if (item.grp.position.y <= item.floorY) {
          item.grp.position.y = item.floorY;
          if (Math.abs(item.vy) > 1.4 && item.bounces < 3) {
            item.vy = -item.vy * BOUNCE;
            item.vx *= 0.68;
            item.angVel *= 0.55;
            item.bounces++;
          } else {
            item.vy = 0;
            item.vx = 0;
            item.angVel = 0;
            item.state = "down";
          }
        }
      }

      if (item.state === "down") downCount++;
    }

    if (isResetting) {
      resetElapsed += dt;
      if (resetElapsed >= RESET_DURATION) {
        isResetting = false;
        resetElapsed = 0;
        resetWaitTimer = 0;
        autoDropTimer = 0;
        autoDropActive = false;
        autoDropQueue = [];
        for (let i = 0; i < cubeMeshes.length; i++) {
          const item = cubeMeshes[i];
          item.state = "grid";
          item.grp.position.set(item.homeX, item.homeY, 0);
          item.grp.rotation.z = 0;
          item.rotZ = 0;
          item.vx = 0;
          item.vy = 0;
          item.angVel = 0;
        }
      }
    } else if (downCount === cubeMeshes.length && AUTO_DROP_SECONDS <= 0) {
      resetWaitTimer += dt;
      if (resetWaitTimer >= RESET_WAIT_SECONDS) {
        triggerResetNow();
      }
    } else {
      resetWaitTimer = 0;
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  // === INFO OVERLAY (toggled with I key; no on-screen button) ===
  if (container.id === "canvas-container") {
    container.style.position = "relative";
  }
  const oldInfoBtn = document.getElementById("cc-info-btn");
  if (oldInfoBtn) oldInfoBtn.remove();
  const oldInfoOverlay = document.getElementById("cc-info-overlay");
  if (oldInfoOverlay) oldInfoOverlay.remove();

  const infoOverlay = document.createElement("div");
  infoOverlay.id = "cc-info-overlay";
  infoOverlay.style.cssText = [
    "position:absolute",
    "top:12px",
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
  infoTitle.textContent = "Incomplete Open Cubes in 4D";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "A grid of partial cube frames rotates smoothly in space. They drop into a messy pile at the bottom then reset back into the grid. Drag to steer the rotation or click to cycle palettes.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt worked out all 122 3D open cubes by hand in 1974—rotating 4D cubes smoothly on screen wasn't possible in his lifetime before 2007. He also loved strict, tidy order and would never have allowed his cubes to fall into a messy pile.",
  };
  const lewittEl = document.createElement("div");
  lewittEl.style.cssText = "font-size:10.5px;color:#d6dce6;background:rgba(240,180,41,0.08);border-left:2px solid #f0b429;padding:6px 8px;border-radius:0 4px 4px 0;";
  const lewittLabel = document.createElement("span");
  lewittLabel.textContent = "Why Sol LeWitt would never / couldn't yet: ";
  lewittLabel.style.cssText = "color:#f0b429;font-weight:600;";
  lewittEl.appendChild(lewittLabel);
  lewittEl.appendChild(document.createTextNode(meta.lewittNote));
  infoOverlay.appendChild(lewittEl);

  let infoOpen = false;
  function toggleInfo() {
    infoOpen = !infoOpen;
    infoOverlay.style.display = infoOpen ? "flex" : "none";
  }

  infoOverlay.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  infoOverlay.addEventListener("click", (e) => { e.stopPropagation(); });

  // === KEYBOARD ACTION MENU (toggled with H key; no on-screen button) ===
  const oldHint = document.getElementById("cc-action-hint");
  if (oldHint) oldHint.remove();
  const oldMenu = document.getElementById("cc-action-menu");
  if (oldMenu) oldMenu.remove();

  const menuEl = document.createElement("div");
  menuEl.id = "cc-action-menu";
  menuEl.style.cssText = [
    "position:absolute",
    "top:12px",
    "right:12px",
    "z-index:21",
    "width:240px",
    "display:none",
    "flex-direction:column",
    "gap:6px",
    "background:rgba(15,16,18,0.88)",
    "color:#e8eaed",
    "border:1px solid rgba(255,255,255,0.18)",
    "border-radius:8px",
    "padding:10px 12px",
    "font:11px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace",
    "backdrop-filter:blur(10px)",
    "box-shadow:0 12px 30px rgba(0,0,0,0.45)",
  ].join(";");

  const menuTitle = document.createElement("div");
  menuTitle.textContent = "KEYBOARD ACTIONS (H to close)";
  menuTitle.style.cssText = "font-weight:600;font-size:10px;letter-spacing:0.08em;color:#f0b429;margin-bottom:2px;";
  menuEl.appendChild(menuTitle);

  function toggleStyleMode() {
    sharedUniforms.uStructured.value = sharedUniforms.uStructured.value > 0.5 ? 0.0 : 1.0;
  }

  const menuRows = [
    { key: "S", label: "Calligraphic / Structured", action: toggleStyleMode },
    { key: "D", label: "Drop All Cubes", action: startAutoDropCascade },
    { key: "R", label: "Reset Grid Now", action: triggerResetNow },
    { key: "P / Click", label: "Cycle Palette", action: () => { PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length; applyPalette(); } },
    { key: "I", label: "Toggle Info", action: toggleInfo },
    { key: "H", label: "Toggle Menu", action: () => { toggleMenu(); } },
  ];

  menuRows.forEach((row) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.style.cssText = [
      "display:flex",
      "align-items:center",
      "justify-content:space-between",
      "gap:8px",
      "width:100%",
      "background:rgba(255,255,255,0.05)",
      "color:#e8eaed",
      "border:1px solid rgba(255,255,255,0.10)",
      "border-radius:5px",
      "padding:5px 8px",
      "font:inherit",
      "cursor:pointer",
      "text-align:left",
    ].join(";");
    const k = document.createElement("span");
    k.textContent = row.key;
    k.style.color = "#f0b429";
    const lbl = document.createElement("span");
    lbl.textContent = row.label;
    lbl.style.color = "#d6d9df";
    btn.appendChild(k);
    btn.appendChild(lbl);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      row.action();
      updateMenuStatus();
    });
    menuEl.appendChild(btn);
  });

  const menuStatus = document.createElement("div");
  menuStatus.style.cssText = "margin-top:4px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.12);font-size:10px;color:#9aa0a6;";
  menuEl.appendChild(menuStatus);

  function updateMenuStatus() {
    const mode = sharedUniforms.uStructured.value > 0.5 ? "Structured" : "Calligraphic";
    menuStatus.textContent = mode + " | Auto-drop: " + AUTO_DROP_SECONDS + "s | " + PALETTES[PALETTE_INDEX].name;
  }

  let menuOpen = false;
  function toggleMenu() {
    menuOpen = !menuOpen;
    menuEl.style.display = menuOpen ? "flex" : "none";
    updateMenuStatus();
  }

  menuEl.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  menuEl.addEventListener("click", (e) => { e.stopPropagation(); });

  window.addEventListener("keydown", (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "i" || e.key === "I") {
      e.preventDefault();
      toggleInfo();
    } else if (e.key === "h" || e.key === "H") {
      e.preventDefault();
      toggleMenu();
    } else if (e.key === "s" || e.key === "S") {
      toggleStyleMode();
      updateMenuStatus();
    } else if (e.key === "d" || e.key === "D") {
      startAutoDropCascade();
      updateMenuStatus();
    } else if (e.key === "r" || e.key === "R") {
      triggerResetNow();
      updateMenuStatus();
    } else if (e.key === "p" || e.key === "P") {
      PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
      applyPalette();
      updateMenuStatus();
    }
  });

  container.appendChild(infoOverlay);
  container.appendChild(menuEl);
  updateMenuStatus();
})();
