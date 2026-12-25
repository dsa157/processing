/**
 * 5-16: Shadow-Law Negotiation
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js minimalist monoliths rotating to satisfy shadow coverage rules."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 51608; // default: 51608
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

  const MONOLITH_COUNT = 9; // default: 9
  const TARGET_SHADOW_RATIO = 0.42; // default: 0.42
  const LIGHT_ORBIT_SPEED = 0.24; // default: 0.24
  const HILL_CLIMB_RATE = 1.9; // default: 1.9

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
    // 0: Gallery Daylight (Adobe Kuler)
    { bg: "#F4F1EA", fg: "#1A1A1A", accents: ["#FAF8F3", "#D94E34", "#2B5B84", "#D9A441"] },
    // 1: Warm Limestone (Adobe Kuler)
    { bg: "#EFEAE0", fg: "#211E1A", accents: ["#F8F5EE", "#B84A39", "#3B6978", "#E0A96D"] },
    // 2: Cool Concrete (Adobe Kuler)
    { bg: "#EAECEF", fg: "#181C20", accents: ["#F7F9FA", "#D64933", "#2B4570", "#E2B144"] },
    // 3: Desert Sundial (Adobe Kuler)
    { bg: "#F2E9DF", fg: "#261E18", accents: ["#FBF7F2", "#C95B3C", "#2A5C6A", "#D49B35"] },
    // 4: Nordic White (Adobe Kuler)
    { bg: "#EDF0F2", fg: "#14181D", accents: ["#FFFFFF", "#E05A47", "#3A6073", "#F0C987"] },
    // 5: Grayscale
    { bg: "#E8E8E8", fg: "#1C1C1C", accents: ["#F5F5F5", "#707070", "#4A4A4A", "#A8A8A8"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", accents: ["#FFFFFF", "#000000", "#FFFFFF", "#000000"] }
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
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap; // Crisp hard-edged directional shadow
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 12.5, 11.5);
  camera.lookAt(0, 0.5, 0);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xffffff, 0.95);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 40;
  sunLight.shadow.camera.left = -10;
  sunLight.shadow.camera.right = 10;
  sunLight.shadow.camera.top = 10;
  sunLight.shadow.camera.bottom = -10;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Gallery floor
  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0.0 });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const gridHelper = new THREE.GridHelper(12, 12, 0x888888, 0xcccccc);
  gridHelper.position.y = 0.01;
  gridHelper.visible = SHOW_GRID;
  scene.add(gridHelper);

  // === 9 MONOLITHS (3x3) ===
  const slabGeo = new THREE.BoxGeometry(1.7, 3.6, 0.24);
  const slabMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02 });
  const capMat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05 });
  const capGeo = new THREE.BoxGeometry(1.72, 0.08, 0.26);

  const monoliths = [];
  const spacing = 2.75;
  for (let i = 0; i < MONOLITH_COUNT; i++) {
    const r = Math.floor(i / 3) - 1;
    const c = (i % 3) - 1;
    const group = new THREE.Group();
    group.position.set(c * spacing, 0, r * spacing);

    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.y = 1.8;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 3.64;
    group.add(cap);

    const initAngle = rand() * Math.PI;
    group.rotation.y = initAngle;
    scene.add(group);

    monoliths.push({
      group,
      angle: initAngle,
      bias: (rand() - 0.5) * 0.35
    });
  }

  function applyPalette() {
    const colors = getActiveColors();
    scene.background = new THREE.Color(colors.bg);
    floorMat.color.set(colors.bg);
    slabMat.color.set(colors.accents[0]);
    capMat.color.set(colors.accents[1]);
  }
  applyPalette();

  // === INTERACTION ===
  let lightAzimuth = 0.6;
  let dragging = false;
  let lastPointerX = 0;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.target !== renderer.domElement) return;
    dragging = true;
    lastPointerX = e.clientX;
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    lightAzimuth += dx * 0.012;
  });

  window.addEventListener("pointerup", () => {
    dragging = false;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  // === RESIZE ===
  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    camera.aspect = width / height;
    const dist = width < height ? 1.38 : 1.0;
    camera.position.set(0, 12.5 * dist, 11.5 * dist);
    camera.lookAt(0, 0.5, 0);
    camera.updateProjectionMatrix();
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === SHADOW COVERAGE ESTIMATOR & HILL CLIMBING ===
  function estimateShadowCoverage(azimuth) {
    let totalProj = 0;
    for (let i = 0; i < monoliths.length; i++) {
      // Cross-section width facing the light ray
      const rel = monoliths[i].angle - azimuth;
      const proj = Math.abs(Math.sin(rel)) * 1.7 + Math.abs(Math.cos(rel)) * 0.24;
      totalProj += proj / 1.94;
    }
    return totalProj / monoliths.length;
  }

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let lastTime = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTime) / 1000) * (ANIMATION_SPEED / 30);
    lastTime = now;

    if (!dragging) {
      lightAzimuth += LIGHT_ORBIT_SPEED * dt;
    }

    const lightR = 13.5;
    sunLight.position.set(Math.cos(lightAzimuth) * lightR, 9.5, Math.sin(lightAzimuth) * lightR);

    // Live hill-climbing negotiation toward TARGET_SHADOW_RATIO
    const currentRatio = estimateShadowCoverage(lightAzimuth);
    const error = TARGET_SHADOW_RATIO - currentRatio;

    for (let i = 0; i < monoliths.length; i++) {
      const m = monoliths[i];
      const rel = m.angle - lightAzimuth;
      // Derivative of |sin(rel)| wrt angle
      const grad = Math.sin(rel) >= 0 ? Math.cos(rel) : -Math.cos(rel);
      const step = (error * grad * HILL_CLIMB_RATE + Math.sin(now * 0.0005 + i) * 0.06) * dt;
      m.angle += step;
      m.group.rotation.y = m.angle;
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
    titleEl.textContent = "5-16 · Shadow-Law Negotiation";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js minimalist monoliths rotating to satisfy shadow coverage rules.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Nine tall white slabs stand on a bright floor under a single sharp light that slowly circles overhead. As the light moves, the slabs twist on their own to keep the floor's balance of light and shadow steady. Drag across the screen to move the light and watch all nine slabs turn to keep up.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt wrote fixed rules once and never bargained with light. Here, 9 slabs constantly twist and slide live, arguing over where their shadows should fall." };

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
