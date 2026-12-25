/**
 * 4-10. 3D Hyperbolic Honeycomb ({4, 3, 5} Raymarched Vault)
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js raymarched 3D hyperbolic cube honeycomb."
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // --- Parameters ---
  const SEED = 41008; // default: 41008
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
  const STRUT_THICKNESS = 0.048; // default: 0.048
  const DRIFT_SPEED = 0.16; // default: 0.16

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
  const SEED_YAW = rng() * Math.PI * 2;

  // --- 7 Color Palettes ---
  const PALETTES = [
    // 0: LeWitt Plaster Cathedral (Plaster White, Shadow Ink, Vermilion, Cobalt, Ochre)
    ["#F4F2EC", "#1B1D22", "#D93829", "#1E56A0", "#E5A93C"],
    // 1: Bauhaus Vault (Warm Chalk, Slate, Crimson, Prussian, Mustard)
    ["#EFECE4", "#222428", "#C83E37", "#234E70", "#D99B26"],
    // 2: Nocturnal Cathedral (Deep Navy, Chalk, Coral, Sky, Gold)
    ["#111827", "#F3F4F6", "#F97316", "#38BDF8", "#FACC15"],
    // 3: Limestone Basilica (Sandstone, Obsidian, Terracotta, Sage, Clay)
    ["#F4EFE6", "#1F1D1A", "#C45B3B", "#4A6B5D", "#D4A373"],
    // 4: Concrete Monolith (Light Concrete, Carbon, Signal Red, Steel Blue, Amber)
    ["#E5E7EB", "#16181C", "#E11D48", "#2563EB", "#F59E0B"],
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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
    uLook: { value: new THREE.Vector2(SEED_YAW, 0.15) },
    uBg: { value: colors.bg.clone() },
    uInk: { value: colors.ink.clone() },
    uC1: { value: colors.c1.clone() },
    uC2: { value: colors.c2.clone() },
    uC3: { value: colors.c3.clone() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      void main() {
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform vec2 uResolution;
      uniform float uTime;
      uniform vec2 uLook;
      uniform vec3 uBg;
      uniform vec3 uInk;
      uniform vec3 uC1;
      uniform vec3 uC2;
      uniform vec3 uC3;

      mat2 rot2(float a) {
        float c = cos(a), s = sin(a);
        return mat2(c, -s, s, c);
      }

      // 3D Poincaré ball {4, 3, 5} cubic honeycomb folding via spherical mirror inversion
      // Returns vec2(signedDistance, materialId)
      vec2 mapHoneycomb(vec3 p) {
        // Gentle hyperbolic geodesic camera drift inside the Poincaré ball
        float r2 = dot(p, p);
        float scale = 1.0;

        // Spherical inversion mirror for right-angled {4, 3, 5} honeycomb
        // Mirror sphere centered at (c, 0, 0) orthogonal to unit Poincaré ball: c^2 - R^2 = 1
        float invC = 1.52;
        float invR2 = invC * invC - 1.0;
        float folds = 0.0;

        for (int i = 0; i < 14; i++) {
          p = abs(p);
          if (p.x < p.y) p.xy = p.yx;
          if (p.y < p.z) p.yz = p.zy;
          if (p.x < p.y) p.xy = p.yx;

          vec3 d = p - vec3(invC, 0.0, 0.0);
          float dd = dot(d, d);
          if (dd < invR2) {
            float k = invR2 / max(dd, 1e-4);
            p = vec3(invC, 0.0, 0.0) + d * k;
            scale *= k;
            folds += 1.0;
          }
        }

        // Architectural plaster cubic struts along the folded fundamental cell edges
        float dStrutXY = length(p.xy - vec2(0.42, 0.42)) - ${STRUT_THICKNESS.toFixed(3)};
        float dStrutXZ = length(p.xz - vec2(0.42, 0.42)) - ${STRUT_THICKNESS.toFixed(3)};
        float dStrutYZ = length(p.yz - vec2(0.42, 0.42)) - ${STRUT_THICKNESS.toFixed(3)};
        float dStruts = min(dStrutXY, min(dStrutXZ, dStrutYZ));

        // Occasional recessed primary-colored architectural panel
        float dPanel = max(abs(p.x - 0.42) - 0.012, max(abs(p.y) - 0.24, abs(p.z) - 0.24));
        float panelActive = step(0.65, fract(sin(folds * 17.31) * 43758.5453));

        float dFinal = dStruts;
        float matId = 0.0;
        if (panelActive > 0.5 && dPanel < dFinal) {
          dFinal = dPanel;
          matId = 1.0 + mod(folds, 3.0);
        }

        return vec2(dFinal / max(scale, 1.0), matId);
      }

      vec3 calcNormal(vec3 p) {
        vec2 e = vec2(0.0015, 0.0);
        return normalize(vec3(
          mapHoneycomb(p + e.xyy).x - mapHoneycomb(p - e.xyy).x,
          mapHoneycomb(p + e.yxy).x - mapHoneycomb(p - e.yxy).x,
          mapHoneycomb(p + e.yyx).x - mapHoneycomb(p - e.yyx).x
        ));
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);

        // Camera gliding along a curved hyperbolic geodesic inside the Poincaré ball
        float t = uTime * ${DRIFT_SPEED.toFixed(3)};
        vec3 ro = vec3(sin(t) * 0.22, cos(t * 0.7) * 0.18, sin(t * 0.5) * 0.22);
        vec3 rd = normalize(vec3(uv, 1.15));
        rd.yz *= rot2(uLook.y);
        rd.xz *= rot2(uLook.x + t * 0.4);

        float dist = 0.0;
        float matId = 0.0;
        bool hit = false;
        for (int i = 0; i < 64; i++) {
          vec3 pos = ro + rd * dist;
          if (length(pos) > 0.985) break;
          vec2 res = mapHoneycomb(pos);
          if (res.x < 0.0015) {
            matId = res.y;
            hit = true;
            break;
          }
          dist += res.x * 0.75;
          if (dist > 1.8) break;
        }

        vec3 col = uBg;
        if (hit) {
          vec3 pos = ro + rd * dist;
          vec3 n = calcNormal(pos);
          vec3 lightDir = normalize(vec3(0.6, 0.85, 0.4));
          float diff = max(dot(n, lightDir), 0.0);
          float amb = 0.45 + 0.2 * n.y;

          vec3 baseCol = mix(uBg, vec3(1.0), 0.35);
          if (matId > 0.5 && matId < 1.5) baseCol = uC1;
          else if (matId >= 1.5 && matId < 2.5) baseCol = uC2;
          else if (matId >= 2.5) baseCol = uC3;

          col = baseCol * (amb + diff * 0.65);
          // Atmospheric depth fog toward Poincaré boundary
          float fog = smoothstep(0.25, 1.35, dist);
          col = mix(col, mix(uBg, uInk, 0.12), fog);
        }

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

  // --- Interaction: Pointer drag tilts view direction; click cycles palette ---
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let dragDist = 0;
  const targetLook = new THREE.Vector2(SEED_YAW, 0.15);

  renderer.domElement.addEventListener("pointerdown", (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    dragDist = 0;
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    dragDist += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
    targetLook.x += dx * 0.007;
    targetLook.y = Math.max(-1.1, Math.min(1.1, targetLook.y + dy * 0.007));
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    if (dragDist > 6) return;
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
    uniforms.uLook.value.lerp(targetLook, 0.1);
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
    titleEl.textContent = "4-10. 3D Hyperbolic Honeycomb (`{4, 3, 5}` Raymarched Vault)";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js raymarched 3D hyperbolic cube honeycomb.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "You are drifting through an endless, curving vault of white cube frames with occasional colored panels inside. Somehow five square corners meet along every edge, bending space into an impossible 3D lattice. Drag across the screen to tilt your view.";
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
    lewittEl.appendChild(document.createTextNode("A flat wall or ordinary room can't fit five square-cornered rooms around a single edge. Only a live computer screen can let you fly through an endless, curving vault like this."));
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
