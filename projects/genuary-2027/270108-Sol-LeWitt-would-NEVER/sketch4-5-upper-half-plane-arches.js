/**
 * 4-5. Upper Half-Plane Stratigraphic Arches
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js hyperbolic upper half-plane modular arch grid."
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // --- Parameters ---
  const SEED = 40508; // default: 40508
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
  const SHIFT_SPEED = 0.18; // default: 0.18
  const BASE_ZOOM = 1.65; // default: 1.65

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
  const SEED_SHIFT = rng() * 10.0;

  // --- 7 Color Palettes ---
  const PALETTES = [
    // 0: Muqarnas Limestone (Limestone, Ink, Terracotta, Cobalt, Ochre)
    ["#F2ECE1", "#1B1A18", "#C15B3E", "#284B7A", "#D29F4C"],
    // 1: Alhambra Wash (Warm Sand, Espresso, Rust, Teal, Gold)
    ["#EFE7DA", "#231F1B", "#B24C34", "#2B6A6C", "#C99A49"],
    // 2: Nocturne Horizon (Deep Indigo, Chalk, Copper, Sky, Sand)
    ["#121A2B", "#F2F0EB", "#D97742", "#4E89AE", "#E6C79C"],
    // 3: Architectural Plaster (Gallery White, Graphite, Vermilion, Slate Blue, Clay)
    ["#F6F4EF", "#18181B", "#D1493B", "#3B5998", "#C8A97E"],
    // 4: Desert Stratigraphy (Ivory, Obsidian, Sienna, Ultramarine, Mustard)
    ["#F4EFE6", "#1C1917", "#A44A3F", "#1E3A8A", "#CA8A04"],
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
      c3: new THREE.Color(pal[4]),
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
    uZoom: { value: BASE_ZOOM },
    uBg: { value: colors.bg.clone() },
    uInk: { value: colors.ink.clone() },
    uC1: { value: colors.c1.clone() },
    uC2: { value: colors.c2.clone() },
    uC3: { value: colors.c3.clone() },
    uPadding: { value: PADDING },
    uSeedShift: { value: SEED_SHIFT },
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
      uniform float uZoom;
      uniform vec3 uBg;
      uniform vec3 uInk;
      uniform vec3 uC1;
      uniform vec3 uC2;
      uniform vec3 uC3;
      uniform float uPadding;
      uniform float uSeedShift;

      void main() {
        vec2 uv = gl_FragCoord.xy / uResolution;
        float padX = uPadding / max(uResolution.x, 1.0);
        float padY = uPadding / max(uResolution.y, 1.0);

        // Clean architectural frame border
        if (uv.x < padX || uv.x > 1.0 - padX || uv.y < padY || uv.y > 1.0 - padY) {
          gl_FragColor = vec4(uBg, 1.0);
          return;
        }

        // Map interior frame to Poincaré Upper Half-Plane H = { (x, y) : y > 0 }
        vec2 inner = vec2(
          (uv.x - padX) / max(1.0 - 2.0 * padX, 0.01),
          (uv.y - padY) / max(1.0 - 2.0 * padY, 0.01)
        );
        float aspect = (uResolution.x * (1.0 - 2.0 * padX)) / max(uResolution.y * (1.0 - 2.0 * padY), 1.0);

        // Exponential vertical zoom toward real-axis horizon (y -> 0) + parabolic horizontal drift (z -> z + t)
        vec2 z = vec2((inner.x - 0.5) * aspect * uZoom + uSeedShift + uTime * ${SHIFT_SPEED.toFixed(3)}, max(inner.y * uZoom, 0.002));

        // Modular group PSL(2, Z) fundamental domain folding:
        // Generators: T(z) = z + 1 (wrap x to [-0.5, 0.5]) and S(z) = -1/z (invert across unit circle |z| = 1)
        float invCount = 0.0;
        float parity = 0.0;
        for (int i = 0; i < 42; i++) {
          float shift = floor(z.x + 0.5);
          z.x -= shift;
          parity = mod(parity + abs(shift), 2.0);

          float r2 = dot(z, z);
          if (r2 < 1.0) {
            z = vec2(-z.x, z.y) / max(r2, 1e-6);
            invCount += 1.0;
            parity = 1.0 - parity;
          } else {
            break;
          }
        }

        // Distances to fundamental domain boundaries: |z| = 1 (arch), x = +/-0.5 (verticals), x = 0 (midline)
        float dArch = abs(length(z) - 1.0);
        float dVert = abs(abs(z.x) - 0.5);
        float dMid = abs(z.x);
        float dHoriz = abs(fract(z.y * 1.5) - 0.5) / 1.5;

        float wArch = max(fwidth(dArch), 1e-4);
        float wVert = max(fwidth(dVert), 1e-4);
        float wMid = max(fwidth(dMid), 1e-4);
        float wHoriz = max(fwidth(dHoriz), 1e-4);

        float archLine = 1.0 - smoothstep(0.0, wArch * 1.5, dArch);
        float vertLine = 1.0 - smoothstep(0.0, wVert * 1.25, dVert);
        float midLine = 1.0 - smoothstep(0.0, wMid * 0.9, dMid);
        float stratLine = 1.0 - smoothstep(0.0, wHoriz * 0.75, dHoriz);

        // Flat muted washes based on modular depth & parity
        float band = mod(invCount, 3.0);
        vec3 wash = uC1;
        if (band > 0.5 && band < 1.5) wash = uC2;
        else if (band >= 1.5) wash = uC3;

        float washStrength = mix(0.18, 0.42, parity) * smoothstep(0.0, 0.12, inner.y);
        vec3 col = mix(uBg, wash, washStrength);
        col = mix(col, uInk, stratLine * 0.12);
        col = mix(col, uInk, midLine * 0.22);
        col = mix(col, uInk, max(archLine, vertLine) * 0.92);

        // Subtle horizon baseline
        float baseLine = 1.0 - smoothstep(0.0, 0.004, inner.y);
        col = mix(col, uInk, baseLine);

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
    uniforms.uC3.value.copy(c.c3);
  }

  // --- Interaction: Pointer vertical position zooms exponentially toward horizon; click cycles palette ---
  let targetZoom = BASE_ZOOM;
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(rect.height, 1)));
    // Lower pointer = zoom closer to real-axis cusps
    targetZoom = 0.25 * Math.pow(12.0, 1.0 - ny);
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
    uniforms.uTime.value = frameCount / ANIMATION_SPEED;
    uniforms.uZoom.value += (targetZoom - uniforms.uZoom.value) * 0.08;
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
    titleEl.textContent = "4-5. Upper Half-Plane Stratigraphic Arches";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js hyperbolic upper half-plane modular arch grid.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Rows of muted terracotta, blue, and limestone arches rise from the bottom edge and split into tinier arches toward the horizon. The whole skyline glides gently sideways in an endless loop. Move your pointer up or down to zoom closer to or farther from the horizon.";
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
    lewittEl.appendChild(document.createTextNode("These arches keep shrinking into tinier and tinier rows as they approach the bottom edge. No human hand could draw an endless stack of arches like this—let alone make them glide smoothly."));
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
