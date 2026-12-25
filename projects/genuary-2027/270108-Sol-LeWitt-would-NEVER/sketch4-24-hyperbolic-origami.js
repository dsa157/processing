/**
 * 4-24: Hyperbolic Origami Folding Grid (Destructive / Entropic)
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js folding hyperbolic crease-pattern grid.
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 27010824; // default: 27010824
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0
  const SHOW_GRID = true; // default: true

  const RING_COUNT = 10; // default: 10
  const SPOKE_COUNT = 16; // default: 16
  const FOLD_AMP = 0.42; // default: 0.42
  const CYCLE_SPEED = 0.45; // default: 0.45

  // === PRNG (Mulberry32) ===
  function createPRNG(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = createPRNG(SEED);
  const seedAngle = rand() * Math.PI * 2.0;

  // === PALETTES ===
  const PALETTES = [
    // 0: Washi Paper Origami (Kuler)
    ["#e6e1d6", "#faf7f0", "#1e2229", "#c84b31", "#3a6ea5"],
    // 1: Blueprint Crease (Kuler)
    ["#0e1a2b", "#f0f4f8", "#1b2a41", "#e63946", "#4ea8de"],
    // 2: Terracotta Fold (Kuler)
    ["#ece4db", "#fffcf7", "#2b2118", "#bc4749", "#588b8b"],
    // 3: Architectural Matte (Kuler)
    ["#d8dde2", "#ffffff", "#14181f", "#e07a5f", "#3d405b"],
    // 4: Kyoto Ink (Kuler)
    ["#1a1c20", "#f2efe9", "#0f1115", "#d94e3b", "#8d99ae"],
    // 5: Grayscale
    ["#dcdcdc", "#f7f7f7", "#181818", "#555555", "#888888"],
    // 6: Pure B&W
    ["#ffffff", "#ffffff", "#000000", "#000000", "#000000"],
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: new THREE.Color(INVERT_BG ? pal[2] : pal[0]),
      paper: new THREE.Color(INVERT_BG ? pal[0] : pal[1]),
      ink: new THREE.Color(INVERT_BG ? pal[1] : pal[2]),
      mountain: new THREE.Color(pal[3]),
      valley: new THREE.Color(pal[4]),
    };
  }

  // === SIZING ===
  function isMobileView() {
    return (
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true"
    );
  }

  function getDimensions() {
    if (isMobileView()) {
      return { width: 480, height: 800 };
    }
    const maxW = Math.min(MAX_WIDTH, window.innerWidth || MAX_WIDTH);
    const maxH = Math.min(MAX_HEIGHT, window.innerHeight || MAX_HEIGHT);
    const size = Math.max(240, Math.min(maxW, maxH));
    return { width: size, height: size };
  }

  // === RENDERER & MOUNT ===
  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    const existing = container.querySelectorAll("canvas");
    for (let i = 0; i < existing.length; i++) {
      existing[i].remove();
    }
  }

  const dims = getDimensions();
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(dims.width, dims.height);
  container.appendChild(renderer.domElement);

  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const colors = getActiveColors();
  scene.background = colors.bg;

  const camera = new THREE.PerspectiveCamera(40, dims.width / dims.height, 0.1, 50);
  camera.position.set(0, 2.5, 2.5);
  camera.lookAt(0, 0, 0);

  // High-resolution polar paper mesh for crisp mountain/valley hyperbolic saddle creases
  const paperGeo = new THREE.PlaneGeometry(2.3, 2.3, 140, 140);
  paperGeo.rotateX(-Math.PI / 2);

  const uniforms = {
    u_time: { value: 0.0 },
    u_foldIntensity: { value: 0.5 },
    u_foldAmp: { value: FOLD_AMP },
    u_rings: { value: RING_COUNT },
    u_spokes: { value: SPOKE_COUNT },
    u_showGrid: { value: SHOW_GRID ? 1.0 : 0.0 },
    u_paper: { value: colors.paper },
    u_ink: { value: colors.ink },
    u_mountain: { value: colors.mountain },
    u_valley: { value: colors.valley },
  };

  const paperMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    extensions: { derivatives: true },
    vertexShader: `
      uniform float u_foldIntensity;
      uniform float u_foldAmp;
      uniform float u_rings;
      uniform float u_spokes;

      varying vec3 vWorldPos;
      varying vec2 vPolar;
      varying float vCreaseVal;

      float evalHeight(vec2 xz) {
        float r = length(xz);
        float theta = atan(xz.y, xz.x);
        // Alternating mountain/valley concentric hyperbolic rings + hyperbolic saddle buckling
        float ringWave = abs(fract(r * u_rings * 0.45) - 0.5) * 2.0 - 0.5;
        float saddle = cos(theta * 3.0) * r * r * 0.42;
        float spokePleat = (abs(fract((theta / 6.2831853 + 0.5) * u_spokes) - 0.5) * 2.0 - 0.5) * r * 0.25;
        float mask = smoothstep(1.22, 0.95, r);
        return (ringWave * 0.35 + saddle + spokePleat) * u_foldAmp * u_foldIntensity * mask;
      }

      void main() {
        vec3 pos = position;
        float h = evalHeight(pos.xz);
        pos.y += h;

        vPolar = vec2(length(position.xz), atan(position.z, position.x));
        vCreaseVal = h;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float u_rings;
      uniform float u_spokes;
      uniform float u_showGrid;
      uniform vec3 u_paper;
      uniform vec3 u_ink;
      uniform vec3 u_mountain;
      uniform vec3 u_valley;

      varying vec3 vWorldPos;
      varying vec2 vPolar;
      varying float vCreaseVal;

      void main() {
        float r = vPolar.x;
        if (r > 1.12) discard;

        // Sharp architectural faceted lighting using screen-space derivatives of world position
        vec3 dx = dFdx(vWorldPos);
        vec3 dy = dFdy(vWorldPos);
        vec3 n = normalize(cross(dx, dy));
        if (!gl_FrontFacing) n = -n;

        vec3 lightDir = normalize(vec3(0.55, 0.85, 0.45));
        float diff = max(dot(n, lightDir), 0.0);
        float shade = 0.42 + 0.58 * diff;

        vec3 col = u_paper * shade;

        // Crisp concentric hyperbolic ring creases & radial spoke creases
        float ringCoord = r * u_rings * 0.45;
        float dRing = abs(fract(ringCoord) - 0.5);
        float fwR = max(fwidth(ringCoord), 0.002);
        float mountainLine = 1.0 - smoothstep(0.0, fwR * 1.4, dRing);
        float valleyLine = 1.0 - smoothstep(0.0, fwR * 1.4, abs(fract(ringCoord + 0.5) - 0.5));

        float spokeCoord = (vPolar.y / 6.2831853 + 0.5) * u_spokes;
        float dSpoke = abs(fract(spokeCoord) - 0.5);
        float fwS = max(fwidth(spokeCoord), 0.002);
        float spokeLine = 1.0 - smoothstep(0.0, fwS * 1.3, dSpoke);

        if (u_showGrid > 0.5) {
          col = mix(col, u_mountain, mountainLine * 0.85);
          col = mix(col, u_valley, valleyLine * 0.7);
          col = mix(col, u_ink, spokeLine * 0.55);
        }

        // Crisp paper rim
        float rim = 1.0 - smoothstep(0.0, 0.014, abs(r - 1.11));
        col = mix(col, u_ink, rim * 0.8);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const paperMesh = new THREE.Mesh(paperGeo, paperMat);
  scene.add(paperMesh);

  function updatePalette() {
    const c = getActiveColors();
    scene.background = c.bg;
    uniforms.u_paper.value.copy(c.paper);
    uniforms.u_ink.value.copy(c.ink);
    uniforms.u_mountain.value.copy(c.mountain);
    uniforms.u_valley.value.copy(c.valley);
  }

  // === INTERACTION ===
  let pointerScrub = null;

  renderer.domElement.addEventListener("pointermove", (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const px = (event.clientX - rect.left) / Math.max(rect.width, 1);
    pointerScrub = Math.max(0.0, Math.min(1.0, px));
  });

  renderer.domElement.addEventListener("pointerleave", () => {
    pointerScrub = null;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    updatePalette();
  });

  function handleResize() {
    const d = getDimensions();
    renderer.setSize(d.width, d.height);
    camera.aspect = d.width / d.height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let elapsed = 0;
  let lastTime = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    elapsed += dt * (ANIMATION_SPEED / 30.0);
    uniforms.u_time.value = elapsed;

    const targetFold =
      pointerScrub !== null
        ? pointerScrub
        : 0.5 + 0.5 * Math.sin(elapsed * CYCLE_SPEED - Math.PI * 0.5);
    uniforms.u_foldIntensity.value += (targetFold - uniforms.u_foldIntensity.value) * 0.12;

    const orbit = seedAngle + elapsed * 0.16;
    camera.position.x = Math.sin(orbit) * 2.55;
    camera.position.z = Math.cos(orbit) * 2.55;
    camera.position.y = 2.1 + 0.35 * (1.0 - uniforms.u_foldIntensity.value);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    frameCount++;
  }
  requestAnimationFrame(animate);

  // === INFO OVERLAY (toggled with I) ===
  (() => {
    const host = (typeof container !== "undefined" && container) || document.getElementById("canvas-container") || document.body;
    if (!host) return;
    if (!host.style.position || host.style.position === "static") {
      host.style.position = "relative";
    }
    const oldBtn = document.getElementById("cc-info-btn");
    if (oldBtn) oldBtn.remove();
    const oldOverlay = document.getElementById("cc-info-overlay");
    if (oldOverlay) oldOverlay.remove();

    const btn = document.createElement("button");
    btn.id = "cc-info-btn";
    btn.type = "button";
    btn.textContent = "I \u00b7 Info";
    Object.assign(btn.style, {
      position: "absolute",
      top: "12px",
      left: "12px",
      zIndex: "20",
      padding: "5px 10px",
      font: "500 11px/1.2 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      letterSpacing: "0.04em",
      color: "rgba(255,255,255,0.88)",
      background: "rgba(18,18,22,0.58)",
      border: "1px solid rgba(255,255,255,0.18)",
      borderRadius: "6px",
      backdropFilter: "blur(6px)",
      WebkitBackdropFilter: "blur(6px)",
      cursor: "pointer",
      userSelect: "none",
      transition: "background 150ms ease, opacity 150ms ease"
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
      color: "rgba(248,248,250,0.94)",
      background: "rgba(16,16,20,0.82)",
      border: "1px solid rgba(255,255,255,0.16)",
      borderRadius: "10px",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
      font: "400 12px/1.5 -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif",
      display: "none",
      textAlign: "left"
    });

    const titleEl = document.createElement("div");
    titleEl.textContent = "4-24. Hyperbolic Origami Folding Grid (Destructive / Entropic)";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js folding hyperbolic crease-pattern grid.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A flat paper sheet printed with rings and spokes slowly folds itself into crisp mountain-and-valley creases, casting sharp shadows before relaxing flat again. Move your pointer left or right to control how deeply the sheet folds.";
    Object.assign(descEl.style, {
      fontSize: "11.5px",
      lineHeight: "1.48",
      color: "rgba(240,240,245,0.88)",
      marginBottom: "10px"
    });

    const lewittEl = document.createElement("div");
    const lewittLabel = document.createElement("span");
    lewittLabel.textContent = "Why Sol LeWitt couldn't yet: ";
    Object.assign(lewittLabel.style, {
      fontWeight: "600",
      color: "#f5c77e"
    });
    lewittEl.appendChild(lewittLabel);
    lewittEl.appendChild(document.createTextNode("A flat wall or rigid sculpture can't keep folding and buckling a grid along curved creases in midair. Only a live screen can bend and refold the whole surface continuously."));
    Object.assign(lewittEl.style, {
      fontSize: "11px",
      lineHeight: "1.45",
      color: "rgba(245,232,210,0.9)",
      marginBottom: "10px",
      paddingLeft: "8px",
      borderLeft: "2px solid rgba(245,199,126,0.55)"
    });

    const footerEl = document.createElement("div");
    footerEl.textContent = "Press I to close \u00b7 Click canvas to cycle palette";
    Object.assign(footerEl.style, {
      fontSize: "10.5px",
      lineHeight: "1.3",
      color: "rgba(200,205,218,0.7)",
      borderTop: "1px solid rgba(255,255,255,0.12)",
      paddingTop: "8px",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    });

    overlay.appendChild(titleEl);
    overlay.appendChild(promptEl);
    overlay.appendChild(descEl);
    overlay.appendChild(lewittEl);
    overlay.appendChild(footerEl);

    let visible = false;
    function toggleInfo() {
      visible = !visible;
      overlay.style.display = visible ? "block" : "none";
      btn.style.background = visible ? "rgba(38,38,48,0.88)" : "rgba(18,18,22,0.58)";
    }

    btn.addEventListener("pointerdown", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleInfo();
    });
    overlay.addEventListener("pointerdown", (e) => e.stopPropagation());
    overlay.addEventListener("click", (e) => e.stopPropagation());

    if (window.__ccInfoKeyHandler) {
      window.removeEventListener("keydown", window.__ccInfoKeyHandler);
    }
    window.__ccInfoKeyHandler = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "i" || e.key === "I") {
        toggleInfo();
      }
    };
    window.addEventListener("keydown", window.__ccInfoKeyHandler);

    host.appendChild(btn);
    host.appendChild(overlay);
  })();
})();
