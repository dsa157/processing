/**
 * Sketch 5-8: The Reluctant Symmetry Mirror
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js diptych negotiating bilateral symmetry vs asymmetry."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 508; // default: 508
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

  const ELEMENT_COUNT = 12; // default: 12
  let SYMMETRY_STRENGTH = 0.65; // default: 0.65 (0.0 to 1.0)
  const REBEL_INTERVAL = 2.8; // default: 2.8 (seconds)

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
    // 0: Gallery Negative Space (Kuler)
    { bg: "#F5F3EE", fg: "#181818", accents: ["#D62828", "#1D4E89", "#E9C46A"] },
    // 1: Minimalist Ink (Kuler)
    { bg: "#EFECE6", fg: "#1B1B1B", accents: ["#C84B31", "#2D4263", "#ECDBBA"] },
    // 2: Nordic Studio (Kuler)
    { bg: "#ECEFF1", fg: "#1C242B", accents: ["#E07A5F", "#3D5A80", "#81B29A"] },
    // 3: Architectural Warm (Kuler)
    { bg: "#F3EDE2", fg: "#231F20", accents: ["#BC4749", "#386641", "#F2A65A"] },
    // 4: Prussian Minimal (Kuler)
    { bg: "#F0F2F5", fg: "#14181F", accents: ["#E63946", "#457B9D", "#A8DADC"] },
    // 5: Grayscale
    { bg: "#EEEEEE", fg: "#1A1A1A", accents: ["#333333", "#666666", "#999999"] },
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
  camera.position.set(0, 0.4, 14.5);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.55);
  dirLight.position.set(4, 8, 10);
  scene.add(dirLight);

  // Center glowing reflection axis
  const axisGeo = new THREE.BoxGeometry(0.035, 7.2, 0.035);
  const axisMat = new THREE.MeshBasicMaterial({ color: 0xd62828 });
  const axisLine = new THREE.Mesh(axisGeo, axisMat);
  scene.add(axisLine);

  // === FLOATING OPEN CUBES & RODS (LEFT + RELUCTANT MIRROR RIGHT) ===
  const cubeEdgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
  const rodGeo = new THREE.BoxGeometry(1.4, 0.07, 0.07);

  const pairs = [];
  for (let i = 0; i < ELEMENT_COUNT; i++) {
    const isCube = i % 2 === 0;
    const leftMat = isCube
      ? new THREE.LineBasicMaterial({ color: 0x181818 })
      : new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.5 });
    const rightMat = isCube
      ? new THREE.LineBasicMaterial({ color: 0x181818 })
      : new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.5 });

    const leftObj = isCube
      ? new THREE.LineSegments(cubeEdgeGeo, leftMat)
      : new THREE.Mesh(rodGeo, leftMat);
    const rightObj = isCube
      ? new THREE.LineSegments(cubeEdgeGeo, rightMat)
      : new THREE.Mesh(rodGeo, rightMat);

    const s = isCube ? 0.55 + rand() * 0.55 : 0.7 + rand() * 0.7;
    leftObj.scale.setScalar(s);
    rightObj.scale.setScalar(s);

    scene.add(leftObj);
    scene.add(rightObj);

    const bx = -1.2 - rand() * 2.1;
    const by = (rand() - 0.5) * 4.4;
    const bz = (rand() - 0.5) * 2.0;

    pairs.push({
      isCube,
      leftObj,
      rightObj,
      bx,
      by,
      bz,
      freq: 0.4 + rand() * 0.6,
      phase: rand() * Math.PI * 2,
      rx: -bx,
      ry: by,
      rz: bz,
      rRotX: 0,
      rRotY: 0,
      rRotZ: 0,
      rebelRot: 0,
      rebelOffset: 0,
      colorIdx: i % 3
    });
  }

  function applyPalette() {
    const pal = getActivePalette();
    scene.background = new THREE.Color(pal.bg);
    axisMat.color.set(pal.accents[0]);
    for (let i = 0; i < pairs.length; i++) {
      const col = i % 3 === 0 ? pal.accents[i % pal.accents.length] : pal.fg;
      pairs[i].leftObj.material.color.set(col);
      pairs[i].rightObj.material.color.set(col);
    }
  }

  // === INTERACTION (Horizontal drag adjusts symmetry strength 0..100%) ===
  let isDragging = false;
  let dragMoved = false;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragMoved = false;
    updateSymmetry(e);
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    dragMoved = true;
    updateSymmetry(e);
  });
  window.addEventListener("pointerup", () => {
    isDragging = false;
  });

  function updateSymmetry(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    SYMMETRY_STRENGTH = Math.max(0.0, Math.min(1.0, nx));
  }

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
  let frameCount = 0;
  let elapsed = 0;
  let lastRebel = 0;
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

    if (elapsed - lastRebel >= REBEL_INTERVAL) {
      lastRebel = elapsed;
      const p = pairs[Math.floor(rand() * pairs.length)];
      p.rebelRot += (Math.PI / 2) * (rand() < 0.5 ? 1 : -1);
      p.rebelOffset = (rand() - 0.5) * 1.4;
    }

    const followRate = 0.02 + SYMMETRY_STRENGTH * 0.14;
    const rebelDecay = 0.96 - SYMMETRY_STRENGTH * 0.08;

    for (let i = 0; i < pairs.length; i++) {
      const p = pairs[i];
      // Left side moves freely in asymmetrical off-axis motion
      const lx = p.bx + Math.sin(elapsed * p.freq + p.phase) * 0.55;
      const ly = p.by + Math.cos(elapsed * p.freq * 0.8 + p.phase) * 0.55;
      const lz = p.bz + Math.sin(elapsed * 0.5 + p.phase) * 0.4;
      const lRotX = elapsed * 0.4 * p.freq + p.phase;
      const lRotY = elapsed * 0.3 * p.freq;
      const lRotZ = Math.sin(elapsed * 0.6 + p.phase) * 0.7;

      p.leftObj.position.set(lx, ly, lz);
      p.leftObj.rotation.set(lRotX, lRotY, lRotZ);

      // Right side attempts bilateral mirror with lag + occasional 90° rebellion
      p.rebelRot *= Math.pow(rebelDecay, dt * 60);
      p.rebelOffset *= Math.pow(rebelDecay, dt * 60);

      const targetX = -lx + p.rebelOffset * (1.0 - SYMMETRY_STRENGTH * 0.6);
      const targetY = ly + p.rebelOffset * 0.5 * (1.0 - SYMMETRY_STRENGTH * 0.6);
      const targetZ = lz;

      p.rx += (targetX - p.rx) * followRate;
      p.ry += (targetY - p.ry) * followRate;
      p.rz += (targetZ - p.rz) * followRate;

      p.rRotX += (lRotX + p.rebelRot - p.rRotX) * followRate;
      p.rRotY += (-lRotY - p.rRotY) * followRate;
      p.rRotZ += (-lRotZ + p.rebelRot - p.rRotZ) * followRate;

      p.rightObj.position.set(p.rx, p.ry, p.rz);
      p.rightObj.rotation.set(p.rRotX, p.rRotY, p.rRotZ);
    }

    axisLine.scale.x = 0.6 + SYMMETRY_STRENGTH * 1.4;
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
    titleEl.textContent = "5-8 · The Reluctant Symmetry Mirror";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js diptych negotiating bilateral symmetry vs asymmetry.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A thin glowing line splits the screen in two. Floating cubes and rods drift freely on the left while a twin on the right tries to mirror every move, lagging behind, turning the wrong way for a moment, and snapping back into line. Drag left or right to dial how strictly the mirror copies the other side.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt wrote strict, fixed symmetry rules once. This artwork argues with its own mirror live, pulling both sides out of balance and back again." };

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
