/**
 * 5-14: Predator-Prey Geometric Ecosystem
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js minimalist shapes playing rock-paper-scissors on a grid."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 51408; // default: 51408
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

  const GRID_SIZE = 14; // default: 14
  const STEP_INTERVAL = 0.22; // default: 0.22
  const FLIP_DURATION = 0.28; // default: 0.28
  const TILE_DEPTH = 0.18; // default: 0.18
  const PREDATOR_THRESHOLD = 3; // default: 3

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
  const rand = createPRNG(SEED);

  // === PALETTES ===
  const PALETTES = [
    // 0: LeWitt Primary Wall (Adobe Kuler)
    { bg: "#F4F1EA", fg: "#1C1C1C", accents: ["#D93829", "#1E5AA8", "#E6B422", "#3A3A3A"] },
    // 1: Bauhaus Construct (Adobe Kuler)
    { bg: "#EFECE6", fg: "#191919", accents: ["#C83E2B", "#264E86", "#E5A93B", "#525252"] },
    // 2: Swiss Modernist (Adobe Kuler)
    { bg: "#F7F5F0", fg: "#141414", accents: ["#E04F33", "#1A759F", "#F2C14E", "#2B2D42"] },
    // 3: Architectural Ochre (Adobe Kuler)
    { bg: "#F2EDE4", fg: "#231F20", accents: ["#B84A39", "#2E5E6E", "#D99B26", "#4A4E69"] },
    // 4: Cobalt & Vermilion (Adobe Kuler)
    { bg: "#F5F3EE", fg: "#121212", accents: ["#E63946", "#1D3557", "#F4A261", "#457B9D"] },
    // 5: Grayscale
    { bg: "#EDEDED", fg: "#1A1A1A", accents: ["#333333", "#737373", "#B0B0B0", "#4D4D4D"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", accents: ["#000000", "#000000", "#000000", "#000000"] }
  ];

  function getActiveColors() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p.fg : p.bg,
      fg: INVERT_BG ? p.bg : p.fg,
      accents: p.accents
    };
  }

  // === RESPONSIVE SIZING ===
  function isMobileView() {
    return (
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true"
    );
  }

  function getCanvasSize() {
    if (isMobileView()) {
      return { width: 480, height: 800 };
    }
    const maxW = Math.min(window.innerWidth || MAX_WIDTH, MAX_WIDTH);
    const maxH = Math.min(window.innerHeight || MAX_HEIGHT, MAX_HEIGHT);
    const side = Math.max(320, Math.min(maxW, maxH));
    return { width: side, height: side };
  }

  // === SCENE & RENDERER ===
  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    while (container.firstChild) container.removeChild(container.firstChild);
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, -1.8, 17.5);
  camera.lookAt(0, 0, 0);

  // Lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.65);
  dirLight.position.set(6, 9, 12);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 35;
  dirLight.shadow.camera.left = -9;
  dirLight.shadow.camera.right = 9;
  dirLight.shadow.camera.top = 9;
  dirLight.shadow.camera.bottom = -9;
  scene.add(dirLight);

  // Architectural wall backing
  const wallSize = 11.4;
  const wallGeo = new THREE.PlaneGeometry(wallSize, wallSize);
  const wallMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.0 });
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);
  wallMesh.position.z = -0.25;
  wallMesh.receiveShadow = true;
  scene.add(wallMesh);

  // Optional grid lines
  const gridGroup = new THREE.Group();
  const gridMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.2 });
  const cellSpan = (wallSize - 1.0) / GRID_SIZE;
  const halfSpan = (cellSpan * GRID_SIZE) / 2;
  for (let i = 0; i <= GRID_SIZE; i++) {
    const pos = -halfSpan + i * cellSpan;
    const hGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-halfSpan, pos, -0.22),
      new THREE.Vector3(halfSpan, pos, -0.22)
    ]);
    const vGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(pos, -halfSpan, -0.22),
      new THREE.Vector3(pos, halfSpan, -0.22)
    ]);
    gridGroup.add(new THREE.Line(hGeo, gridMat));
    gridGroup.add(new THREE.Line(vGeo, gridMat));
  }
  gridGroup.visible = SHOW_GRID;
  scene.add(gridGroup);

  // === SHAPE GEOMETRIES (0: Square, 1: Triangle, 2: Circle) ===
  const shapeRadius = cellSpan * 0.38;
  const extrudeOpts = { depth: TILE_DEPTH, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 2 };

  // Square
  const sqShape = new THREE.Shape();
  sqShape.moveTo(-shapeRadius, -shapeRadius);
  sqShape.lineTo(shapeRadius, -shapeRadius);
  sqShape.lineTo(shapeRadius, shapeRadius);
  sqShape.lineTo(-shapeRadius, shapeRadius);
  sqShape.closePath();
  const squareGeo = new THREE.ExtrudeGeometry(sqShape, extrudeOpts);
  squareGeo.center();

  // Triangle
  const triShape = new THREE.Shape();
  const triR = shapeRadius * 1.18;
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3 + Math.PI / 2;
    const tx = Math.cos(ang) * triR;
    const ty = Math.sin(ang) * triR;
    if (i === 0) triShape.moveTo(tx, ty);
    else triShape.lineTo(tx, ty);
  }
  triShape.closePath();
  const triangleGeo = new THREE.ExtrudeGeometry(triShape, extrudeOpts);
  triangleGeo.center();

  // Circle
  const cirShape = new THREE.Shape();
  cirShape.absarc(0, 0, shapeRadius * 1.02, 0, Math.PI * 2, false);
  const circleGeo = new THREE.ExtrudeGeometry(cirShape, extrudeOpts);
  circleGeo.center();

  const shapeGeos = [squareGeo, triangleGeo, circleGeo];
  const shapeMats = [
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 }),
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 }),
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 })
  ];

  // === GRID STATE ===
  // Cyclic RPS: 0 (Square) beats 1 (Triangle), 1 beats 2 (Circle), 2 beats 0 (Square)
  const totalCells = GRID_SIZE * GRID_SIZE;
  const cells = [];
  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      // Seed spiral-friendly clusters
      const dx = c - GRID_SIZE / 2;
      const dy = r - GRID_SIZE / 2;
      const angle = Math.atan2(dy, dx) + Math.PI;
      const baseType = Math.floor(((angle / (Math.PI * 2)) * 3 + rand() * 0.45) % 3);

      const mesh = new THREE.Mesh(shapeGeos[baseType], shapeMats[baseType]);
      const px = -halfSpan + (c + 0.5) * cellSpan;
      const py = halfSpan - (r + 0.5) * cellSpan;
      mesh.position.set(px, py, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { row: r, col: c };
      boardGroup.add(mesh);

      cells.push({
        row: r,
        col: c,
        type: baseType,
        nextType: baseType,
        flipT: 1,
        mesh,
        phase: rand() * Math.PI * 2
      });
    }
  }

  function applyPalette() {
    const colors = getActiveColors();
    scene.background = new THREE.Color(colors.bg);
    wallMat.color.set(colors.bg);
    gridMat.color.set(colors.fg);
    for (let i = 0; i < 3; i++) {
      shapeMats[i].color.set(colors.accents[i % colors.accents.length]);
    }
  }
  applyPalette();

  // === SIMULATION STEP ===
  function stepEcosystem() {
    for (let i = 0; i < totalCells; i++) {
      const cell = cells[i];
      const predator = (cell.type + 2) % 3; // 2 beats 0, 0 beats 1, 1 beats 2
      let predatorCount = 0;

      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = (cell.row + dr + GRID_SIZE) % GRID_SIZE;
          const nc = (cell.col + dc + GRID_SIZE) % GRID_SIZE;
          if (cells[nr * GRID_SIZE + nc].type === predator) {
            predatorCount++;
          }
        }
      }

      if (predatorCount >= PREDATOR_THRESHOLD) {
        cell.nextType = predator;
      } else {
        cell.nextType = cell.type;
      }
    }

    for (let i = 0; i < totalCells; i++) {
      const cell = cells[i];
      if (cell.nextType !== cell.type) {
        cell.type = cell.nextType;
        cell.flipT = 0;
        cell.mesh.geometry = shapeGeos[cell.type];
        cell.mesh.material = shapeMats[cell.type];
      }
    }
  }

  // === INTERACTION ===
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let paintType = 0;

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;

    // Cycle palette on canvas click
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();

    // Paint a 3x3 cluster of the next shape type at clicked tile
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(boardGroup.children, false);
    if (hits.length > 0) {
      const { row, col } = hits[0].object.userData;
      paintType = (paintType + 1) % 3;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = (row + dr + GRID_SIZE) % GRID_SIZE;
          const nc = (col + dc + GRID_SIZE) % GRID_SIZE;
          const target = cells[nr * GRID_SIZE + nc];
          target.type = paintType;
          target.flipT = 0;
          target.mesh.geometry = shapeGeos[paintType];
          target.mesh.material = shapeMats[paintType];
        }
      }
    }
  });

  // === RESIZE ===
  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    camera.aspect = width / height;
    const dist = width < height ? 23.5 : 17.5;
    camera.position.set(0, -1.6, dist);
    camera.updateProjectionMatrix();
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let lastTime = performance.now();
  let stepAccum = 0;

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTime) / 1000) * (ANIMATION_SPEED / 30);
    lastTime = now;
    stepAccum += dt;

    if (stepAccum >= STEP_INTERVAL) {
      stepAccum -= STEP_INTERVAL;
      stepEcosystem();
    }

    const t = now * 0.001;
    boardGroup.rotation.y = Math.sin(t * 0.25) * 0.08;
    boardGroup.rotation.x = Math.cos(t * 0.2) * 0.05;

    for (let i = 0; i < totalCells; i++) {
      const cell = cells[i];
      if (cell.flipT < 1) {
        cell.flipT = Math.min(1, cell.flipT + dt / FLIP_DURATION);
        const ease = 1 - Math.pow(1 - cell.flipT, 3);
        cell.mesh.rotation.y = (1 - ease) * Math.PI;
        cell.mesh.position.z = Math.sin(ease * Math.PI) * 0.38;
      } else {
        cell.mesh.rotation.y = 0;
        cell.mesh.position.z = Math.sin(t * 1.4 + cell.phase) * 0.03;
      }
      cell.mesh.rotation.z = Math.sin(t * 0.6 + cell.phase) * 0.06;
    }

    renderer.render(scene, camera);
    frameCount++;
  }
  requestAnimationFrame(animate);

  // === INFO OVERLAY (toggled with I) ===
  (() => {
    const infoHost = document.getElementById("canvas-container") || document.body;
    infoHost.style.position = "relative";

    const prevBtn = document.getElementById("cc-info-btn");
    if (prevBtn) prevBtn.remove();
    const prevOverlay = document.getElementById("cc-info-overlay");
    if (prevOverlay) prevOverlay.remove();

    const btn = document.createElement("button");
    btn.id = "cc-info-btn";
    btn.type = "button";
    btn.textContent = "I · Info";
    Object.assign(btn.style, {
      position: "absolute",
      top: "12px",
      left: "12px",
      zIndex: "20",
      padding: "4px 10px",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "11px",
      letterSpacing: "0.04em",
      color: "rgba(255,255,255,0.92)",
      background: "rgba(18,18,18,0.68)",
      border: "1px solid rgba(255,255,255,0.22)",
      borderRadius: "4px",
      cursor: "pointer",
      backdropFilter: "blur(6px)",
      WebkitBackdropFilter: "blur(6px)"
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
      display: "none",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: "12px",
      lineHeight: "1.5",
      color: "rgba(255,255,255,0.94)",
      background: "rgba(16,16,18,0.86)",
      border: "1px solid rgba(255,255,255,0.18)",
      borderRadius: "8px",
      boxShadow: "0 8px 24px rgba(0,0,0,0.32)",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      textAlign: "left"
    });

    const titleEl = document.createElement("div");
    titleEl.textContent = "5-14 · Predator-Prey Geometric Ecosystem";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js minimalist shapes playing rock-paper-scissors on a grid.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A wall of spinning 3D tiles plays a giant game of rock-paper-scissors: squares take over triangles, triangles take over circles, and circles take over squares. Swirling bands of color chase each other across the grid in an endless loop. Click any tile to drop a small cluster of the next shape and shake up the pattern.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt's shapes followed fixed rules and stayed put. Here, squares, triangles, and circles constantly fight for space and rewrite the pattern live." };

    const lewittEl = document.createElement("div");
    const lewittLabel = document.createElement("span");
    lewittLabel.textContent = "Why Sol LeWitt would never / couldn't yet: ";
    Object.assign(lewittLabel.style, {
      color: "#f2c185",
      fontWeight: "600"
    });
    lewittEl.appendChild(lewittLabel);
    lewittEl.appendChild(document.createTextNode(meta.lewittNote));
    Object.assign(lewittEl.style, {
      fontSize: "11.5px",
      lineHeight: "1.45",
      color: "rgba(255,244,230,0.88)",
      background: "rgba(242,193,133,0.08)",
      borderLeft: "2px solid rgba(242,193,133,0.55)",
      padding: "6px 8px",
      borderRadius: "0 4px 4px 0",
      marginBottom: "10px"
    });

    const footerEl = document.createElement("div");
    footerEl.textContent = "Press I to close · Click canvas to cycle palette";
    Object.assign(footerEl.style, {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "10px",
      color: "rgba(255,255,255,0.62)",
      borderTop: "1px solid rgba(255,255,255,0.14)",
      paddingTop: "8px"
    });

    overlay.appendChild(titleEl);
    overlay.appendChild(promptEl);
    overlay.appendChild(descEl);
    overlay.appendChild(lewittEl);
    overlay.appendChild(footerEl);

    const toggleOverlay = () => {
      overlay.style.display = overlay.style.display === "none" ? "block" : "none";
    };

    btn.addEventListener("pointerdown", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleOverlay();
    });
    overlay.addEventListener("pointerdown", (e) => e.stopPropagation());
    overlay.addEventListener("click", (e) => e.stopPropagation());

    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "i" || e.key === "I") {
        toggleOverlay();
      }
    });

    infoHost.appendChild(btn);
    infoHost.appendChild(overlay);
  })();
})();
