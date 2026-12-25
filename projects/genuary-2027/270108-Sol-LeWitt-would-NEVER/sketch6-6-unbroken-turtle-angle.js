/*
 * 6-6. Constraint Wildcard: Single Unbroken Turtle Rewriting Its Step Angle
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js single continuous 3D turtle path mutating its turn rule."
 * Version: 2026.12.25.12.05.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 6062027; // Default: 6062027
  const MAX_WIDTH = 800; // Default: 800
  const MAX_HEIGHT = 800; // Default: 800
  const PADDING = 40; // Default: 40
  const INVERT_BG = false; // Default: false
  const MAX_FRAMES = 900; // Default: 900
  const SAVE_FRAMES = false; // Default: false
  const ANIMATION_SPEED = 30; // Default: 30
  const RECORD_VIDEO = false; // Default: false
  let PALETTE_INDEX = 0; // Default: 0

  const MAX_POINTS = 1400; // Default: 1400
  const STEP_LEN = 0.55; // Default: 0.55
  const BOUND_LIMIT = 3.4; // Default: 3.4
  const STEPS_PER_FRAME = 2; // Default: 2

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
    // 0: Drafting Ink (Adobe Kuler)
    { bg: "#F5F2EB", fg: "#1C1B18", colors: ["#D62828", "#1D4E89", "#E6B422", "#1C1B18", "#2A9D8F"] },
    // 1: Blueprint Nocturne (Adobe Kuler)
    { bg: "#0D1B2A", fg: "#E0E1DD", colors: ["#E0E1DD", "#778DA9", "#E07A5F", "#81B29A", "#F2CC8F"] },
    // 2: Vermilion Wire (Adobe Kuler)
    { bg: "#F6F4F0", fg: "#1B1B1B", colors: ["#C83E37", "#2B2D42", "#8D99AE", "#EF233C", "#1B1B1B"] },
    // 3: Architectural Ochre (Adobe Kuler)
    { bg: "#EFECE6", fg: "#231F20", colors: ["#231F20", "#C85A32", "#2F4858", "#D9A441", "#5C6B73"] },
    // 4: Kyoto Charcoal (Adobe Kuler)
    { bg: "#18181A", fg: "#F2EFE9", colors: ["#F2EFE9", "#E63946", "#457B9D", "#F4A261", "#A8DADC"] },
    // 5: Grayscale
    { bg: "#F2F2F2", fg: "#1A1A1A", colors: ["#1A1A1A", "#4D4D4D", "#808080", "#333333", "#666666"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", colors: ["#000000", "#000000", "#000000", "#000000", "#000000"] }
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
  const camera = new THREE.PerspectiveCamera(42, initSize.w / initSize.h, 0.1, 100);
  camera.position.set(0, 2.5, 11.5);
  camera.lookAt(0, 0, 0);

  // === SINGLE UNBROKEN 3D TURTLE LINE ===
  const ANGLES = [Math.PI / 2, Math.PI / 3, (2 * Math.PI) / 3, Math.PI / 4];
  let angleIdx = 0;

  const positions = new Float32Array(MAX_POINTS * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x000000 });
  const line = new THREE.Line(geometry, lineMat);
  scene.add(line);

  const pos = new THREE.Vector3(0, 0, 0);
  const dir = new THREE.Vector3(1, 0, 0);
  const up = new THREE.Vector3(0, 1, 0);
  let pointCount = 1;
  let stepCounter = 0;

  function applyPalette() {
    const pal = getPalette();
    scene.background = new THREE.Color(pal.bg);
    lineMat.color.set(pal.colors[angleIdx % pal.colors.length]);
  }
  applyPalette();

  function stepTurtle() {
    const angle = ANGLES[angleIdx];
    const turnChoice = stepCounter % 5;
    if (turnChoice === 0 || turnChoice === 2) {
      dir.applyAxisAngle(up, angle).normalize();
    } else if (turnChoice === 3) {
      const right = new THREE.Vector3().crossVectors(dir, up).normalize();
      if (right.lengthSq() > 0.01) {
        dir.applyAxisAngle(right, angle).normalize();
        up.applyAxisAngle(right, angle).normalize();
      }
    }

    pos.addScaledVector(dir, STEP_LEN);

    // Check bounding planes — crossing mutates the turn-angle register!
    let crossed = false;
    if (Math.abs(pos.x) > BOUND_LIMIT) {
      pos.x = Math.sign(pos.x) * BOUND_LIMIT;
      dir.x *= -1;
      crossed = true;
    }
    if (Math.abs(pos.y) > BOUND_LIMIT) {
      pos.y = Math.sign(pos.y) * BOUND_LIMIT;
      dir.y *= -1;
      crossed = true;
    }
    if (Math.abs(pos.z) > BOUND_LIMIT) {
      pos.z = Math.sign(pos.z) * BOUND_LIMIT;
      dir.z *= -1;
      crossed = true;
    }

    if (crossed) {
      angleIdx = (angleIdx + 1) % ANGLES.length;
      if (rng() < 0.35) dir.negate();
      applyPalette();
    }

    if (pointCount < MAX_POINTS) {
      positions[pointCount * 3 + 0] = pos.x;
      positions[pointCount * 3 + 1] = pos.y;
      positions[pointCount * 3 + 2] = pos.z;
      pointCount++;
    } else {
      // Shift ring buffer to keep a single continuous unbroken line
      positions.copyWithin(0, 3);
      const last = (MAX_POINTS - 1) * 3;
      positions[last + 0] = pos.x;
      positions[last + 1] = pos.y;
      positions[last + 2] = pos.z;
    }

    geometry.setDrawRange(0, pointCount);
    geometry.attributes.position.needsUpdate = true;
    stepCounter++;
  }

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    angleIdx = 0; // Reset angle register
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  function handleResize() {
    const { w, h } = getCanvasSize();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  let frame = 0;
  function animate() {
    if (SAVE_FRAMES && frame >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    for (let i = 0; i < STEPS_PER_FRAME; i++) stepTurtle();
    const t = frame / ANIMATION_SPEED;
    line.rotation.y = t * 0.25;
    line.rotation.x = Math.sin(t * 0.14) * 0.25;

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

    const INFO_TITLE = "6-6. Constraint Wildcard: Single Unbroken Turtle Rewriting Its Step Angle";
    const INFO_PROMPT = "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js single continuous 3D turtle path mutating its turn rule.";
    const INFO_DESC = "One single continuous 3D line draws sharp geometric frames in space with no breaks and no fills. Every time the line crosses past its own outer edge, it changes its turning angle, smoothly shifting between box grids, triangles, and hexagons. Click anywhere to reset the turning angle.";
    const INFO_LEWITT = "Sol LeWitt’s written rules stayed the same from the first line to the last. Here, whenever the unbroken line crosses its own path, it rewrites its own turning instructions on the spot.";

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
