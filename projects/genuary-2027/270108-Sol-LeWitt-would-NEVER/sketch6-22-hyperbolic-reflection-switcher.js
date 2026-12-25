/**
 * Sketch 6-22: Hyperbolic Reflection Rule-Switcher
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Poincaré disk mutating its own {p, q} tiling signature."
 * Version: 2026.12.25.12.05.00
 */
(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Parameters (with original default values)
  // ---------------------------------------------------------------------------
  const SEED = 27010822; // default: 27010822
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

  // Sketch-specific parameters
  const SWITCH_INTERVAL_SEC = 2.6; // default: 2.6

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
  // [bg, washA, washB, inkLine]
  // ---------------------------------------------------------------------------
  const PALETTES = [
    // 0: LeWitt Hyperbolic (Kuler-inspired)
    ["#f6f4ee", "#e63946", "#1d3557", "#141414"],
    // 1: Bauhaus Disk (Kuler-inspired)
    ["#fafafa", "#d90429", "#ffd100", "#111111"],
    // 2: Nocturne Escher (Kuler-inspired)
    ["#121418", "#e76f51", "#2a9d8f", "#f4f4f0"],
    // 3: Architectural Ochre (Kuler-inspired)
    ["#f2ede4", "#d95d39", "#3d5a80", "#1f1d1a"],
    // 4: Cobalt & Ivory (Kuler-inspired)
    ["#eef3f8", "#1d4e89", "#f79256", "#121820"],
    // 5: Grayscale
    ["#f2f2f2", "#cccccc", "#888888", "#1a1a1a"],
    // 6: Pure B&W
    ["#ffffff", "#e8e8e8", "#ffffff", "#000000"],
  ];

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p[3] : p[0],
      washA: p[1],
      washB: p[2],
      ink: INVERT_BG ? p[0] : p[3],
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
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 2;

  // ---------------------------------------------------------------------------
  // Hyperbolic {p, q} Signatures
  // ---------------------------------------------------------------------------
  const SIGNATURES = [
    [4, 5],
    [5, 4],
    [6, 4],
    [7, 3],
    [4, 6],
  ];
  let sigIndex = Math.floor(rng() * SIGNATURES.length);
  let curP = SIGNATURES[sigIndex][0];
  let curQ = SIGNATURES[sigIndex][1];

  const uniforms = {
    uResolution: { value: new THREE.Vector2(800, 800) },
    uTime: { value: 0 },
    uPQ: { value: new THREE.Vector2(curP, curQ) },
    uBg: { value: new THREE.Color() },
    uWashA: { value: new THREE.Color() },
    uWashB: { value: new THREE.Color() },
    uInk: { value: new THREE.Color() },
    uShowGrid: { value: SHOW_GRID ? 1.0 : 0.0 },
  };

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const fragmentShader = `
    precision highp float;
    varying vec2 vUv;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform vec2 uPQ;
    uniform vec3 uBg;
    uniform vec3 uWashA;
    uniform vec3 uWashB;
    uniform vec3 uInk;
    uniform float uShowGrid;

    void main() {
      float minDim = min(uResolution.x, uResolution.y);
      vec2 p = (vUv - 0.5) * (uResolution / minDim) * 2.25;
      float r = length(p);

      if (r > 1.0) {
        gl_FragColor = vec4(uBg, 1.0);
        return;
      }

      // Gentle hyperbolic rotation
      float ang = uTime * 0.15;
      float ca = cos(ang);
      float sa = sin(ang);
      vec2 z = mat2(ca, -sa, sa, ca) * p;

      float pi = 3.14159265;
      float P = max(3.0, uPQ.x);
      float Q = max(3.0, uPQ.y);
      float angleP = pi / P;
      float angleQ = pi / Q;

      // Circle inversion parameters for {P, Q} Poincare tiling
      float cosQ = cos(angleQ);
      float sinP = sin(angleP);
      float denom = max(0.05, sqrt(max(0.001, cosQ * cosQ - sinP * sinP)));
      float cDist = cosQ / denom;
      float cRad = sinP / denom;
      vec2 cCenter = vec2(cDist, 0.0);

      float parity = 0.0;
      for (int i = 0; i < 28; i++) {
        // Fold into fundamental angular wedge [0, pi/P]
        float a = atan(z.y, z.x);
        float sector = floor(a / (2.0 * angleP) + 0.5);
        a -= sector * 2.0 * angleP;
        if (a < 0.0) {
          a = -a;
          parity += 1.0;
        }
        z = vec2(cos(a), sin(a)) * length(z);

        // Reflect across hyperbolic geodesic circle
        vec2 d = z - cCenter;
        float d2 = dot(d, d);
        if (d2 < cRad * cRad) {
          z = cCenter + d * (cRad * cRad / max(d2, 0.0001));
          parity += 1.0;
        }
      }

      // Distance to fundamental domain edges
      float edgeY = abs(z.y);
      float edgeDiag = abs(z.y * cos(angleP) - z.x * sin(angleP));
      float edgeCirc = abs(length(z - cCenter) - cRad);
      float minEdge = min(min(edgeY, edgeDiag), edgeCirc);

      float fw = max(fwidth(minEdge), 0.002);
      float line = 1.0 - smoothstep(0.0, fw * 1.6, minEdge);

      // Flat primary washes based on reflection parity
      float even = mod(parity, 2.0);
      vec3 fillCol = mix(mix(uBg, uWashA, 0.22), mix(uBg, uWashB, 0.22), even);
      vec3 col = mix(fillCol, uInk, line * 0.9);

      // Crisp outer Poincare disk rim
      float rim = 1.0 - smoothstep(0.0, 0.012, abs(r - 0.992));
      col = mix(col, uInk, rim);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      extensions: { derivatives: true },
    })
  );
  scene.add(quad);

  function applyPalette() {
    const pal = getActivePalette();
    uniforms.uBg.value.set(pal.bg);
    uniforms.uWashA.value.set(pal.washA);
    uniforms.uWashB.value.set(pal.washB);
    uniforms.uInk.value.set(pal.ink);
  }
  applyPalette();

  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    uniforms.uResolution.value.set(width, height);
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // ---------------------------------------------------------------------------
  // Interaction: Click advances {p, q} signature immediately & cycles palette
  // ---------------------------------------------------------------------------
  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    sigIndex = (sigIndex + 1) % SIGNATURES.length;
    applyPalette();
  });

  // ---------------------------------------------------------------------------
  // Animation Loop
  // ---------------------------------------------------------------------------
  let frameCount = 0;
  let lastSwitch = 0;
  const clock = new THREE.Clock();

  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.elapsedTime;
    uniforms.uTime.value = elapsed;

    if (elapsed - lastSwitch >= SWITCH_INTERVAL_SEC * (30 / ANIMATION_SPEED)) {
      lastSwitch = elapsed;
      sigIndex = (sigIndex + 1) % SIGNATURES.length;
    }

    const target = SIGNATURES[sigIndex];
    curP += (target[0] - curP) * Math.min(1, dt * 3.0);
    curQ += (target[1] - curQ) * Math.min(1, dt * 3.0);
    uniforms.uPQ.value.set(curP, curQ);

    renderer.render(scene, camera);
    frameCount++;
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

    const INFO_TITLE = "6-22. Hyperbolic Reflection Rule-Switcher";
    const INFO_PROMPT = "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Poincaré disk mutating its own {p, q} tiling signature.";
    const INFO_DESC = "Curved, mirror-like patterns fill a circle with crisp lines and flat blocks of primary color. The pattern checks its own balance at the center and smoothly refolds itself into a brand-new repeating tiling. Click anywhere to jump straight to the next pattern.";
    const INFO_LEWITT = "Sol LeWitt’s written rules stuck to one fixed grid that never changed. Here, the curved mirror pattern watches its own symmetry and rewrites its own instructions to fold into new shapes.";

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
