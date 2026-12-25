/**
 * Sketch 6-18: Chladni Eigenmode Feedback Loop
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Chladni plate whose nodal density rewrites its own (n, m) indices."
 * Version: 2026.12.25.12.05.00
 */
(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Parameters (with original default values)
  // ---------------------------------------------------------------------------
  const SEED = 27010818; // default: 27010818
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
  const STEP_INTERVAL_SEC = 1.8; // default: 1.8
  const MAX_MODE = 8; // default: 8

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
  // [bg, washA, washB, nodalInk, probeLine]
  // ---------------------------------------------------------------------------
  const PALETTES = [
    // 0: Primary Ink Wash (Kuler-inspired)
    ["#f6f4ee", "#e63946", "#1d3557", "#141414", "#f4a261"],
    // 1: Architectural Cyanotype (Kuler-inspired)
    ["#f2f6fa", "#2a6f97", "#89c2d9", "#0b132b", "#e63946"],
    // 2: Ochre & Charcoal (Kuler-inspired)
    ["#f5efe6", "#d95d39", "#e09f3e", "#1f1d1a", "#3d5a80"],
    // 3: Studio Nocturne (Kuler-inspired)
    ["#14161a", "#e76f51", "#2a9d8f", "#f4f4f0", "#e9c46a"],
    // 4: Bauhaus Plate (Kuler-inspired)
    ["#fafafa", "#d90429", "#ffd100", "#111111", "#00509d"],
    // 5: Grayscale
    ["#f0f0f0", "#cccccc", "#888888", "#1a1a1a", "#444444"],
    // 6: Pure B&W
    ["#ffffff", "#e6e6e6", "#ffffff", "#000000", "#000000"],
  ];

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p[3] : p[0],
      washA: p[1],
      washB: p[2],
      ink: INVERT_BG ? p[0] : p[3],
      probe: p[4],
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
  // Chladni Mode State & Nodal Density Probe
  // ---------------------------------------------------------------------------
  let modeN = 2 + Math.floor(rng() * 3);
  let modeM = 3 + Math.floor(rng() * 4);
  let curN = modeN;
  let curM = modeM;
  let probeY = 0.5;
  let pointerActive = false;

  function evalChladni(x, y, n, m) {
    return (
      Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) -
      Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y)
    );
  }

  function measureProbeDensityAndStep() {
    let crossings = 0;
    const samples = 64;
    let prev = evalChladni(0, probeY, modeN, modeM);
    for (let i = 1; i <= samples; i++) {
      const x = i / samples;
      const val = evalChladni(x, probeY, modeN, modeM);
      if ((prev <= 0 && val > 0) || (prev >= 0 && val < 0)) crossings++;
      prev = val;
    }
    const density = crossings / samples;
    if (density > 0.14) {
      const tmp = modeN;
      modeN = Math.max(1, (modeM % MAX_MODE) + 1);
      modeM = Math.max(1, ((tmp + 1) % MAX_MODE) + 1);
    } else {
      modeM = (modeM % MAX_MODE) + 1;
      if (modeM === modeN) modeM = (modeM % MAX_MODE) + 1;
    }
  }

  // ---------------------------------------------------------------------------
  // Chladni Eigenfunction Shader (GLSL ES 1.00 + derivatives)
  // ---------------------------------------------------------------------------
  const uniforms = {
    uResolution: { value: new THREE.Vector2(800, 800) },
    uTime: { value: 0 },
    uMode: { value: new THREE.Vector2(curN, curM) },
    uProbeY: { value: probeY },
    uBg: { value: new THREE.Color() },
    uWashA: { value: new THREE.Color() },
    uWashB: { value: new THREE.Color() },
    uInk: { value: new THREE.Color() },
    uProbe: { value: new THREE.Color() },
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
    uniform vec2 uMode;
    uniform float uProbeY;
    uniform vec3 uBg;
    uniform vec3 uWashA;
    uniform vec3 uWashB;
    uniform vec3 uInk;
    uniform vec3 uProbe;
    uniform float uShowGrid;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      float minDim = min(uResolution.x, uResolution.y);
      vec2 centered = (vUv - 0.5) * (uResolution / minDim);
      vec2 plate = centered * 1.18 + 0.5;

      if (plate.x < 0.0 || plate.x > 1.0 || plate.y < 0.0 || plate.y > 1.0) {
        gl_FragColor = vec4(uBg, 1.0);
        return;
      }

      float n = uMode.x;
      float m = uMode.y;
      float pi = 3.14159265;
      float val = cos(n * pi * plate.x) * cos(m * pi * plate.y) - cos(m * pi * plate.x) * cos(n * pi * plate.y);

      // Stepped ink washes
      vec3 col = uBg;
      if (val > 0.35) {
        col = mix(uBg, uWashA, 0.24);
      } else if (val < -0.35) {
        col = mix(uBg, uWashB, 0.24);
      }

      // Stippled nodal lines using fwidth
      float fw = max(fwidth(val), 0.002);
      float nodal = 1.0 - smoothstep(0.0, fw * 2.2, abs(val));
      float stipple = step(0.32, hash(floor(gl_FragCoord.xy * 0.75)));
      col = mix(col, uInk, nodal * (0.65 + 0.35 * stipple));

      // Plate border
      float edge = min(min(plate.x, 1.0 - plate.x), min(plate.y, 1.0 - plate.y));
      float border = 1.0 - smoothstep(0.004, 0.009, edge);
      col = mix(col, uInk, border * 0.85);

      // Optional grid
      if (uShowGrid > 0.5) {
        vec2 g = abs(fract(plate * 8.0 + 0.5) - 0.5);
        float gl = 1.0 - smoothstep(0.01, 0.02, min(g.x, g.y));
        col = mix(col, uInk, gl * 0.15);
      }

      // Drifting probe line
      float probeDist = abs(plate.y - uProbeY);
      float probeMask = 1.0 - smoothstep(0.003, 0.007, probeDist);
      col = mix(col, uProbe, probeMask * 0.9);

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
    uniforms.uProbe.value.set(pal.probe);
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
  // Interaction: Pointer position moves probe line; click cycles palette
  // ---------------------------------------------------------------------------
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    probeY = Math.min(0.95, Math.max(0.05, 1.0 - (e.clientY - rect.top) / rect.height));
    pointerActive = true;
  });

  renderer.domElement.addEventListener("pointerleave", () => {
    pointerActive = false;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
    measureProbeDensityAndStep();
  });

  // ---------------------------------------------------------------------------
  // Animation Loop
  // ---------------------------------------------------------------------------
  let frameCount = 0;
  let lastStep = 0;
  const clock = new THREE.Clock();

  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.elapsedTime;
    uniforms.uTime.value = elapsed;

    if (!pointerActive) {
      probeY = 0.5 + Math.sin(elapsed * 0.55) * 0.38;
    }
    uniforms.uProbeY.value = probeY;

    if (elapsed - lastStep >= STEP_INTERVAL_SEC * (30 / ANIMATION_SPEED)) {
      lastStep = elapsed;
      measureProbeDensityAndStep();
    }

    curN += (modeN - curN) * Math.min(1, dt * 3.5);
    curM += (modeM - curM) * Math.min(1, dt * 3.5);
    uniforms.uMode.value.set(curN, curM);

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

    const INFO_TITLE = "6-18. Chladni Eigenmode Feedback Loop";
    const INFO_PROMPT = "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Chladni plate whose nodal density rewrites its own (n, m) indices.";
    const INFO_DESC = "A square plate fills with crisp wavy patterns and dotted lines in flat ink colors. A drifting guide line checks how crowded those lines are and shifts the pattern into a brand-new geometric shape in an endless loop. Move your pointer across the canvas to steer the guide line.";
    const INFO_LEWITT = "Sol LeWitt’s written rules stayed fixed from start to finish. Here, the vibrating pattern checks its own lines and rewrites its own instructions mid-drawing to shift into new shapes.";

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
