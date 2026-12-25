/**
 * 5-18: Optical Moiré Phase-Lock Loop
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js overlapping shader grids negotiating Moiré resonance."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 51808; // default: 51808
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

  const BASE_FREQ = 42.0; // default: 42.0
  const LINE_THICKNESS = 0.34; // default: 0.34
  const HOLD_DURATION = 2.4; // default: 2.4
  const PLANE_GAP = 0.45; // default: 0.45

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
    // 0: Op Art Ink (Adobe Kuler)
    { bg: "#F5F2EB", fg: "#141414", accents: ["#141414", "#D93829", "#1E5AA8"] },
    // 1: Kinetic Cobalt (Adobe Kuler)
    { bg: "#F0F3F6", fg: "#102542", accents: ["#102542", "#F87060", "#2B5B84"] },
    // 2: Vermilion Beat (Adobe Kuler)
    { bg: "#F7F4EE", fg: "#1C1C1C", accents: ["#C83E2B", "#1F271B", "#E0A458"] },
    // 3: Architectural Cyan (Adobe Kuler)
    { bg: "#EEF4F5", fg: "#1A2B34", accents: ["#1A2B34", "#007EA7", "#E63946"] },
    // 4: Ochre Interference (Adobe Kuler)
    { bg: "#F4EFE6", fg: "#231F20", accents: ["#231F20", "#D97724", "#2E5E6E"] },
    // 5: Grayscale
    { bg: "#EDEDED", fg: "#181818", accents: ["#181818", "#555555", "#888888"] },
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
  camera.position.set(0, 0, 13.5);
  camera.lookAt(0, 0, 0);

  // === MOIRÉ LINE-GRID SHADER ===
  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    precision highp float;
    varying vec2 vUv;
    uniform float uFreq;
    uniform float uThickness;
    uniform float uAngle;
    uniform float uScale;
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uIsCross;

    void main() {
      vec2 p = (vUv - 0.5) * uScale;
      float c = cos(uAngle);
      float s = sin(uAngle);
      vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);

      float fx = abs(fract(rp.x * uFreq + 0.5) - 0.5);
      float aax = fwidth(rp.x * uFreq) * 0.75;
      float lx = 1.0 - smoothstep(uThickness * 0.5 - aax, uThickness * 0.5 + aax, fx);

      float mask = lx;
      if (uIsCross > 0.5) {
        float fy = abs(fract(rp.y * uFreq + 0.5) - 0.5);
        float aay = fwidth(rp.y * uFreq) * 0.75;
        float ly = 1.0 - smoothstep(uThickness * 0.5 - aay, uThickness * 0.5 + aay, fy);
        mask = max(lx, ly * 0.55);
      }

      // Soft circular architectural vignette
      float rad = length(vUv - 0.5);
      float clip = 1.0 - smoothstep(0.47, 0.485, rad);
      float alpha = mask * clip * uOpacity;
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(uColor, alpha);
    }
  `;

  const planeGeo = new THREE.PlaneGeometry(7.2, 7.2);

  const lowerMat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    extensions: { derivatives: true },
    uniforms: {
      uFreq: { value: BASE_FREQ },
      uThickness: { value: LINE_THICKNESS },
      uAngle: { value: 0.0 },
      uScale: { value: 1.0 },
      uColor: { value: new THREE.Color() },
      uOpacity: { value: 0.92 },
      uIsCross: { value: 1.0 }
    }
  });

  const upperMat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    extensions: { derivatives: true },
    uniforms: {
      uFreq: { value: BASE_FREQ },
      uThickness: { value: LINE_THICKNESS },
      uAngle: { value: 0.06 },
      uScale: { value: 1.02 },
      uColor: { value: new THREE.Color() },
      uOpacity: { value: 0.88 },
      uIsCross: { value: 1.0 }
    }
  });

  const lowerPlane = new THREE.Mesh(planeGeo, lowerMat);
  lowerPlane.position.z = -PLANE_GAP * 0.5;
  scene.add(lowerPlane);

  const upperPlane = new THREE.Mesh(planeGeo, upperMat);
  upperPlane.position.z = PLANE_GAP * 0.5;
  scene.add(upperPlane);

  // Outer architectural ring frame
  const ringGeo = new THREE.RingGeometry(3.52, 3.58, 96);
  const ringMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.z = PLANE_GAP * 0.6;
  scene.add(ringMesh);

  function applyPalette() {
    const colors = getActiveColors();
    scene.background = new THREE.Color(colors.bg);
    lowerMat.uniforms.uColor.value.set(colors.accents[0]);
    upperMat.uniforms.uColor.value.set(colors.accents[1]);
    ringMat.color.set(colors.fg);
  }
  applyPalette();

  // === HARMONIC MOIRÉ TARGETS ===
  const harmonicTargets = [
    { angle: 0.045, scale: 1.0 },
    { angle: 0.09, scale: 1.04 },
    { angle: -0.055, scale: 0.97 },
    { angle: 0.14, scale: 1.02 },
    { angle: -0.11, scale: 1.05 }
  ];
  let targetIdx = Math.floor(rand() * harmonicTargets.length);
  let curAngle = 0.02;
  let curScale = 1.0;
  let holdTimer = 0;
  let pointerNudge = 0;

  // === INTERACTION ===
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNudge = nx * 0.08;
  });

  renderer.domElement.addEventListener("pointerleave", () => {
    pointerNudge = 0;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
    targetIdx = (targetIdx + 1) % harmonicTargets.length;
    holdTimer = 0;
  });

  // === RESIZE ===
  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.position.z = width < height ? 19.0 : 13.5;
    camera.updateProjectionMatrix();
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let lastTime = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTime) / 1000) * (ANIMATION_SPEED / 30);
    lastTime = now;

    const target = harmonicTargets[targetIdx];
    const desiredAngle = target.angle + pointerNudge;
    const angleErr = desiredAngle - curAngle;
    const scaleErr = target.scale - curScale;

    curAngle += angleErr * Math.min(1, dt * 1.4);
    curScale += scaleErr * Math.min(1, dt * 1.4);

    if (Math.abs(angleErr) < 0.004 && Math.abs(scaleErr) < 0.004) {
      holdTimer += dt;
      if (holdTimer >= HOLD_DURATION) {
        holdTimer = 0;
        targetIdx = (targetIdx + 1) % harmonicTargets.length;
      }
    }

    const t = now * 0.0004;
    lowerMat.uniforms.uAngle.value = Math.sin(t * 0.5) * 0.04;
    upperMat.uniforms.uAngle.value = lowerMat.uniforms.uAngle.value + curAngle;
    upperMat.uniforms.uScale.value = curScale;

    // Subtle 3D parallax tilt
    scene.rotation.y = Math.sin(t * 0.7) * 0.14;
    scene.rotation.x = Math.cos(t * 0.5) * 0.09;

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
    titleEl.textContent = "5-18 · Optical Moiré Phase-Lock Loop";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js overlapping shader grids negotiating Moiré resonance.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Two see-through grids of crisp lines sit layered one in front of the other. They slowly drift and turn until their overlapping stripes lock into a bold shimmering wave pattern, hold it for a moment, and then shift again to find a new one. Move your pointer to nudge the front layer and change the pattern.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt's overlapping grids were drawn once from fixed rules. Here, two shifting layers constantly argue over their pattern, changing their overlap live." };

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
