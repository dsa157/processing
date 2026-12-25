/**
 * 4-23: Palimpsest of Shrinking Geodesics
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js FBO accumulation palimpsest of hyperbolic grid trails.
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 27010823; // default: 27010823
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

  const FADE_RATE = 0.008; // default: 0.008
  const SHIFT_INTERVAL = 4.2; // default: 4.2
  const BILLIARD_SPEED = 0.55; // default: 0.55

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

  // === PALETTES ===
  const PALETTES = [
    // 0: Archival Cartographic Atlas (Kuler)
    ["#f4efe6", "#1d242b", "#c84b31", "#2b6e8e", "#d49a3a"],
    // 1: Watercolor Palimpsest (Kuler)
    ["#f7f4ee", "#1a1a1d", "#e05a47", "#3a6ea5", "#5a8f7b"],
    // 2: Nocturne Ink Wash (Kuler)
    ["#111722", "#e8edf2", "#ff6b6b", "#4ecdc4", "#ffd166"],
    // 3: Sepia Blueprint (Kuler)
    ["#efe8dc", "#2b2118", "#9e2a2b", "#335c67", "#e09f3e"],
    // 4: Swiss Studio (Kuler)
    ["#f8f8f6", "#141414", "#e63946", "#1d3557", "#457b9d"],
    // 5: Grayscale
    ["#f2f2f2", "#141414", "#555555", "#888888", "#333333"],
    // 6: Pure B&W
    ["#ffffff", "#000000", "#000000", "#000000", "#000000"],
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: new THREE.Color(INVERT_BG ? pal[1] : pal[0]),
      ink: new THREE.Color(INVERT_BG ? pal[0] : pal[1]),
      strokeA: new THREE.Color(pal[2]),
      strokeB: new THREE.Color(pal[3]),
      strokeC: new THREE.Color(pal[4]),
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

  // Ping-pong FBO targets for archival palimpsest accumulation
  const rtOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
  };
  let fboA = new THREE.WebGLRenderTarget(dims.width, dims.height, rtOpts);
  let fboB = new THREE.WebGLRenderTarget(dims.width, dims.height, rtOpts);

  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const colors = getActiveColors();
  const vertShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  // Accumulation shader: reads previous FBO (optionally warped by periodic Möbius shift),
  // applies slow archival fade, and stamps fresh orthogonal geodesic arcs
  const accumUniforms = {
    u_prev: { value: fboA.texture },
    u_resolution: { value: new THREE.Vector2(dims.width, dims.height) },
    u_padding: { value: PADDING },
    u_fade: { value: FADE_RATE },
    u_warpShift: { value: new THREE.Vector2(0.0, 0.0) },
    u_geodesicCenter: { value: new THREE.Vector2(1.4, 0.0) },
    u_geodesicRadius: { value: 0.98 },
    u_orthoCenter: { value: new THREE.Vector2(0.0, 1.4) },
    u_orthoRadius: { value: 0.98 },
    u_strokeAlpha: { value: 0.22 },
    u_bg: { value: colors.bg },
    u_strokeCol: { value: colors.strokeA.clone() },
    u_orthoCol: { value: colors.strokeB.clone() },
    u_clear: { value: 1.0 },
  };

  const accumScene = new THREE.Scene();
  const accumMat = new THREE.ShaderMaterial({
    uniforms: accumUniforms,
    vertexShader: vertShader,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;

      uniform sampler2D u_prev;
      uniform vec2 u_resolution;
      uniform float u_padding;
      uniform float u_fade;
      uniform vec2 u_warpShift;
      uniform vec2 u_geodesicCenter;
      uniform float u_geodesicRadius;
      uniform vec2 u_orthoCenter;
      uniform float u_orthoRadius;
      uniform float u_strokeAlpha;
      uniform vec3 u_bg;
      uniform vec3 u_strokeCol;
      uniform vec3 u_orthoCol;
      uniform float u_clear;

      vec2 cMul(vec2 a, vec2 b) { return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x); }
      vec2 cDiv(vec2 a, vec2 b) { return vec2(a.x*b.x + a.y*b.y, a.y*b.x - a.x*b.y) / max(dot(b,b), 1e-6); }
      vec2 mobius(vec2 z, vec2 a) { return cDiv(z - a, vec2(1.0, 0.0) - cMul(vec2(a.x, -a.y), z)); }

      void main() {
        if (u_clear > 0.5) {
          gl_FragColor = vec4(u_bg, 1.0);
          return;
        }

        float minDim = min(u_resolution.x, u_resolution.y);
        float scale = 1.0 - min((u_padding * 2.0) / max(minDim, 1.0), 0.3);
        vec2 z = (gl_FragCoord.xy - 0.5 * u_resolution) / (0.5 * minDim * scale);

        // Sample previous frame (with optional Möbius warp inside Poincaré disk)
        vec2 sampleUv = vUv;
        if (dot(z, z) < 0.995 && length(u_warpShift) > 1e-5) {
          vec2 zPrev = mobius(z, u_warpShift);
          vec2 fragPrev = zPrev * (0.5 * minDim * scale) + 0.5 * u_resolution;
          sampleUv = fragPrev / u_resolution;
        }

        vec3 prevCol = texture2D(u_prev, clamp(sampleUv, 0.0, 1.0)).rgb;
        vec3 col = mix(prevCol, u_bg, u_fade);

        if (dot(z, z) < 0.992) {
          float conf = max(1.0 - dot(z, z), 0.06);
          float w = 0.0055 * (0.4 + 0.6 * conf);

          float d1 = abs(length(z - u_geodesicCenter) - u_geodesicRadius);
          float s1 = 1.0 - smoothstep(0.0, w, d1);

          float d2 = abs(length(z - u_orthoCenter) - u_orthoRadius);
          float s2 = 1.0 - smoothstep(0.0, w, d2);

          col = mix(col, u_strokeCol, s1 * u_strokeAlpha);
          col = mix(col, u_orthoCol, s2 * u_strokeAlpha * 0.85);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  accumScene.add(new THREE.Mesh(quadGeo, accumMat));

  // Display pass: renders accumulated palimpsest + crisp disk rim
  const displayUniforms = {
    u_tex: { value: fboB.texture },
    u_resolution: { value: new THREE.Vector2(dims.width, dims.height) },
    u_padding: { value: PADDING },
    u_ink: { value: colors.ink },
    u_showGrid: { value: SHOW_GRID ? 1.0 : 0.0 },
  };
  const displayScene = new THREE.Scene();
  const displayMat = new THREE.ShaderMaterial({
    uniforms: displayUniforms,
    vertexShader: vertShader,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D u_tex;
      uniform vec2 u_resolution;
      uniform float u_padding;
      uniform vec3 u_ink;
      uniform float u_showGrid;

      void main() {
        vec3 col = texture2D(u_tex, vUv).rgb;
        float minDim = min(u_resolution.x, u_resolution.y);
        float scale = 1.0 - min((u_padding * 2.0) / max(minDim, 1.0), 0.3);
        vec2 z = (gl_FragCoord.xy - 0.5 * u_resolution) / (0.5 * minDim * scale);
        float rim = 1.0 - smoothstep(0.0, 0.01, abs(length(z) - 0.994));
        col = mix(col, u_ink, rim * 0.65);

        if (u_showGrid > 0.5 && dot(z, z) < 0.994) {
          float g = min(abs(z.x), abs(z.y));
          col = mix(col, u_ink, (1.0 - smoothstep(0.0, 0.005, g)) * 0.2);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  displayScene.add(new THREE.Mesh(quadGeo, displayMat));

  // Deterministic hyperbolic billiard state
  let billiardAngle = rand() * Math.PI * 2.0;
  let billiardDist = 1.15 + rand() * 0.9;
  let shiftTimer = 0.0;
  let burstCounter = 0;

  function stepGeodesicPair(dt) {
    billiardAngle += BILLIARD_SPEED * dt * (1.0 + 0.35 * Math.sin(billiardDist * 2.0));
    billiardDist = 1.08 + 0.85 * Math.pow(0.5 + 0.5 * Math.sin(billiardAngle * 0.73), 1.4);

    // Circle orthogonal to unit disk: |c|^2 - r^2 = 1 => r = sqrt(|c|^2 - 1)
    const r1 = Math.sqrt(Math.max(billiardDist * billiardDist - 1.0, 0.02));
    accumUniforms.u_geodesicCenter.value.set(
      Math.cos(billiardAngle) * billiardDist,
      Math.sin(billiardAngle) * billiardDist
    );
    accumUniforms.u_geodesicRadius.value = r1;

    const orthoAngle = billiardAngle + Math.PI * 0.5;
    const orthoDist = 1.12 + 0.75 * Math.pow(0.5 + 0.5 * Math.cos(billiardAngle * 0.57), 1.3);
    const r2 = Math.sqrt(Math.max(orthoDist * orthoDist - 1.0, 0.02));
    accumUniforms.u_orthoCenter.value.set(
      Math.cos(orthoAngle) * orthoDist,
      Math.sin(orthoAngle) * orthoDist
    );
    accumUniforms.u_orthoRadius.value = r2;
  }

  function updatePalette() {
    const c = getActiveColors();
    accumUniforms.u_bg.value.copy(c.bg);
    accumUniforms.u_strokeCol.value.copy(c.strokeA);
    accumUniforms.u_orthoCol.value.copy(c.strokeB);
    displayUniforms.u_ink.value.copy(c.ink);
  }

  // === INTERACTION ===
  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    // Inject a fresh burst of orthogonal geodesics
    burstCounter = 12;
    billiardAngle = rand() * Math.PI * 2.0;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    updatePalette();
  });

  function handleResize() {
    const d = getDimensions();
    renderer.setSize(d.width, d.height);
    fboA.setSize(d.width, d.height);
    fboB.setSize(d.width, d.height);
    accumUniforms.u_resolution.value.set(d.width, d.height);
    displayUniforms.u_resolution.value.set(d.width, d.height);
    accumUniforms.u_clear.value = 1.0;
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let lastTime = performance.now();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    const scaledDt = dt * (ANIMATION_SPEED / 30.0);

    stepGeodesicPair(scaledDt);

    // Periodic clean Möbius shift gently warping accumulated canvas toward one edge
    shiftTimer += scaledDt;
    if (shiftTimer >= SHIFT_INTERVAL) {
      shiftTimer = 0.0;
      const shiftAng = rand() * Math.PI * 2.0;
      accumUniforms.u_warpShift.value.set(Math.cos(shiftAng) * 0.14, Math.sin(shiftAng) * 0.14);
    } else {
      accumUniforms.u_warpShift.value.set(0.0, 0.0);
    }

    if (burstCounter > 0) {
      burstCounter--;
      accumUniforms.u_strokeAlpha.value = 0.42;
    } else {
      accumUniforms.u_strokeAlpha.value = 0.18;
    }

    // Ping-pong pass
    accumUniforms.u_prev.value = fboA.texture;
    renderer.setRenderTarget(fboB);
    renderer.render(accumScene, orthoCam);
    accumUniforms.u_clear.value = 0.0;

    // Display pass
    displayUniforms.u_tex.value = fboB.texture;
    renderer.setRenderTarget(null);
    renderer.render(displayScene, orthoCam);

    const tmp = fboA;
    fboA = fboB;
    fboB = tmp;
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
    titleEl.textContent = "4-23. Palimpsest of Shrinking Geodesics";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js FBO accumulation palimpsest of hyperbolic grid trails.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Colored curved lines bounce endlessly inside a circle, leaving faint ink-like trails that slowly fade as new ones layer on top. Every few seconds the whole map softly shifts sideways toward one edge. Click anywhere to launch a fresh burst of lines.";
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
    lewittEl.appendChild(document.createTextNode("Pencil lines on a wall stay put once they're drawn. Here, curved arcs keep launching, shrinking, and fading away on their own in a live, endless loop."));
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
