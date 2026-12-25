/**
 * Sketch 5-11: Harmonic Quorum Pendulum Array
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js coupled Kuramoto oscillators negotiating phase sync."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 511; // default: 511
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

  const GRID_N = 10; // default: 10 (100 vertical rods)
  const COUPLING_MAX = 2.6; // default: 2.6
  const META_FREQ = 0.28; // default: 0.28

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
    // 0: Soto Kinetic Op Art (Kuler)
    { bg: "#F4F3EF", fg: "#141414", accents: ["#FFFFFF", "#181818", "#D62828"] },
    // 1: Bauhaus Penetrable (Kuler)
    { bg: "#EFEAE0", fg: "#1C1C1C", accents: ["#F7F4ED", "#1D4E89", "#E9C46A"] },
    // 2: Minimalist Graphite (Kuler)
    { bg: "#ECEFF1", fg: "#1C242B", accents: ["#FFFFFF", "#293241", "#E07A5F"] },
    // 3: Gallery Ochre (Kuler)
    { bg: "#F5F0E6", fg: "#201E1D", accents: ["#FAF8F4", "#386641", "#BC4749"] },
    // 4: Prussian Op (Kuler)
    { bg: "#F0F2F5", fg: "#121720", accents: ["#FFFFFF", "#2B2D42", "#EF233C"] },
    // 5: Grayscale
    { bg: "#EAEAEA", fg: "#141414", accents: ["#F8F8F8", "#222222", "#666666"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", accents: ["#FFFFFF", "#000000", "#000000"] }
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
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 2.2, 13.5);
  camera.lookAt(0, -0.4, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.78));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.62);
  dirLight.position.set(6, 10, 9);
  dirLight.castShadow = true;
  scene.add(dirLight);

  const arrayGroup = new THREE.Group();
  scene.add(arrayGroup);

  // === 100 COUPLED KURAMOTO PENDULUM RODS ===
  const count = GRID_N * GRID_N;
  const rodGeo = new THREE.BoxGeometry(0.085, 2.6, 0.085);
  rodGeo.translate(0, -1.3, 0); // Pivot at top
  const rodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });
  const rodInstanced = new THREE.InstancedMesh(rodGeo, rodMat, count);
  rodInstanced.castShadow = true;
  arrayGroup.add(rodInstanced);

  const spacing = 0.66;
  const offset = -((GRID_N - 1) * spacing) * 0.5;
  const rods = [];

  for (let r = 0; r < GRID_N; r++) {
    for (let c = 0; c < GRID_N; c++) {
      rods.push({
        r,
        c,
        x: offset + c * spacing,
        z: offset + r * spacing,
        theta: rand() * Math.PI * 2,
        omega: 1.9 + (rand() - 0.5) * 0.45,
        nextTheta: 0
      });
    }
  }

  function applyPalette() {
    const pal = getActivePalette();
    scene.background = new THREE.Color(pal.bg);
  }

  // === POINTER PROXIMITY LOCALLY REVERSES COUPLING SIGN ===
  const pointerWorld = { x: 99, z: 99, active: false };
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hitPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(hitPlane, pt)) {
      pointerWorld.x = pt.x;
      pointerWorld.z = pt.z;
      pointerWorld.active = true;
    }
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    pointerWorld.active = false;
  });

  window.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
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
  const tmpColor = new THREE.Color();
  let frameCount = 0;
  let elapsed = 0;
  let lastNow = performance.now();

  handleResize();
  applyPalette();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(0.04, (now - lastNow) / 1000) * (ANIMATION_SPEED / 30);
    lastNow = now;
    elapsed += dt;
    frameCount++;

    // Meta-oscillator alternates coupling between positive (sync) and negative (anti-phase)
    const globalK = Math.sin(elapsed * META_FREQ) * COUPLING_MAX;

    for (let i = 0; i < count; i++) {
      const rod = rods[i];
      let localK = globalK;
      if (pointerWorld.active) {
        const d = Math.hypot(rod.x - pointerWorld.x, rod.z - pointerWorld.z);
        if (d < 2.2) localK = -globalK * 1.4;
      }

      // 4-neighbor Kuramoto coupling
      let sumSin = 0;
      let nCount = 0;
      if (rod.c > 0) {
        sumSin += Math.sin(rods[i - 1].theta - rod.theta);
        nCount++;
      }
      if (rod.c < GRID_N - 1) {
        sumSin += Math.sin(rods[i + 1].theta - rod.theta);
        nCount++;
      }
      if (rod.r > 0) {
        sumSin += Math.sin(rods[i - GRID_N].theta - rod.theta);
        nCount++;
      }
      if (rod.r < GRID_N - 1) {
        sumSin += Math.sin(rods[i + GRID_N].theta - rod.theta);
        nCount++;
      }

      rod.nextTheta = rod.theta + (rod.omega + (localK / nCount) * sumSin) * dt;
    }

    const pal = getActivePalette();
    const colA = new THREE.Color(pal.accents[0]);
    const colB = new THREE.Color(pal.accents[1]);
    const colC = new THREE.Color(pal.accents[2]);

    for (let i = 0; i < count; i++) {
      const rod = rods[i];
      rod.theta = rod.nextTheta;
      const swingX = Math.sin(rod.theta) * 0.42;
      const swingZ = Math.cos(rod.theta) * 0.12;

      dummy.position.set(rod.x, 1.35, rod.z);
      dummy.rotation.set(swingZ, 0, swingX);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rodInstanced.setMatrixAt(i, dummy.matrix);

      const checker = (rod.r + rod.c) % 2 === 0;
      tmpColor.copy(checker ? colB : colA);
      if (pointerWorld.active && Math.hypot(rod.x - pointerWorld.x, rod.z - pointerWorld.z) < 2.0) {
        tmpColor.lerp(colC, 0.7);
      }
      rodInstanced.setColorAt(i, tmpColor);
    }

    rodInstanced.instanceMatrix.needsUpdate = true;
    if (rodInstanced.instanceColor) rodInstanced.instanceColor.needsUpdate = true;

    arrayGroup.rotation.y = Math.sin(elapsed * 0.14) * 0.35;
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
    titleEl.textContent = "5-11 · Harmonic Quorum Pendulum Array";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js coupled Kuramoto oscillators negotiating phase sync.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A grid of 100 thin black-and-white rods swings back and forth overhead like a field of pendulums. Over time, the rods drift between moving together in smooth waves and swinging opposite their neighbors in a checkerboard pattern. Move your pointer over the grid to make nearby rods swing out of step.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt's grids were written once and never moved. These 100 swinging rods constantly argue over their timing, falling in and out of sync live." };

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
