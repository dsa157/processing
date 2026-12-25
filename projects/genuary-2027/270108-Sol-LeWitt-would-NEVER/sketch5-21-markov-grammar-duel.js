/**
 * 5-21: Markov Grammar Duel
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js two Markov chains competing over a shared 3D ribbon."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 52108; // default: 52108
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0

  const MAX_SEGMENTS = 140; // default: 140
  const STEP_INTERVAL = 0.08; // default: 0.08
  const RIBBON_WIDTH = 0.52; // default: 0.52
  const DUEL_PERIOD = 8.0; // default: 8.0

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
    // 0: Brutalist vs Lyric (Adobe Kuler)
    { bg: "#F3EFE8", fg: "#1A1A1A", accents: ["#D93829", "#1E5AA8", "#E6B422"] },
    // 1: Bauhaus Ribbon (Adobe Kuler)
    { bg: "#EFECE6", fg: "#181818", accents: ["#C84B31", "#2D4263", "#ECDBBA"] },
    // 2: Constructivist Ink (Adobe Kuler)
    { bg: "#F7F4EE", fg: "#121212", accents: ["#E63946", "#1D3557", "#457B9D"] },
    // 3: Architectural Ochre (Adobe Kuler)
    { bg: "#F2ECE2", fg: "#231F20", accents: ["#B84A39", "#2E5E6E", "#D99B26"] },
    // 4: Swiss Poster (Adobe Kuler)
    { bg: "#F6F5F0", fg: "#141414", accents: ["#E04F33", "#1A759F", "#F2C14E"] },
    // 5: Grayscale
    { bg: "#EDEDED", fg: "#1A1A1A", accents: ["#2B2B2B", "#7A7A7A", "#B0B0B0"] },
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
  camera.position.set(0, 3.2, 11.5);
  camera.lookAt(0, 0, 0);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.75);
  dirLight.position.set(6, 10, 8);
  scene.add(dirLight);

  // === MARKOV RIBBON STATE ===
  // States: 0 = straight step, 1 = 90° sharp stair, 2 = quarter-circle arc left, 3 = quarter-circle arc right
  const matrixA = [
    [0.25, 0.65, 0.05, 0.05], // Brutalist rectilinear stair-steps
    [0.35, 0.55, 0.05, 0.05],
    [0.4, 0.5, 0.05, 0.05],
    [0.4, 0.5, 0.05, 0.05]
  ];
  const matrixB = [
    [0.15, 0.05, 0.4, 0.4], // Sweeping 90° quarter-circle arcs
    [0.1, 0.05, 0.42, 0.43],
    [0.1, 0.05, 0.55, 0.3],
    [0.1, 0.05, 0.3, 0.55]
  ];

  let curState = 0;
  let headX = 0;
  let headY = 0;
  let headZ = 0;
  let heading = 0; // radians in XY
  let dominanceBias = 0; // flipped on click

  const ribbonGroup = new THREE.Group();
  scene.add(ribbonGroup);

  const matA = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.06, side: THREE.DoubleSide });
  const matB = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.06, side: THREE.DoubleSide });

  const segments = [];

  function sampleState(blendB) {
    const rowA = matrixA[curState];
    const rowB = matrixB[curState];
    const r = rand();
    let acc = 0;
    for (let i = 0; i < 4; i++) {
      const p = rowA[i] * (1 - blendB) + rowB[i] * blendB;
      acc += p;
      if (r <= acc) return i;
    }
    return 0;
  }

  function appendSegment(blendB) {
    curState = sampleState(blendB);
    const isArc = curState >= 2;
    const mat = isArc ? matB : matA;

    const pts = [];
    const stepLen = 0.68;

    if (!isArc) {
      if (curState === 1) {
        heading += rand() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
      }
      // Keep ribbon gently advancing right (+X)
      if (Math.cos(heading) < -0.2) heading = 0;
      const nx = headX + Math.cos(heading) * stepLen;
      const ny = Math.max(-2.8, Math.min(2.8, headY + Math.sin(heading) * stepLen));
      const nz = Math.sin(headX * 0.4) * 0.5;
      pts.push(new THREE.Vector3(headX, headY, headZ));
      pts.push(new THREE.Vector3(nx, ny, nz));
      headX = nx;
      headY = ny;
      headZ = nz;
    } else {
      const turn = curState === 2 ? 1 : -1;
      const arcR = 0.72;
      const steps = 6;
      const startH = heading;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const a = startH + turn * (Math.PI / 2) * f;
        headX += Math.cos(a) * (arcR / steps) * 1.4;
        headY = Math.max(-2.8, Math.min(2.8, headY + Math.sin(a) * (arcR / steps) * 1.4));
        headZ = Math.sin(headX * 0.35) * 0.65;
        pts.push(new THREE.Vector3(headX, headY, headZ));
      }
      heading += turn * (Math.PI / 2);
      if (Math.cos(heading) < -0.2) heading = 0;
    }

    // Build flat ribbon strip mesh
    const positions = [];
    const indices = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      positions.push(p.x, p.y, p.z - RIBBON_WIDTH * 0.5);
      positions.push(p.x, p.y, p.z + RIBBON_WIDTH * 0.5);
      if (i < pts.length - 1) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, mat);
    ribbonGroup.add(mesh);
    segments.push(mesh);

    if (segments.length > MAX_SEGMENTS) {
      const old = segments.shift();
      ribbonGroup.remove(old);
      old.geometry.dispose();
    }
  }

  function applyPalette() {
    const colors = getActiveColors();
    scene.background = new THREE.Color(colors.bg);
    matA.color.set(colors.accents[0]);
    matB.color.set(colors.accents[1]);
  }
  applyPalette();

  // Pre-seed ribbon
  for (let i = 0; i < 36; i++) appendSegment(0.5);

  // === INTERACTION ===
  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
    dominanceBias = dominanceBias === 0 ? Math.PI : 0;
  });

  // === RESIZE ===
  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.position.z = width < height ? 15.5 : 11.5;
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

    const blendB = 0.5 + 0.48 * Math.sin((now * 0.001 * Math.PI * 2) / DUEL_PERIOD + dominanceBias);

    if (stepAccum >= STEP_INTERVAL) {
      stepAccum = 0;
      appendSegment(blendB);
    }

    // Smooth camera tracking of the advancing ribbon head
    const targetX = headX - 2.2;
    camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 3.5);
    camera.lookAt(camera.position.x + 1.2, 0, 0);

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
    titleEl.textContent = "5-21 · Markov Grammar Duel";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js two Markov chains competing over a shared 3D ribbon.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A single continuous ribbon scrolls across the screen, pulled between two competing styles. One side favors crisp, boxy stair-steps, while the other favors smooth, sweeping curves, and their tug-of-war shifts back and forth over time. Click anywhere to switch which style takes the lead right away.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt wrote one fixed set of instructions per artwork. Here, two rival rulebooks argue over a single ribbon, hijacking its folds and shapes live." };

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
