/**
 * Sketch 5-6: Constraint Wildcard: Zero Overlaps Allowed
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js strictly non-overlapping kinetic geometric packing."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 506; // default: 506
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

  const SHAPE_COUNT = 40; // default: 40
  const FRAME_SIZE = 7.2; // default: 7.2
  const REQUEST_INTERVAL = 1.1; // default: 1.1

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
    // 0: Mondrian Sliding Puzzle (Kuler)
    { bg: "#F4F2EC", fg: "#161616", accents: ["#D62828", "#1D4E89", "#F2C14E", "#222222", "#E6E2D8"] },
    // 1: Bauhaus Mosaic (Kuler)
    { bg: "#EFEAE0", fg: "#1C1C1C", accents: ["#C83E2B", "#264653", "#E9C46A", "#4A4E69", "#DAD3C4"] },
    // 2: Swiss Graphic (Kuler)
    { bg: "#F7F7F5", fg: "#111111", accents: ["#E63946", "#2B59C3", "#FFB703", "#1D1D1D", "#DDE0E3"] },
    // 3: Architectural Ochre (Kuler)
    { bg: "#F1ECE2", fg: "#201E1D", accents: ["#BC4749", "#386641", "#F2A65A", "#2B2D42", "#D8CFC2"] },
    // 4: Nordic Blocks (Kuler)
    { bg: "#ECEFF1", fg: "#1C252C", accents: ["#E07A5F", "#3D5A80", "#81B29A", "#293241", "#CFD8DC"] },
    // 5: Grayscale
    { bg: "#ECECEC", fg: "#141414", accents: ["#222222", "#555555", "#888888", "#BBBBBB", "#3A3A3A"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", accents: ["#000000", "#000000", "#000000", "#000000", "#000000"] }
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
  const camera = new THREE.OrthographicCamera(-4.5, 4.5, 4.5, -4.5, 0.1, 50);
  camera.position.set(0, 0, 12);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.45);
  dirLight.position.set(4, 6, 10);
  scene.add(dirLight);

  // Gallery frame border
  const frameBorder = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(FRAME_SIZE, FRAME_SIZE, 0.3)),
    new THREE.LineBasicMaterial({ color: 0x161616 })
  );
  scene.add(frameBorder);

  // Extruded rectangle & right-triangle geometries
  const rectGeo = new THREE.BoxGeometry(1, 1, 0.18);
  const triShape = new THREE.Shape();
  triShape.moveTo(-0.5, -0.5);
  triShape.lineTo(0.5, -0.5);
  triShape.lineTo(-0.5, 0.5);
  triShape.closePath();
  const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.18, bevelEnabled: false });
  triGeo.translate(0, 0, -0.09);

  // Spawn 40 non-overlapping shapes on an initial grid
  const shapes = [];
  const cols = 8;
  const rows = 5;
  const cellW = FRAME_SIZE / cols;
  const cellH = FRAME_SIZE / rows;

  for (let i = 0; i < SHAPE_COUNT; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const isTri = rand() < 0.35;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7,
      metalness: 0.05
    });
    const mesh = new THREE.Mesh(isTri ? triGeo : rectGeo, mat);
    scene.add(mesh);

    const w = 0.48 + rand() * 0.35;
    const h = 0.48 + rand() * 0.42;
    const x = -FRAME_SIZE * 0.5 + (c + 0.5) * cellW;
    const y = -FRAME_SIZE * 0.5 + (r + 0.5) * cellH;

    shapes.push({
      mesh,
      isTri,
      x,
      y,
      w,
      h,
      targetW: w,
      targetH: h,
      rotSteps: Math.floor(rand() * 4),
      colorIdx: i % 5
    });
  }

  function applyPalette() {
    const pal = getActivePalette();
    scene.background = new THREE.Color(pal.bg);
    frameBorder.material.color.set(pal.fg);
    for (let i = 0; i < shapes.length; i++) {
      shapes[i].mesh.material.color.set(pal.accents[shapes[i].colorIdx % pal.accents.length]);
    }
  }

  // === POINTER HOVER RIGID BLOCK ===
  const pointerWorld = { x: 99, y: 99, active: false };
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointerWorld.x = nx * camera.right;
    pointerWorld.y = ny * camera.top;
    pointerWorld.active = true;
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
    const aspect = width / height;
    const half = FRAME_SIZE * 0.6;
    if (aspect >= 1) {
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
    } else {
      camera.left = -half;
      camera.right = half;
      camera.top = half / aspect;
      camera.bottom = -half / aspect;
    }
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === STRICT ZERO-OVERLAP AABB SOLVER ===
  const MARGIN = 0.06;
  const HALF_FRAME = FRAME_SIZE * 0.5 - 0.08;

  function resolveCollisions() {
    for (let iter = 0; iter < 12; iter++) {
      // Pointer rigid block push
      if (pointerWorld.active) {
        const pHalf = 0.65;
        for (let i = 0; i < shapes.length; i++) {
          const s = shapes[i];
          const dx = s.x - pointerWorld.x;
          const dy = s.y - pointerWorld.y;
          const ox = s.w * 0.5 + pHalf - Math.abs(dx);
          const oy = s.h * 0.5 + pHalf - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (ox < oy) s.x += (dx >= 0 ? 1 : -1) * ox;
            else s.y += (dy >= 0 ? 1 : -1) * oy;
          }
        }
      }

      // Pairwise strictly non-overlapping separation
      for (let i = 0; i < shapes.length; i++) {
        for (let j = i + 1; j < shapes.length; j++) {
          const a = shapes[i];
          const b = shapes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const ox = (a.w + b.w) * 0.5 + MARGIN - Math.abs(dx);
          const oy = (a.h + b.h) * 0.5 + MARGIN - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (ox < oy) {
              const push = (dx >= 0 ? 1 : -1) * (ox * 0.5 + 0.001);
              a.x -= push;
              b.x += push;
            } else {
              const push = (dy >= 0 ? 1 : -1) * (oy * 0.5 + 0.001);
              a.y -= push;
              b.y += push;
            }
          }
        }
      }

      // Clamp inside gallery frame; compress slightly if squeezed
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        const maxX = HALF_FRAME - s.w * 0.5;
        const maxY = HALF_FRAME - s.h * 0.5;
        if (s.x < -maxX) s.x = -maxX;
        if (s.x > maxX) s.x = maxX;
        if (s.y < -maxY) s.y = -maxY;
        if (s.y > maxY) s.y = maxY;
      }
    }
  }

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let elapsed = 0;
  let lastReq = 0;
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

    // Periodically a shape requests a 90° rotation or scale-up
    if (elapsed - lastReq >= REQUEST_INTERVAL) {
      lastReq = elapsed;
      const idx = Math.floor(rand() * shapes.length);
      const s = shapes[idx];
      if (rand() < 0.5) {
        // 90° rotation swaps width & height
        const tmp = s.targetW;
        s.targetW = s.targetH;
        s.targetH = tmp;
        s.rotSteps = (s.rotSteps + 1) % 4;
      } else {
        s.targetW = 0.45 + rand() * 0.85;
        s.targetH = 0.45 + rand() * 0.85;
      }
    }

    for (let i = 0; i < shapes.length; i++) {
      const s = shapes[i];
      s.w += (s.targetW - s.w) * Math.min(1, dt * 4.0);
      s.h += (s.targetH - s.h) * Math.min(1, dt * 4.0);
    }

    resolveCollisions();

    for (let i = 0; i < shapes.length; i++) {
      const s = shapes[i];
      s.mesh.position.set(s.x, s.y, 0);
      s.mesh.scale.set(s.w, s.h, 1);
      s.mesh.rotation.z = s.isTri ? (s.rotSteps * Math.PI) / 2 : 0;
    }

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
    titleEl.textContent = "5-6 · Constraint Wildcard: Zero Overlaps Allowed";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js strictly non-overlapping kinetic geometric packing.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Forty flat colored blocks and triangles pack tightly inside a square frame, trying to turn or grow without ever overlapping. Every time one moves, its neighbors scoot, slide, and squeeze out of the way like pieces in a lively puzzle. Move your pointer through the frame to push the shapes apart.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt wrote fixed instructions once and walked away. Here, 40 shapes constantly argue with the 'no overlapping' rule, shoving each other aside live." };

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
