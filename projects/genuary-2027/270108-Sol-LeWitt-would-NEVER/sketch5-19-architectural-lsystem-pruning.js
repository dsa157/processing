/**
 * 5-19: Architectural L-System Pruning Engine
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js orthogonal 3D L-system growing and pruning by bounding rules."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 51908; // default: 51908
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

  const BOUND_HALF = 3; // default: 3
  const STEP_LEN = 1.05; // default: 1.05
  const STRUT_THICKNESS = 0.095; // default: 0.095
  const MAX_STRUTS = 95; // default: 95
  const TICK_INTERVAL = 0.14; // default: 0.14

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
    // 0: LeWitt Open Cube (Adobe Kuler)
    { bg: "#F4F2EC", fg: "#1A1A1A", accents: ["#1E1E1E", "#D93829", "#1E5AA8"] },
    // 1: Architectural Graphite (Adobe Kuler)
    { bg: "#EFECE6", fg: "#222222", accents: ["#2B2D42", "#EF233C", "#8D99AE"] },
    // 2: Blueprint White (Adobe Kuler)
    { bg: "#14263C", fg: "#F2F5F8", accents: ["#F2F5F8", "#E07A5F", "#81B29A"] },
    // 3: Studio Terracotta (Adobe Kuler)
    { bg: "#F6F1E9", fg: "#241E1C", accents: ["#241E1C", "#C8553D", "#588B8B"] },
    // 4: Primary Lattice (Adobe Kuler)
    { bg: "#F3F1EB", fg: "#141414", accents: ["#1D3557", "#E63946", "#E9C46A"] },
    // 5: Grayscale
    { bg: "#ECECEC", fg: "#1C1C1C", accents: ["#262626", "#666666", "#999999"] },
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
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(9.5, 7.2, 11.0);
  camera.lookAt(0, 0, 0);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
  dirLight.position.set(8, 12, 10);
  scene.add(dirLight);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  // Subtle bounding cube wireframe
  const boundSize = BOUND_HALF * 2 * STEP_LEN;
  const boundBoxGeo = new THREE.BoxGeometry(boundSize, boundSize, boundSize);
  const boundEdges = new THREE.EdgesGeometry(boundBoxGeo);
  const boundMat = new THREE.LineBasicMaterial({ transparent: true, opacity: SHOW_GRID ? 0.35 : 0.12 });
  const boundWire = new THREE.LineSegments(boundEdges, boundMat);
  rootGroup.add(boundWire);

  // === L-SYSTEM STRUT STATE ===
  const strutGeo = new THREE.BoxGeometry(1, 1, 1);
  const baseStrutMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.08 });
  const accentStrutMat = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.08 });

  const dirs = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1]
  ];

  const occupiedNodes = new Map();
  const occupiedEdges = new Set();
  const struts = [];
  const frontier = [[0, 0, 0]];
  occupiedNodes.set("0,0,0", 1);

  function nodeKey(p) {
    return `${p[0]},${p[1]},${p[2]}`;
  }

  function edgeKey(a, b) {
    const ka = nodeKey(a);
    const kb = nodeKey(b);
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  }

  function addStrut(a, b, isAccent) {
    const ek = edgeKey(a, b);
    if (occupiedEdges.has(ek)) return false;
    occupiedEdges.add(ek);

    const mat = isAccent ? accentStrutMat : baseStrutMat;
    const mesh = new THREE.Mesh(strutGeo, mat);

    const mx = ((a[0] + b[0]) * 0.5) * STEP_LEN;
    const my = ((a[1] + b[1]) * 0.5) * STEP_LEN;
    const mz = ((a[2] + b[2]) * 0.5) * STEP_LEN;
    mesh.position.set(mx, my, mz);

    const dx = Math.abs(b[0] - a[0]);
    const dy = Math.abs(b[1] - a[1]);
    const dz = Math.abs(b[2] - a[2]);
    const targetScale = new THREE.Vector3(
      dx > 0 ? STEP_LEN + STRUT_THICKNESS : STRUT_THICKNESS,
      dy > 0 ? STEP_LEN + STRUT_THICKNESS : STRUT_THICKNESS,
      dz > 0 ? STEP_LEN + STRUT_THICKNESS : STRUT_THICKNESS
    );
    mesh.scale.set(0.01, 0.01, 0.01);
    rootGroup.add(mesh);

    const kb = nodeKey(b);
    occupiedNodes.set(kb, (occupiedNodes.get(kb) || 0) + 1);
    frontier.push(b);

    struts.push({ mesh, a, b, ek, targetScale, growT: 0, pruning: false });
    return true;
  }

  function pruneOldest(count) {
    let removed = 0;
    for (let i = 0; i < struts.length && removed < count; i++) {
      if (!struts[i].pruning) {
        struts[i].pruning = true;
        removed++;
      }
    }
  }

  function stepGrowthAndPruning() {
    if (frontier.length === 0) {
      frontier.push([0, 0, 0]);
    }
    const originIdx = Math.floor(rand() * frontier.length);
    const origin = frontier[originIdx];

    // Pick an orthogonal direction within bounding cube
    const shuffled = dirs.slice().sort(() => rand() - 0.5);
    let grew = false;
    for (let i = 0; i < shuffled.length; i++) {
      const d = shuffled[i];
      const next = [origin[0] + d[0], origin[1] + d[1], origin[2] + d[2]];
      if (
        Math.abs(next[0]) > BOUND_HALF ||
        Math.abs(next[1]) > BOUND_HALF ||
        Math.abs(next[2]) > BOUND_HALF
      ) {
        continue;
      }
      const degree = occupiedNodes.get(nodeKey(next)) || 0;
      if (degree >= 3) continue; // Minimalist crowding rule
      if (addStrut(origin, next, rand() < 0.22)) {
        grew = true;
        break;
      }
    }
    if (!grew && frontier.length > 1) {
      frontier.splice(originIdx, 1);
    }

    // Minimalist pruning rule when exceeding MAX_STRUTS
    const activeCount = struts.filter((s) => !s.pruning).length;
    if (activeCount > MAX_STRUTS) {
      pruneOldest(activeCount - MAX_STRUTS + 4);
    }
  }

  function applyPalette() {
    const colors = getActiveColors();
    scene.background = new THREE.Color(colors.bg);
    boundMat.color.set(colors.fg);
    baseStrutMat.color.set(colors.accents[0]);
    accentStrutMat.color.set(colors.accents[1]);
  }
  applyPalette();

  // Seed initial orthogonal core
  for (let i = 0; i < 18; i++) stepGrowthAndPruning();

  // === INTERACTION ===
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let rotY = 0.5;
  let rotX = 0.2;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.target !== renderer.domElement) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    rotY += (e.clientX - lastX) * 0.008;
    rotX += (e.clientY - lastY) * 0.008;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointerup", () => {
    dragging = false;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
    pruneOldest(14);
  });

  // === RESIZE ===
  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    camera.aspect = width / height;
    const scale = width < height ? 1.42 : 1.0;
    camera.position.set(9.5 * scale, 7.2 * scale, 11.0 * scale);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let lastTime = performance.now();
  let tickAccum = 0;

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTime) / 1000) * (ANIMATION_SPEED / 30);
    lastTime = now;
    tickAccum += dt;

    if (tickAccum >= TICK_INTERVAL) {
      tickAccum = 0;
      stepGrowthAndPruning();
    }

    if (!dragging) {
      rotY += dt * 0.22;
    }
    rootGroup.rotation.y = rotY;
    rootGroup.rotation.x = rotX;

    for (let i = struts.length - 1; i >= 0; i--) {
      const s = struts[i];
      if (!s.pruning) {
        s.growT = Math.min(1, s.growT + dt * 4.5);
        const ease = 1 - Math.pow(1 - s.growT, 3);
        s.mesh.scale.copy(s.targetScale).multiplyScalar(Math.max(0.001, ease));
      } else {
        s.growT = Math.max(0, s.growT - dt * 3.8);
        s.mesh.scale.copy(s.targetScale).multiplyScalar(Math.max(0.001, s.growT));
        if (s.growT <= 0.01) {
          rootGroup.remove(s.mesh);
          occupiedEdges.delete(s.ek);
          const kb = nodeKey(s.b);
          occupiedNodes.set(kb, Math.max(0, (occupiedNodes.get(kb) || 1) - 1));
          struts.splice(i, 1);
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
    titleEl.textContent = "5-19 · Architectural L-System Pruning Engine";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js orthogonal 3D L-system growing and pruning by bounding rules.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A blocky 3D frame grows outward inside an invisible cube, sprouting new right-angle branches at a steady beat. Whenever a branch gets too close to a neighbor or hits the edge, it gets trimmed back, keeping the sculpture constantly changing. Drag to tilt the view, or click to trigger a fresh round of trimming.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt's structures grew from a single fixed recipe. This frame constantly breaks its own rules, trimming and regrowing branches live whenever they run out of room." };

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
