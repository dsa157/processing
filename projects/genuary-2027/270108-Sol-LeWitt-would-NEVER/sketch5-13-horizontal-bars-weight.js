/**
 * Sketch 5-13: Constraint Wildcard: Pure Horizontal Bars Negotiating Weight
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js horizontal-bars-only system balancing total ink."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 513; // default: 513
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 5; // default: 5 (Off-white & pure black monochrome)
  const SHOW_GRID = false; // default: false

  const BAR_COUNT = 32; // default: 32
  const TARGET_INK_RATIO = 0.4; // default: 0.40 (strict 40% ink conservation)
  const FRAME_W = 6.2; // default: 6.2
  const FRAME_H = 7.6; // default: 7.6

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
    // 0: Swiss Warm Paper (Kuler)
    { bg: "#F4F1EA", fg: "#141414" },
    // 1: Archival Stone (Kuler)
    { bg: "#ECEAE4", fg: "#1C1C1C" },
    // 2: Cool Drafting (Kuler)
    { bg: "#ECEFF1", fg: "#181E24" },
    // 3: Cream Linen (Kuler)
    { bg: "#F6F0E6", fg: "#1F1D1A" },
    // 4: Gallery Concrete (Kuler)
    { bg: "#E6E8EA", fg: "#16181A" },
    // 5: Grayscale (Off-white + Black)
    { bg: "#F2F1EC", fg: "#0A0A0A" },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000" }
  ];

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p.fg : p.bg,
      fg: INVERT_BG ? p.bg : p.fg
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
  const camera = new THREE.OrthographicCamera(-4.5, 4.5, 4.5, -4.5, 0.1, 20);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);

  // === 32 STRICTLY HORIZONTAL PARALLEL BARS ===
  const barGeo = new THREE.PlaneGeometry(FRAME_W, 1.0);
  const barMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });
  const bars = [];

  const slotH = FRAME_H / BAR_COUNT;
  for (let i = 0; i < BAR_COUNT; i++) {
    const mesh = new THREE.Mesh(barGeo, barMat);
    const y = FRAME_H * 0.5 - (i + 0.5) * slotH;
    mesh.position.set(0, y, 0);
    scene.add(mesh);

    bars.push({
      mesh,
      y,
      weight: 1.0,
      freq: 0.45 + rand() * 0.85,
      phase: rand() * Math.PI * 2
    });
  }

  function applyPalette() {
    const pal = getActivePalette();
    scene.background = new THREE.Color(pal.bg);
    barMat.color.set(pal.fg);
  }

  // === POINTER VERTICAL POSITION THICKENS NEAREST BAR ===
  const pointerState = { y: 0, active: false };
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointerState.y = ny * camera.top;
    pointerState.active = true;
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    pointerState.active = false;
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
    const halfH = FRAME_H * 0.58;
    camera.left = -halfH * aspect;
    camera.right = halfH * aspect;
    camera.top = halfH;
    camera.bottom = -halfH;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP (STRICT 40% TOTAL INK CONSERVATION) ===
  let frameCount = 0;
  let elapsed = 0;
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

    const totalInkHeight = FRAME_H * TARGET_INK_RATIO;
    let sumRaw = 0;

    // Traveling emphasis wave + pointer vertical boost
    const focusY = Math.sin(elapsed * 0.65) * (FRAME_H * 0.36);

    for (let i = 0; i < BAR_COUNT; i++) {
      const b = bars[i];
      const waveDist = Math.abs(b.y - focusY);
      const waveBoost = Math.exp(-waveDist * waveDist * 0.55) * 2.4;
      let pointerBoost = 0;
      if (pointerState.active) {
        const pd = Math.abs(b.y - pointerState.y);
        pointerBoost = Math.exp(-pd * pd * 1.4) * 3.8;
      }
      const raw = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(elapsed * b.freq + b.phase)) + waveBoost + pointerBoost;
      b.weight = raw;
      sumRaw += raw;
    }

    // Normalize so total black ink area is strictly 40% of the frame height
    for (let i = 0; i < BAR_COUNT; i++) {
      const b = bars[i];
      const h = Math.min(slotH * 0.92, (b.weight / sumRaw) * totalInkHeight);
      b.mesh.scale.y = Math.max(0.012, h);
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
    titleEl.textContent = "5-13 · Constraint Wildcard: Pure Horizontal Bars Negotiating Weight";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js horizontal-bars-only system balancing total ink.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Thirty-two black horizontal bars stack inside a tall frame, sharing the same total amount of ink at all times. Whenever one bar grows thicker, the other bars quickly slim down or split apart to keep the balance even. Move your pointer up and down to thicken the nearest bar and watch the rest adjust.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt measured his horizontal bands once with fixed rules. Here, 32 bars constantly argue over thickness and spacing, rebalancing themselves live." };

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
