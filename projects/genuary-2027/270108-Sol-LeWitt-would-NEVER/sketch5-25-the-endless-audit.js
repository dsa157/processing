/**
 * 5-25: The Endless Audit (Live Instruction Ticker)
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js modular cube sculpture auditing its own permutations."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 52508; // default: 52508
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

  const SHELF_DIM = 5; // default: 5
  const CELL_SPACING = 2.05; // default: 2.05
  const CUBE_SPAN = 1.12; // default: 1.12
  const AUDIT_STEP_TIME = 0.24; // default: 0.24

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
    // 0: LeWitt Incomplete Open Cubes (Adobe Kuler)
    { bg: "#F4F1EA", fg: "#1C1C1C", accents: ["#1E1E1E", "#D93829", "#1E5AA8"] },
    // 1: Gallery Archive (Adobe Kuler)
    { bg: "#EFECE6", fg: "#222222", accents: ["#2B2D42", "#EF233C", "#D99B26"] },
    // 2: Blueprint Audit (Adobe Kuler)
    { bg: "#142438", fg: "#F2F5F8", accents: ["#F2F5F8", "#F4A261", "#E76F51"] },
    // 3: Warm Plaster (Adobe Kuler)
    { bg: "#F3EDE2", fg: "#241E1C", accents: ["#241E1C", "#C84B31", "#2D6A4F"] },
    // 4: Swiss Monograph (Adobe Kuler)
    { bg: "#F6F5F0", fg: "#141414", accents: ["#141414", "#E63946", "#457B9D"] },
    // 5: Grayscale
    { bg: "#ECECEC", fg: "#1A1A1A", accents: ["#222222", "#666666", "#999999"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", accents: ["#000000", "#000000", "#000000"] }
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
    if (isMobileView()) return { width: 480, height: 800 };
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
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, -1.2, 18.5);
  camera.lookAt(0, 0, 0);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.72);
  dirLight.position.set(8, 10, 12);
  scene.add(dirLight);

  // === 12 EDGES OF AN INCOMPLETE OPEN CUBE ===
  const h = CUBE_SPAN * 0.5;
  const edgeDefs = [
    // 4 bottom
    { pos: [0, -h, -h], axis: "x" },
    { pos: [0, -h, h], axis: "x" },
    { pos: [-h, -h, 0], axis: "z" },
    { pos: [h, -h, 0], axis: "z" },
    // 4 top
    { pos: [0, h, -h], axis: "x" },
    { pos: [0, h, h], axis: "x" },
    { pos: [-h, h, 0], axis: "z" },
    { pos: [h, h, 0], axis: "z" },
    // 4 vertical
    { pos: [-h, 0, -h], axis: "y" },
    { pos: [h, 0, -h], axis: "y" },
    { pos: [-h, 0, h], axis: "y" },
    { pos: [h, 0, h], axis: "y" }
  ];

  const strutThick = 0.085;
  const strutGeos = {
    x: new THREE.BoxGeometry(CUBE_SPAN + strutThick, strutThick, strutThick),
    y: new THREE.BoxGeometry(strutThick, CUBE_SPAN + strutThick, strutThick),
    z: new THREE.BoxGeometry(strutThick, strutThick, CUBE_SPAN + strutThick)
  };
  const strutMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.08 });

  const shelfGroup = new THREE.Group();
  scene.add(shelfGroup);

  const cells = [];
  const halfShelf = ((SHELF_DIM - 1) * CELL_SPACING) * 0.5;

  for (let r = 0; r < SHELF_DIM; r++) {
    for (let c = 0; c < SHELF_DIM; c++) {
      const cubeGroup = new THREE.Group();
      cubeGroup.position.set(c * CELL_SPACING - halfShelf, halfShelf - r * CELL_SPACING, 0);
      cubeGroup.rotation.set(0.42, 0.58, 0);
      shelfGroup.add(cubeGroup);

      const edges = [];
      let activeCount = 0;
      for (let e = 0; e < 12; e++) {
        const def = edgeDefs[e];
        const mesh = new THREE.Mesh(strutGeos[def.axis], strutMat);
        mesh.position.set(def.pos[0], def.pos[1], def.pos[2]);
        const on = rand() < 0.55;
        if (on) activeCount++;
        mesh.scale.setScalar(on ? 1 : 0.001);
        mesh.visible = on;
        cubeGroup.add(mesh);
        edges.push({ mesh, active: on, anim: on ? 1 : 0 });
      }
      if (activeCount < 3) {
        edges[0].active = true;
        edges[0].anim = 1;
        edges[0].mesh.visible = true;
        edges[0].mesh.scale.setScalar(1);
      }

      cells.push({
        group: cubeGroup,
        edges,
        flipT: 1
      });
    }
  }

  // Glowing wireframe auditor frame
  const auditorBox = new THREE.BoxGeometry(CUBE_SPAN * 1.48, CUBE_SPAN * 1.48, CUBE_SPAN * 1.48);
  const auditorEdges = new THREE.EdgesGeometry(auditorBox);
  const auditorMat = new THREE.LineBasicMaterial({ linewidth: 2 });
  const auditorFrame = new THREE.LineSegments(auditorEdges, auditorMat);
  shelfGroup.add(auditorFrame);

  // Rotating global invariants (target edge count)
  const invariants = [5, 7, 9, 6, 8, 4];
  let invariantIdx = 0;
  let auditCursor = 0;
  const auditorPos = new THREE.Vector3().copy(cells[0].group.position);

  function auditCell(cell) {
    const targetCount = invariants[invariantIdx];
    const onIndices = [];
    const offIndices = [];
    for (let i = 0; i < 12; i++) {
      if (cell.edges[i].active) onIndices.push(i);
      else offIndices.push(i);
    }

    if (onIndices.length > targetCount && onIndices.length > 0) {
      const pick = onIndices[Math.floor(rand() * onIndices.length)];
      cell.edges[pick].active = false;
      cell.flipT = 0;
    } else if (onIndices.length < targetCount && offIndices.length > 0) {
      const pick = offIndices[Math.floor(rand() * offIndices.length)];
      cell.edges[pick].active = true;
      cell.edges[pick].mesh.visible = true;
      cell.flipT = 0;
    }
  }

  function applyPalette() {
    const colors = getActiveColors();
    scene.background = new THREE.Color(colors.bg);
    strutMat.color.set(colors.accents[0]);
    auditorMat.color.set(colors.accents[1]);
  }
  applyPalette();

  // === INTERACTION ===
  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
    invariantIdx = (invariantIdx + 1) % invariants.length;
  });

  // === RESIZE ===
  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.position.z = width < height ? 26.0 : 18.5;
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

    if (stepAccum >= AUDIT_STEP_TIME) {
      stepAccum = 0;
      auditCell(cells[auditCursor]);
      auditCursor++;
      if (auditCursor >= cells.length) {
        auditCursor = 0;
        // Rotate invariant every full sweep so the audit can never finish
        invariantIdx = (invariantIdx + 1) % invariants.length;
      }
    }

    const targetCell = cells[auditCursor];
    auditorPos.lerp(targetCell.group.position, Math.min(1, dt * 12.0));
    auditorFrame.position.copy(auditorPos);
    auditorFrame.rotation.y = now * 0.0008;
    auditorFrame.rotation.x = 0.35;

    const t = now * 0.0004;
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      if (cell.flipT < 1) {
        cell.flipT = Math.min(1, cell.flipT + dt * 3.8);
      }
      const ease = 1 - Math.pow(1 - cell.flipT, 3);
      cell.group.rotation.y = 0.58 + Math.sin(t + i * 0.25) * 0.22 + (1 - ease) * Math.PI * 0.5;

      for (let e = 0; e < 12; e++) {
        const edge = cell.edges[e];
        const target = edge.active ? 1 : 0;
        edge.anim += (target - edge.anim) * Math.min(1, dt * 10.0);
        if (edge.anim < 0.02 && !edge.active) {
          edge.mesh.visible = false;
        } else {
          edge.mesh.visible = true;
          edge.mesh.scale.setScalar(Math.max(0.001, edge.anim));
        }
      }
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
    titleEl.textContent = "5-25 · The Endless Audit (Live Instruction Ticker)";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js modular cube sculpture auditing its own permutations.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A 5×5 display shelf holds small open cube frames, each missing a few of its edges. A glowing box glides from shelf to shelf, flipping one bar on or off at each stop to match a changing rule—and as soon as it finishes a round, the rule changes again. Click anywhere to switch to the next rule right away.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt finished his cube series once and closed the book. Here, the artwork endlessly checks, rejects, and changes its own cubes live, never agreeing on a final version." };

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
