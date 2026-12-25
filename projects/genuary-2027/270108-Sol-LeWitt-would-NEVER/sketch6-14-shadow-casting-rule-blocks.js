/**
 * Sketch 6-14: Constraint Wildcard — Zero Color, Pure Shadow-Casting Rule Blocks
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js monochrome white blocks rearranging by their own shadow map."
 * Version: 2026.12.25.12.05.00
 */
(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Parameters (with original default values)
  // ---------------------------------------------------------------------------
  const SEED = 27010814; // default: 27010814
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 5; // default: 5 (Grayscale monochrome for zero-color constraint)
  const SHOW_GRID = false; // default: false

  // Sketch-specific parameters
  const GRID_N = 5; // default: 5
  const PILLAR_SPACING = 1.65; // default: 1.65
  const RULE_INTERVAL_SEC = 1.4; // default: 1.4
  const SUN_ELEVATION_DEG = 36; // default: 36

  // ---------------------------------------------------------------------------
  // Seeded PRNG (Mulberry32)
  // ---------------------------------------------------------------------------
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(SEED);

  // ---------------------------------------------------------------------------
  // Color Palettes (7 palettes: 5 Kuler-inspired, 1 Grayscale, 1 Pure B&W)
  // Zero-color constraint: geometry stays matte white/monochrome; palettes shift
  // the architectural light/shadow monochrome contrast & tone subtly.
  // ---------------------------------------------------------------------------
  const PALETTES = [
    // 0: Gallery Plaster (Kuler-inspired warm neutral)
    ["#f6f5f0", "#ffffff", "#e9e7e0", "#d4d1c8", "#232220"],
    // 1: Concrete Studio (Kuler-inspired cool architectural)
    ["#eef0f2", "#ffffff", "#dde2e6", "#b8c0c8", "#1b1e22"],
    // 2: Limestone Daylight (Kuler-inspired sun-bleached)
    ["#f4f1ea", "#fcfbf8", "#e5dfd3", "#c9c1b2", "#26231e"],
    // 3: Blueprint Paper (Kuler-inspired pale slate)
    ["#f0f3f7", "#ffffff", "#e0e6ee", "#bac4d1", "#18202a"],
    // 4: Warm Chalk (Kuler-inspired bone & soot)
    ["#f7f4ee", "#ffffff", "#eae4da", "#cfc7ba", "#1f1d1a"],
    // 5: Grayscale (Pure architectural monochrome)
    ["#f2f2f2", "#ffffff", "#e0e0e0", "#b0b0b0", "#1a1a1a"],
    // 6: Pure B&W (High-contrast shadow study)
    ["#ffffff", "#ffffff", "#f5f5f5", "#888888", "#000000"],
  ];

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p[4] : p[0],
      pillar: INVERT_BG ? "#e8e8e8" : p[1],
      floor: INVERT_BG ? "#242424" : p[2],
      grid: p[3],
      accent: INVERT_BG ? p[0] : p[4],
    };
  }

  // ---------------------------------------------------------------------------
  // Responsive Sizing & Canvas Mount
  // ---------------------------------------------------------------------------
  const container = document.getElementById("canvas-container") || document.body;
  const existingCanvas = container.querySelector("canvas");
  if (existingCanvas) existingCanvas.remove();

  function getCanvasSize() {
    const isMobile =
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true";
    if (isMobile) return { width: 480, height: 800 };
    const w = Math.min(MAX_WIDTH, window.innerWidth - PADDING * 2);
    const h = Math.min(MAX_HEIGHT, window.innerHeight - PADDING * 2);
    return {
      width: Math.max(320, Math.floor(w)),
      height: Math.max(320, Math.floor(h)),
    };
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-7, 7, 7, -7, 0.1, 60);
  camera.position.set(11, 12.5, 11);
  camera.lookAt(0, 1.0, 0);

  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    const aspect = width / height;
    const frustum = 7.4;
    camera.left = -frustum * aspect;
    camera.right = frustum * aspect;
    camera.top = frustum;
    camera.bottom = -frustum;
    camera.updateProjectionMatrix();
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // ---------------------------------------------------------------------------
  // Lighting (Sun + crisp shadow map)
  // ---------------------------------------------------------------------------
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.42);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xffffff, 0.95);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 40;
  const d = 10;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);

  let sunAzimuth = Math.PI * 0.25;
  const sunElevRad = (SUN_ELEVATION_DEG * Math.PI) / 180;

  function updateSunPosition() {
    const r = 16;
    const y = Math.sin(sunElevRad) * r;
    const h = Math.cos(sunElevRad) * r;
    sunLight.position.set(Math.cos(sunAzimuth) * h, y, Math.sin(sunAzimuth) * h);
  }
  updateSunPosition();

  // ---------------------------------------------------------------------------
  // Floor & Optional Grid
  // ---------------------------------------------------------------------------
  const floorGeo = new THREE.PlaneGeometry(26, 26);
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0.0 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const gridHelper = new THREE.GridHelper(GRID_N * PILLAR_SPACING + 2, GRID_N * 2, 0x999999, 0xcccccc);
  gridHelper.position.y = 0.01;
  gridHelper.visible = SHOW_GRID;
  scene.add(gridHelper);

  // ---------------------------------------------------------------------------
  // 5x5 White Architectural Pillars with Self-Modifying Shadow Rules
  // ---------------------------------------------------------------------------
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
  });

  const pillars = [];
  const half = (GRID_N - 1) * 0.5;
  const baseGeo = new THREE.BoxGeometry(1, 1, 1);

  for (let gx = 0; gx < GRID_N; gx++) {
    for (let gz = 0; gz < GRID_N; gz++) {
      const mesh = new THREE.Mesh(baseGeo, pillarMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const x = (gx - half) * PILLAR_SPACING;
      const z = (gz - half) * PILLAR_SPACING;
      const initH = 0.8 + rng() * 3.2;
      const initW = 0.55 + rng() * 0.45;
      const initD = 0.55 + rng() * 0.45;
      const initRot = Math.floor(rng() * 4) * (Math.PI / 2);

      mesh.position.set(x, initH * 0.5, z);
      mesh.scale.set(initW, initH, initD);
      mesh.rotation.y = initRot;
      scene.add(mesh);

      pillars.push({
        mesh,
        gx,
        gz,
        x,
        z,
        height: initH,
        targetHeight: initH,
        width: initW,
        depth: initD,
        rotY: initRot,
        targetRotY: initRot,
        ruleMode: Math.floor(rng() * 3), // 0: grow, 1: shrink+rotate, 2: step-height
        inShadow: false,
      });
    }
  }

  // Analytical shadow footprint check: does any other pillar cast a shadow onto pillar i's base?
  function evaluateShadowRules() {
    const sunDir = sunLight.position.clone().normalize();
    // Shadow projects opposite to horizontal sun vector
    const shadX = -sunDir.x / Math.max(0.25, sunDir.y);
    const shadZ = -sunDir.z / Math.max(0.25, sunDir.y);

    for (let i = 0; i < pillars.length; i++) {
      const target = pillars[i];
      let shaded = false;

      for (let j = 0; j < pillars.length; j++) {
        if (i === j) continue;
        const caster = pillars[j];
        // Vector from caster to target on XZ plane
        const dx = target.x - caster.x;
        const dz = target.z - caster.z;
        // Project onto shadow ray
        const rayLenSq = shadX * shadX + shadZ * shadZ;
        if (rayLenSq < 1e-4) continue;
        const t = (dx * shadX + dz * shadZ) / rayLenSq;
        if (t > 0 && t <= caster.height) {
          const projX = shadX * t;
          const projZ = shadZ * t;
          const perpDist = Math.hypot(dx - projX, dz - projZ);
          if (perpDist < (caster.width + target.width) * 0.48) {
            shaded = true;
            break;
          }
        }
      }

      target.inShadow = shaded;
      if (shaded) {
        // Execute self-modifying escape rule
        if (target.ruleMode === 0) {
          target.targetHeight = Math.min(4.6, target.targetHeight + 0.9);
          target.targetRotY += Math.PI * 0.5;
        } else if (target.ruleMode === 1) {
          target.targetHeight = Math.max(0.45, target.targetHeight - 0.75);
          target.targetRotY -= Math.PI * 0.25;
        } else {
          target.targetHeight = 0.6 + ((target.targetHeight * 1.618) % 3.8);
          target.targetRotY += Math.PI * 0.5;
        }
        // Mutate the pillar's own rule for next time
        target.ruleMode = (target.ruleMode + 1) % 3;
      } else {
        // Unshaded pillars slowly settle
        target.targetHeight = Math.max(0.65, target.targetHeight * 0.94);
      }
    }
  }

  function applyPalette() {
    const pal = getActivePalette();
    scene.background = new THREE.Color(pal.bg);
    floorMat.color.set(pal.floor);
    pillarMat.color.set(pal.pillar);
  }
  applyPalette();

  // ---------------------------------------------------------------------------
  // Pointer Interaction: Drag rotates overhead sun; click cycles palette
  // ---------------------------------------------------------------------------
  let isDragging = false;
  let dragMoved = false;
  let lastPointerX = 0;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragMoved = false;
    lastPointerX = e.clientX;
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    if (Math.abs(dx) > 3) dragMoved = true;
    sunAzimuth += dx * 0.012;
    lastPointerX = e.clientX;
    updateSunPosition();
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement || dragMoved) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
    evaluateShadowRules();
  });

  // ---------------------------------------------------------------------------
  // Animation Loop
  // ---------------------------------------------------------------------------
  let frameCount = 0;
  let lastRuleTime = 0;
  const clock = new THREE.Clock();

  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.elapsedTime;

    if (!isDragging) {
      sunAzimuth += dt * 0.14 * (ANIMATION_SPEED / 30);
      updateSunPosition();
    }

    if (elapsed - lastRuleTime >= RULE_INTERVAL_SEC) {
      lastRuleTime = elapsed;
      evaluateShadowRules();
    }

    const lerpRate = Math.min(1, dt * 3.2);
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      p.height += (p.targetHeight - p.height) * lerpRate;
      p.rotY += (p.targetRotY - p.rotY) * lerpRate;
      p.mesh.scale.y = p.height;
      p.mesh.position.y = p.height * 0.5;
      p.mesh.rotation.y = p.rotY;
    }

    renderer.render(scene, camera);
    frameCount++;
  }

  evaluateShadowRules();
  animate();

  // === INFO OVERLAY (toggled with I) ===
  {
    const infoContainer = document.getElementById("canvas-container") || document.body;
    infoContainer.style.position = "relative";

    const existingBtn = document.getElementById("cc-info-btn");
    if (existingBtn) existingBtn.remove();
    const existingOverlay = document.getElementById("cc-info-overlay");
    if (existingOverlay) existingOverlay.remove();

    const INFO_TITLE = "6-14. Constraint Wildcard: Zero Color, Pure Shadow-Casting Rule Blocks";
    const INFO_PROMPT = "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js monochrome white blocks rearranging by their own shadow map.";
    const INFO_DESC = "A grid of matte white pillars stands on a bright floor with only gray and black shadows—no color at all. Whenever a pillar falls into another pillar's shadow, it grows or turns to reach the light, casting new shadows on its neighbors in a slow, endless dance. Drag across the screen to move the overhead sun.";
    const INFO_LEWITT = "Sol LeWitt’s written rules never changed or reacted to the room around them. Here, the blocks notice their own shadows and rewrite their own instructions to grow and turn toward the light.";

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
