/**
 * 4-9. Horocycle Concentric Drift
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js hyperbolic horocycle and geodesic grid."
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // --- Parameters ---
  const SEED = 40908; // default: 40908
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
  const HORO_FREQ = 2.6; // default: 2.6
  const GEO_FREQ = 2.2; // default: 2.2
  const FLOW_SPEED = 0.35; // default: 0.35

  // --- Seeded Mulberry32 PRNG ---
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
  const rng = createPRNG(SEED);
  const INIT_IDEAL_ANGLE = rng() * Math.PI * 2;

  // --- 7 Color Palettes ---
  const PALETTES = [
    // 0: Brutalist Diagram (Gallery Chalk, Obsidian, Signal Red, Steel Blue, Amber)
    ["#F5F3EE", "#141416", "#D93829", "#1E56A0", "#D99B26"],
    // 1: Concrete Negative Space (Warm Concrete, Carbon, Vermilion, Slate, Ochre)
    ["#E6E3DC", "#191B1F", "#C83E37", "#335C67", "#E09F3E"],
    // 2: Nocturnal Blueprint (Deep Navy, Chalk, Cyan, Coral, Gold)
    ["#0F172A", "#F8FAFC", "#38BDF8", "#F97316", "#FACC15"],
    // 3: Architectural Ink (Limestone, Espresso, Terracotta, Sage, Clay)
    ["#F4EFE6", "#1F1D1A", "#B84A39", "#3B6978", "#D4A373"],
    // 4: Swiss Technical (Ivory, Black, Crimson, Cobalt, Mustard)
    ["#F7F6F2", "#111111", "#E11D48", "#2563EB", "#EAB308"],
    // 5: Grayscale
    ["#F2F2F2", "#1A1A1A", "#525252", "#888888", "#BFBFBF"],
    // 6: Pure B&W
    ["#FFFFFF", "#000000", "#000000", "#FFFFFF", "#000000"],
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: new THREE.Color(INVERT_BG ? pal[1] : pal[0]),
      ink: new THREE.Color(INVERT_BG ? pal[0] : pal[1]),
      c1: new THREE.Color(pal[2]),
      c2: new THREE.Color(pal[3]),
    };
  }

  // --- Container & Sizing ---
  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    container.querySelectorAll("canvas").forEach((c) => c.remove());
  }

  function isMobileView() {
    return (
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true"
    );
  }

  function getTargetSize() {
    if (isMobileView()) return { w: 480, h: 800 };
    const w = Math.min(MAX_WIDTH, window.innerWidth || MAX_WIDTH);
    const h = Math.min(MAX_HEIGHT, window.innerHeight || MAX_HEIGHT);
    return { w: Math.max(200, w), h: Math.max(200, h) };
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const initSize = getTargetSize();
  renderer.setSize(initSize.w, initSize.h);
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const colors = getActiveColors();
  const uniforms = {
    uResolution: { value: new THREE.Vector2(initSize.w, initSize.h) },
    uTime: { value: 0 },
    uIdealAngle: { value: INIT_IDEAL_ANGLE },
    uBg: { value: colors.bg.clone() },
    uInk: { value: colors.ink.clone() },
    uC1: { value: colors.c1.clone() },
    uC2: { value: colors.c2.clone() },
    uPadding: { value: PADDING },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    extensions: { derivatives: true },
    vertexShader: `
      void main() {
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform vec2 uResolution;
      uniform float uTime;
      uniform float uIdealAngle;
      uniform vec3 uBg;
      uniform vec3 uInk;
      uniform vec3 uC1;
      uniform vec3 uC2;
      uniform float uPadding;

      // Cayley transform: maps Poincaré disk to Upper Half-Plane with ideal point at (0, 1) -> infinity
      vec2 diskToUHP(vec2 z) {
        // w = i * (1 + z) / (1 - z)
        vec2 oneMinusZ = vec2(1.0 - z.x, -z.y);
        vec2 onePlusZ = vec2(1.0 + z.x, z.y);
        float den = max(dot(oneMinusZ, oneMinusZ), 1e-5);
        vec2 q = vec2(
          onePlusZ.x * oneMinusZ.x + onePlusZ.y * oneMinusZ.y,
          onePlusZ.y * oneMinusZ.x - onePlusZ.x * oneMinusZ.y
        ) / den;
        // Multiply by i -> (-q.y, q.x)
        return vec2(-q.y, q.x);
      }

      void main() {
        float minDim = min(uResolution.x, uResolution.y);
        float padFrac = clamp(uPadding / max(minDim, 1.0), 0.02, 0.25);
        float radius = 0.5 - padFrac;
        vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / (minDim * radius * 2.0);
        float r = length(p);
        float aa = max(fwidth(r), 1e-4) * 1.4;

        if (r > 1.0 + aa) {
          gl_FragColor = vec4(uBg, 1.0);
          return;
        }

        // Rotate disk so ideal point sits at uIdealAngle on the boundary rim
        float ca = cos(-uIdealAngle);
        float sa = sin(-uIdealAngle);
        vec2 z = mat2(ca, -sa, sa, ca) * p;

        // In UHP, horocycles tangent to infinity are horizontal lines y = const,
        // and orthogonal geodesics meeting at infinity are vertical lines x = const!
        vec2 w = diskToUHP(z);
        float logY = log(max(w.y, 1e-4));

        // Continuous parabolic conveyor flow along horocycles: x -> x + t
        float uCoord = w.x * ${GEO_FREQ.toFixed(2)} + uTime * ${FLOW_SPEED.toFixed(3)};
        float vCoord = logY * ${HORO_FREQ.toFixed(2)};

        float dGeo = abs(fract(uCoord + 0.5) - 0.5);
        float dHoro = abs(fract(vCoord + 0.5) - 0.5);

        float wGeo = max(fwidth(uCoord), 1e-4);
        float wHoro = max(fwidth(vCoord), 1e-4);

        // Razor-sharp line weight modulation
        float geoLine = 1.0 - smoothstep(0.0, wGeo * 1.35, dGeo);
        float horoLine = 1.0 - smoothstep(0.0, wHoro * 1.65, dHoro);

        // Sparse brutalist filled cells along selected horocycle bands
        float cellX = floor(uCoord + 0.5);
        float cellY = floor(vCoord + 0.5);
        float cellHash = fract(sin(cellX * 19.19 + cellY * 47.73) * 43758.5453);

        vec3 col = uBg;
        if (cellHash > 0.86) {
          col = mix(col, uC1, 0.82);
        } else if (cellHash < 0.09) {
          col = mix(col, uC2, 0.28);
        }

        col = mix(col, uInk, geoLine * 0.72);
        col = mix(col, uInk, horoLine * 0.94);

        // Ideal point accent dot on rim
        vec2 idealPt = vec2(cos(uIdealAngle), sin(uIdealAngle));
        float dIdeal = length(p - idealPt);
        col = mix(col, uC1, 1.0 - smoothstep(0.02, 0.032, dIdeal));

        // Crisp disk rim
        float rimLine = 1.0 - smoothstep(0.0, aa * 1.5, abs(r - 1.0));
        col = mix(col, uBg, smoothstep(1.0 - aa * 0.5, 1.0 + aa * 0.5, r));
        col = mix(col, uInk, rimLine);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  function updatePalette() {
    const c = getActiveColors();
    uniforms.uBg.value.copy(c.bg);
    uniforms.uInk.value.copy(c.ink);
    uniforms.uC1.value.copy(c.c1);
    uniforms.uC2.value.copy(c.c2);
  }

  // --- Interaction: Moving pointer rotates ideal point around disk rim; click cycles palette ---
  let targetAngle = INIT_IDEAL_ANGLE;
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    targetAngle = Math.atan2(-(e.clientY - cy), e.clientX - cx);
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    updatePalette();
  });

  // --- Resize & Mobile View ---
  function handleResize() {
    const s = getTargetSize();
    renderer.setSize(s.w, s.h);
    uniforms.uResolution.value.set(s.w * renderer.getPixelRatio(), s.h * renderer.getPixelRatio());
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);
  handleResize();

  // --- Animation Loop ---
  let frameCount = 0;
  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    frameCount++;
    const t = frameCount / ANIMATION_SPEED;
    uniforms.uTime.value = t;
    // Shortest-angle smooth interpolation
    let diff = targetAngle - uniforms.uIdealAngle.value;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    uniforms.uIdealAngle.value += diff * 0.08;
    renderer.render(scene, camera);
  }
  animate();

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
    titleEl.textContent = "4-9. Horocycle Concentric Drift";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js hyperbolic horocycle and geodesic grid.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A bold black-and-white web of nested rings and fanning curves all pinch together at a single point on the outer rim. The cells glide continuously along the rings like a curved conveyor belt. Move your pointer to swing the focal point around the edge.";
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
    lewittEl.appendChild(document.createTextNode("These nested rings drift endlessly toward the outer edge without ever stopping or running out of room. A still drawing on a flat wall could never keep this curved motion flowing live."));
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
