/**
 * Sketch 5-10: Constraint Wildcard: Single Unbroken Path Negotiating Obstacles
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js single continuous line rerouting around moving rules."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 510; // default: 510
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

  const GRID_COLS = 29; // default: 29
  const GRID_ROWS = 21; // default: 21
  const ZONE_COUNT = 4; // default: 4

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
    // 0: Drafting Board (Kuler)
    { bg: "#F4F1EA", fg: "#181818", accents: ["#D62828", "#1D4E89", "#E9C46A"] },
    // 1: Blueprint Paper (Kuler)
    { bg: "#ECEFF1", fg: "#1A252F", accents: ["#E07A5F", "#3D5A80", "#81B29A"] },
    // 2: Warm Vellum (Kuler)
    { bg: "#F6EFE2", fg: "#221E1D", accents: ["#BC4749", "#386641", "#F2A65A"] },
    // 3: Swiss Studio (Kuler)
    { bg: "#F7F7F5", fg: "#141414", accents: ["#E63946", "#2B59C3", "#FFB703"] },
    // 4: Slate & Vermilion (Kuler)
    { bg: "#EAECEF", fg: "#1D2024", accents: ["#C83E2B", "#264653", "#E9C46A"] },
    // 5: Grayscale
    { bg: "#EFEFEF", fg: "#151515", accents: ["#555555", "#777777", "#999999"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", accents: ["#000000", "#000000", "#000000"] }
  ];

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p.fg : p.bg,
      fg: INVERT_BG ? p.bg : p.fg,
      accents: p.accents
    };
  }

  // === SIZING & MOUNTING ===
  function getTargetSize() {
    const isMobile =
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true";
    const maxW = isMobile ? 480 : MAX_WIDTH;
    const maxH = isMobile ? 800 : MAX_HEIGHT;
    const container = document.getElementById("canvas-container");
    const availW = container ? container.clientWidth || window.innerWidth : window.innerWidth;
    const availH = container ? container.clientHeight || window.innerHeight : window.innerHeight;
    return {
      width: Math.max(240, Math.min(maxW, availW)),
      height: Math.max(240, Math.min(maxH, availH))
    };
  }

  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    const existing = container.querySelector("canvas");
    if (existing) existing.remove();
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, -1.6, 13.8);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.55);
  dirLight.position.set(4, 8, 10);
  scene.add(dirLight);

  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  const BOARD_W = 8.4;
  const BOARD_H = 6.0;
  const stepX = BOARD_W / (GRID_COLS - 1);
  const stepY = BOARD_H / (GRID_ROWS - 1);

  function gridToWorld(c, r) {
    return {
      x: -BOARD_W * 0.5 + c * stepX,
      y: -BOARD_H * 0.5 + r * stepY
    };
  }

  // Translucent exclusion zones
  const zones = [];
  for (let i = 0; i < ZONE_COUNT; i++) {
    const w = 1.1 + rand() * 0.7;
    const h = 1.1 + rand() * 0.7;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xd62828,
      transparent: true,
      opacity: 0.24,
      roughness: 0.4
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), mat);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, 0.35)),
      new THREE.LineBasicMaterial({ color: 0xd62828 })
    );
    mesh.add(edges);
    boardGroup.add(mesh);

    zones.push({
      mesh,
      edges,
      w,
      h,
      bx: (i - (ZONE_COUNT - 1) * 0.5) * 1.65,
      by: (rand() - 0.5) * 2.4,
      freqX: 0.25 + rand() * 0.3,
      freqY: 0.35 + rand() * 0.35,
      phase: rand() * Math.PI * 2,
      x: 0,
      y: 0
    });
  }

  // Extra pointer-dragged exclusion block
  const dragZoneMat = new THREE.MeshStandardMaterial({
    color: 0x1d4e89,
    transparent: true,
    opacity: 0.3,
    roughness: 0.3
  });
  const dragZone = {
    mesh: new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.42), dragZoneMat),
    w: 1.2,
    h: 1.2,
    x: 0,
    y: 0,
    active: false
  };
  dragZone.mesh.visible = false;
  boardGroup.add(dragZone.mesh);

  // Single unbroken Manhattan 3D ribbon (instanced segments along shortest path)
  const MAX_SEGS = GRID_COLS * GRID_ROWS;
  const segGeo = new THREE.BoxGeometry(1, 1, 0.14);
  const segMat = new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.45 });
  const segInstanced = new THREE.InstancedMesh(segGeo, segMat, MAX_SEGS);
  boardGroup.add(segInstanced);

  function applyPalette() {
    const pal = getActivePalette();
    scene.background = new THREE.Color(pal.bg);
    segMat.color.set(pal.fg);
    for (let i = 0; i < zones.length; i++) {
      const col = pal.accents[i % pal.accents.length];
      zones[i].mesh.material.color.set(col);
      zones[i].edges.material.color.set(col);
    }
    dragZoneMat.color.set(pal.accents[1 % pal.accents.length]);
  }

  // === BFS SHORTEST ORTHOGONAL PATH (LEFT EDGE TO RIGHT EDGE) ===
  const blocked = new Uint8Array(GRID_COLS * GRID_ROWS);
  const parentArr = new Int32Array(GRID_COLS * GRID_ROWS);
  const queue = new Int32Array(GRID_COLS * GRID_ROWS);

  function computePath() {
    blocked.fill(0);
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 1; c < GRID_COLS - 1; c++) {
        const pt = gridToWorld(c, r);
        for (let z = 0; z < zones.length; z++) {
          const zn = zones[z];
          if (Math.abs(pt.x - zn.x) < zn.w * 0.55 && Math.abs(pt.y - zn.y) < zn.h * 0.55) {
            blocked[r * GRID_COLS + c] = 1;
            break;
          }
        }
        if (
          dragZone.active &&
          Math.abs(pt.x - dragZone.x) < dragZone.w * 0.58 &&
          Math.abs(pt.y - dragZone.y) < dragZone.h * 0.58
        ) {
          blocked[r * GRID_COLS + c] = 1;
        }
      }
    }

    const startRow = Math.floor(GRID_ROWS / 2);
    const startIdx = startRow * GRID_COLS + 0;
    const goalIdx = startRow * GRID_COLS + (GRID_COLS - 1);

    parentArr.fill(-1);
    let head = 0;
    let tail = 0;
    queue[tail++] = startIdx;
    parentArr[startIdx] = startIdx;

    const dirs = [
      [1, 0],
      [0, 1],
      [0, -1],
      [-1, 0]
    ];

    let found = false;
    while (head < tail) {
      const cur = queue[head++];
      if (cur === goalIdx) {
        found = true;
        break;
      }
      const cr = Math.floor(cur / GRID_COLS);
      const cc = cur % GRID_COLS;
      for (let d = 0; d < 4; d++) {
        const nc = cc + dirs[d][0];
        const nr = cr + dirs[d][1];
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
        const nIdx = nr * GRID_COLS + nc;
        if (parentArr[nIdx] !== -1 || blocked[nIdx]) continue;
        parentArr[nIdx] = cur;
        queue[tail++] = nIdx;
      }
    }

    const path = [];
    if (found) {
      let cur = goalIdx;
      while (cur !== startIdx) {
        path.push(cur);
        cur = parentArr[cur];
      }
      path.push(startIdx);
      path.reverse();
    } else {
      // Fallback straight horizontal path if fully walled off
      for (let c = 0; c < GRID_COLS; c++) path.push(startRow * GRID_COLS + c);
    }
    return path;
  }

  // === INTERACTION (Drag extra exclusion block) ===
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let isDragging = false;
  let dragMoved = false;

  function updateDragPos(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const pt = new THREE.Vector3();
    raycaster.ray.intersectPlane(planeZ, pt);
    dragZone.x = Math.max(-BOARD_W * 0.42, Math.min(BOARD_W * 0.42, pt.x));
    dragZone.y = Math.max(-BOARD_H * 0.42, Math.min(BOARD_H * 0.42, pt.y));
  }

  renderer.domElement.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragMoved = false;
    dragZone.active = true;
    dragZone.mesh.visible = true;
    updateDragPos(e);
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    dragMoved = true;
    updateDragPos(e);
  });
  window.addEventListener("pointerup", () => {
    isDragging = false;
    dragZone.active = false;
    dragZone.mesh.visible = false;
  });

  window.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement || dragMoved) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  function handleResize() {
    const { width, height } = getTargetSize();
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP ===
  const dummy = new THREE.Object3D();
  let frameCount = 0;
  let elapsed = 0;
  let lastNow = performance.now();

  handleResize();
  applyPalette();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastNow) / 1000) * (ANIMATION_SPEED / 30);
    lastNow = now;
    elapsed += dt;
    frameCount++;

    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      z.x = z.bx + Math.sin(elapsed * z.freqX + z.phase) * 0.75;
      z.y = z.by + Math.cos(elapsed * z.freqY + z.phase) * 1.45;
      z.mesh.position.set(z.x, z.y, 0.18);
    }
    if (dragZone.active) {
      dragZone.mesh.position.set(dragZone.x, dragZone.y, 0.22);
    }

    const path = computePath();
    const thickness = 0.11;
    let segIdx = 0;

    for (let i = 0; i < path.length - 1 && segIdx < MAX_SEGS; i++) {
      const a = path[i];
      const b = path[i + 1];
      const pa = gridToWorld(a % GRID_COLS, Math.floor(a / GRID_COLS));
      const pb = gridToWorld(b % GRID_COLS, Math.floor(b / GRID_COLS));
      const mx = (pa.x + pb.x) * 0.5;
      const my = (pa.y + pb.y) * 0.5;
      const dx = Math.abs(pb.x - pa.x);
      const dy = Math.abs(pb.y - pa.y);

      dummy.position.set(mx, my, 0.08);
      dummy.scale.set(dx + thickness, dy + thickness, 1);
      dummy.updateMatrix();
      segInstanced.setMatrixAt(segIdx++, dummy.matrix);
    }

    for (let i = segIdx; i < MAX_SEGS; i++) {
      dummy.position.set(0, 0, -5);
      dummy.scale.set(0.0001, 0.0001, 0.0001);
      dummy.updateMatrix();
      segInstanced.setMatrixAt(i, dummy.matrix);
    }
    segInstanced.instanceMatrix.needsUpdate = true;

    boardGroup.rotation.y = Math.sin(elapsed * 0.16) * 0.08;
    renderer.render(scene, camera);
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
    titleEl.textContent = "5-10 · Constraint Wildcard: Single Unbroken Path Negotiating Obstacles";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js single continuous line rerouting around moving rules.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A single unbroken ribbon snakes across a pale board from left to right using sharp square turns. When drifting see-through blocks cross its path, the line quickly bends around them without ever breaking or crossing itself. Drag across the canvas to push an extra block into the line.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt's line drawings stayed fixed once drawn. This single unbroken path constantly changes its own route live to dodge moving obstacles." };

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
