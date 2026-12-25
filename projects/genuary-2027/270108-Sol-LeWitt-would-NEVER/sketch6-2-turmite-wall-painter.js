/*
 * 6-2. 2D Turmite Wall Painter
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js multi-state Turmite mutating its own state table."
 * Version: 2026.12.25.12.05.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 6022027; // Default: 6022027
  const MAX_WIDTH = 800; // Default: 800
  const MAX_HEIGHT = 800; // Default: 800
  const PADDING = 40; // Default: 40
  const INVERT_BG = false; // Default: false
  const MAX_FRAMES = 900; // Default: 900
  const SAVE_FRAMES = false; // Default: false
  const ANIMATION_SPEED = 30; // Default: 30
  const RECORD_VIDEO = false; // Default: false
  let PALETTE_INDEX = 0; // Default: 0
  const SHOW_GRID = false; // Default: false

  const GRID_SIZE = 36; // Default: 36
  const NUM_STATES = 3; // Default: 3
  const NUM_COLORS = 5; // Default: 5
  const STEPS_PER_FRAME = 6; // Default: 6
  const MUTATE_EVERY = 200; // Default: 200

  // === PRNG (Mulberry32) ===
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

  // === PALETTES ===
  const PALETTES = [
    // 0: LeWitt Primary (Adobe Kuler)
    { bg: "#F5F2EB", fg: "#1C1C1C", colors: ["#E8E3D9", "#D62828", "#003049", "#F77F00", "#FCBF49"] },
    // 1: Terracotta Studio (Adobe Kuler)
    { bg: "#F4EFEA", fg: "#262220", colors: ["#E5DDD5", "#C85A32", "#2F4858", "#8AB17D", "#E9C46A"] },
    // 2: Nordic Blueprint (Adobe Kuler)
    { bg: "#EDF2F4", fg: "#1D2D44", colors: ["#DCE3E8", "#3E5C76", "#748CAB", "#E63946", "#1D2D44"] },
    // 3: Desert Modern (Adobe Kuler)
    { bg: "#F7F3EC", fg: "#2C2A29", colors: ["#E9E1D3", "#B56576", "#6D597A", "#355070", "#EAAC8B"] },
    // 4: Kyoto Lacquer (Adobe Kuler)
    { bg: "#F3EFE8", fg: "#1A1817", colors: ["#E4DDD2", "#9B2226", "#005F73", "#CA6702", "#0A9396"] },
    // 5: Grayscale
    { bg: "#F2F2F2", fg: "#111111", colors: ["#E0E0E0", "#B0B0B0", "#808080", "#4D4D4D", "#1E1E1E"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", colors: ["#FFFFFF", "#000000", "#FFFFFF", "#000000", "#000000"] }
  ];

  function getPalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p.fg : p.bg,
      fg: INVERT_BG ? p.bg : p.fg,
      colors: p.colors
    };
  }

  function getCanvasSize() {
    const isMobile =
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true";
    if (isMobile) return { w: 480, h: 800 };
    const w = Math.min(MAX_WIDTH, window.innerWidth - PADDING * 2);
    const h = Math.min(MAX_HEIGHT, window.innerHeight - PADDING * 2);
    return { w: Math.max(320, w), h: Math.max(320, h) };
  }

  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    const existing = container.querySelector("canvas");
    if (existing) existing.remove();
  }

  const initSize = getCanvasSize();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(initSize.w, initSize.h);
  container.appendChild(renderer.domElement);

  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const frustum = 22;
  const aspect = initSize.w / initSize.h;
  const camera = new THREE.OrthographicCamera(
    (-frustum * aspect) / 2,
    (frustum * aspect) / 2,
    frustum / 2,
    -frustum / 2,
    0.1,
    100
  );
  camera.position.set(18, 22, 18);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.78));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.55);
  dirLight.position.set(12, 24, 8);
  scene.add(dirLight);

  if (SHOW_GRID) {
    const gridHelper = new THREE.GridHelper(GRID_SIZE * 0.52, GRID_SIZE, 0x888888, 0xcccccc);
    gridHelper.position.y = -0.1;
    scene.add(gridHelper);
  }

  // === TURMITE GRID (InstancedMesh) ===
  const totalCells = GRID_SIZE * GRID_SIZE;
  const tileGeo = new THREE.BoxGeometry(0.46, 0.25, 0.46);
  const tileMat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05 });
  const tileMesh = new THREE.InstancedMesh(tileGeo, tileMat, totalCells);
  scene.add(tileMesh);

  const grid = new Uint8Array(totalCells);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const half = (GRID_SIZE - 1) * 0.5;

  // Turmite marker
  const antMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.75, 4),
    new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.2 })
  );
  antMesh.rotation.x = Math.PI;
  scene.add(antMesh);

  // Transition table: [state][color] -> { writeColor, turn (-1, 0, 1, 2), nextState }
  const table = [];
  for (let s = 0; s < NUM_STATES; s++) {
    const row = [];
    for (let c = 0; c < NUM_COLORS; c++) {
      row.push({
        writeColor: (c + 1 + s) % NUM_COLORS,
        turn: rng() < 0.5 ? 1 : -1,
        nextState: (s + (c % 2)) % NUM_STATES
      });
    }
    table.push(row);
  }

  let antX = Math.floor(GRID_SIZE / 2);
  let antY = Math.floor(GRID_SIZE / 2);
  let antDir = 0; // 0:N, 1:E, 2:S, 3:W
  let antState = 0;
  let totalSteps = 0;

  const DX = [0, 1, 0, -1];
  const DY = [-1, 0, 1, 0];

  function updateCellVisual(idx) {
    const pal = getPalette();
    const gx = idx % GRID_SIZE;
    const gy = Math.floor(idx / GRID_SIZE);
    const val = grid[idx];
    const h = 0.2 + val * 0.22;
    dummy.position.set((gx - half) * 0.52, h * 0.5, (gy - half) * 0.52);
    dummy.scale.set(1, h / 0.25, 1);
    dummy.updateMatrix();
    tileMesh.setMatrixAt(idx, dummy.matrix);
    tmpColor.set(pal.colors[val % pal.colors.length]);
    tileMesh.setColorAt(idx, tmpColor);
  }

  function refreshAllTiles() {
    const pal = getPalette();
    scene.background = new THREE.Color(pal.bg);
    antMesh.material.color.set(pal.fg);
    for (let i = 0; i < totalCells; i++) updateCellVisual(i);
    tileMesh.instanceMatrix.needsUpdate = true;
    if (tileMesh.instanceColor) tileMesh.instanceColor.needsUpdate = true;
  }
  refreshAllTiles();

  function mutateTable() {
    // Sample local density around ant
    let density = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = (antX + dx + GRID_SIZE) % GRID_SIZE;
        const ny = (antY + dy + GRID_SIZE) % GRID_SIZE;
        if (grid[ny * GRID_SIZE + nx] > 0) density++;
      }
    }
    const s = Math.floor(rng() * NUM_STATES);
    const c = Math.floor(rng() * NUM_COLORS);
    const entry = table[s][c];
    entry.turn = density > 12 ? -entry.turn : (entry.turn === 1 ? 0 : 1);
    entry.writeColor = (entry.writeColor + 1 + Math.floor(rng() * (NUM_COLORS - 1))) % NUM_COLORS;
    entry.nextState = (entry.nextState + 1) % NUM_STATES;
  }

  function stepTurmite() {
    const idx = antY * GRID_SIZE + antX;
    const curColor = grid[idx];
    const rule = table[antState][curColor];
    grid[idx] = rule.writeColor;
    updateCellVisual(idx);

    antDir = (antDir + rule.turn + 4) % 4;
    antState = rule.nextState;
    antX = (antX + DX[antDir] + GRID_SIZE) % GRID_SIZE;
    antY = (antY + DY[antDir] + GRID_SIZE) % GRID_SIZE;
    totalSteps++;

    if (totalSteps % MUTATE_EVERY === 0) {
      mutateTable();
    }
  }

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    mutateTable();
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    refreshAllTiles();
  });

  function handleResize() {
    const { w, h } = getCanvasSize();
    const asp = w / h;
    camera.left = (-frustum * asp) / 2;
    camera.right = (frustum * asp) / 2;
    camera.top = frustum / 2;
    camera.bottom = -frustum / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  let frame = 0;
  function animate() {
    if (SAVE_FRAMES && frame >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    for (let i = 0; i < STEPS_PER_FRAME; i++) stepTurmite();
    tileMesh.instanceMatrix.needsUpdate = true;
    if (tileMesh.instanceColor) tileMesh.instanceColor.needsUpdate = true;

    const curH = 0.2 + grid[antY * GRID_SIZE + antX] * 0.22;
    antMesh.position.set((antX - half) * 0.52, curH + 0.65, (antY - half) * 0.52);
    antMesh.rotation.y = (frame / ANIMATION_SPEED) * 2.0;

    renderer.render(scene, camera);
    frame++;
  }

  animate();

  // === INFO OVERLAY (toggled with I) ===
  {
    const infoContainer = document.getElementById("canvas-container") || document.body;
    infoContainer.style.position = "relative";

    const existingBtn = document.getElementById("cc-info-btn");
    if (existingBtn) existingBtn.remove();
    const existingOverlay = document.getElementById("cc-info-overlay");
    if (existingOverlay) existingOverlay.remove();

    const INFO_TITLE = "6-2. 2D Turmite Wall Painter";
    const INFO_PROMPT = "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js multi-state Turmite mutating its own state table.";
    const INFO_DESC = "A tiny painter walks across a grid of flat colored tiles, turning and repainting each square it steps on. Every couple of hundred steps it tweaks its own turning rule, so neat checkerboards suddenly break into zigzags and blocky mazes. Click anywhere to make it switch up its rule right away.";
    const INFO_LEWITT = "Sol LeWitt’s written rules never changed from the first pencil mark to the last. Here, the little painter looks at the tiles it just painted and rewrites its own instructions as it goes.";

    const infoBtn = document.createElement("button");
    infoBtn.id = "cc-info-btn";
    infoBtn.type = "button";
    infoBtn.textContent = "I · Info";
    infoBtn.setAttribute("aria-expanded", "false");
    infoBtn.setAttribute("aria-controls", "cc-info-overlay");
    Object.assign(infoBtn.style, {
      position: "absolute",
      top: "12px",
      left: "12px",
      zIndex: "20",
      padding: "5px 10px",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "11px",
      letterSpacing: "0.04em",
      color: "#F4F1EA",
      background: "rgba(20, 20, 20, 0.72)",
      border: "1px solid rgba(255, 255, 255, 0.18)",
      borderRadius: "4px",
      cursor: "pointer",
      backdropFilter: "blur(6px)",
      WebkitBackdropFilter: "blur(6px)",
      userSelect: "none",
    });

    const infoOverlay = document.createElement("div");
    infoOverlay.id = "cc-info-overlay";
    Object.assign(infoOverlay.style, {
      position: "absolute",
      top: "44px",
      left: "12px",
      zIndex: "21",
      maxWidth: "340px",
      padding: "14px 16px",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: "12px",
      lineHeight: "1.5",
      color: "#F4F1EA",
      background: "rgba(18, 18, 18, 0.88)",
      border: "1px solid rgba(255, 255, 255, 0.16)",
      borderRadius: "6px",
      boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      display: "none",
    });

    const titleEl = document.createElement("div");
    titleEl.textContent = INFO_TITLE;
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#FFFFFF",
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: " + INFO_PROMPT;
    Object.assign(promptEl.style, {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "11px",
      fontStyle: "italic",
      color: "#CFCBC2",
      marginBottom: "8px",
    });

    const descEl = document.createElement("div");
    descEl.textContent = INFO_DESC;
    Object.assign(descEl.style, {
      color: "#E8E4DC",
      marginBottom: "10px",
    });

    const lewittEl = document.createElement("div");
    Object.assign(lewittEl.style, {
      color: "#D8D2C5",
      marginBottom: "10px",
      paddingTop: "8px",
      borderTop: "1px solid rgba(255, 255, 255, 0.10)",
    });
    const lewittLabel = document.createElement("div");
    lewittLabel.textContent = "Why Sol LeWitt would never / couldn’t yet:";
    Object.assign(lewittLabel.style, {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "10px",
      letterSpacing: "0.04em",
      color: "#E0A86B",
      marginBottom: "3px",
      textTransform: "uppercase",
    });
    const lewittBody = document.createElement("div");
    lewittBody.textContent = INFO_LEWITT;
    lewittEl.appendChild(lewittLabel);
    lewittEl.appendChild(lewittBody);

    const footerEl = document.createElement("div");
    footerEl.textContent = "Press I to close · Click canvas to cycle palette";
    Object.assign(footerEl.style, {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "10px",
      color: "#A8A39A",
      borderTop: "1px solid rgba(255, 255, 255, 0.12)",
      paddingTop: "8px",
    });

    infoOverlay.appendChild(titleEl);
    infoOverlay.appendChild(promptEl);
    infoOverlay.appendChild(descEl);
    infoOverlay.appendChild(lewittEl);
    infoOverlay.appendChild(footerEl);

    function toggleInfoOverlay() {
      const open = infoOverlay.style.display === "none";
      infoOverlay.style.display = open ? "block" : "none";
      infoBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    infoBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    infoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleInfoOverlay();
    });
    infoOverlay.addEventListener("pointerdown", (e) => e.stopPropagation());
    infoOverlay.addEventListener("click", (e) => e.stopPropagation());

    window.addEventListener("keydown", (e) => {
      const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "i" || e.key === "I") {
        toggleInfoOverlay();
      }
    });

    infoContainer.appendChild(infoBtn);
    infoContainer.appendChild(infoOverlay);
  }
})();
