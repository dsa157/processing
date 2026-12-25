/**
 * 4-22: Constraint Wildcard: Dots Only — Hyperbolic Stipple Grid
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js stippled point-cloud hyperbolic grid.
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // === PARAMETERS ===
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

  const POINT_COUNT = 12000; // default: 12000
  const BASE_DOT_SIZE = 7.5; // default: 7.5
  const BOOST_SPEED = 0.22; // default: 0.22
  const REPULSE_STRENGTH = 0.16; // default: 0.16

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
    // 0: Archival Stipple Ink (Kuler)
    ["#f6f3ec", "#16181d", "#d64541", "#2b59c3", "#e09f3e"],
    // 1: Lithograph Charcoal (Kuler)
    ["#eceae4", "#1b1b1e", "#4a5759", "#b07d62", "#22223b"],
    // 2: Nocturne Constellation (Kuler)
    ["#0c121e", "#f2f5f9", "#4cc9f0", "#f72585", "#ffd166"],
    // 3: Risograph Dots (Kuler)
    ["#faf6f0", "#1c2541", "#ff595e", "#1982c4", "#ffca3a"],
    // 4: Minimalist Graphite (Kuler)
    ["#f4f4f4", "#181818", "#c8553d", "#3d5a80", "#8d99ae"],
    // 5: Grayscale
    ["#f2f2f2", "#111111", "#444444", "#777777", "#999999"],
    // 6: Pure B&W
    ["#ffffff", "#000000", "#000000", "#000000", "#000000"],
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: new THREE.Color(INVERT_BG ? pal[1] : pal[0]),
      dotA: new THREE.Color(INVERT_BG ? pal[0] : pal[1]),
      dotB: new THREE.Color(pal[2]),
      dotC: new THREE.Color(pal[3]),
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
  const camera = new THREE.OrthographicCamera(-1.12, 1.12, 1.12, -1.12, 0.1, 10);
  camera.position.z = 2;

  // === SAMPLE 12,000 POINTS STRICTLY ALONG {8, 4} HYPERBOLIC EDGES & VERTICES ===
  const pAng = Math.PI / 8.0;
  const qAng = Math.PI / 4.0;
  const kVal = Math.cos(qAng) / Math.sin(pAng);
  const cxVal = kVal / Math.sqrt(kVal * kVal - 1.0);
  const crVal = 1.0 / Math.sqrt(kVal * kVal - 1.0);

  // Build reflection generators for {8, 4} octagon
  const mirrors = [];
  for (let m = 0; m < 8; m++) {
    const a = (m * Math.PI) / 4.0;
    mirrors.push({ cx: Math.cos(a) * cxVal, cy: Math.sin(a) * cxVal, r2: crVal * crVal });
  }

  function invertPoint(pt, mirror) {
    const dx = pt.x - mirror.cx;
    const dy = pt.y - mirror.cy;
    const d2 = Math.max(dx * dx + dy * dy, 1e-6);
    const s = mirror.r2 / d2;
    return { x: mirror.cx + dx * s, y: mirror.cy + dy * s };
  }

  // Generate base points on the 8 geodesic edges of the central {8, 4} octagon
  const positions = new Float32Array(POINT_COUNT * 3);
  const colorMix = new Float32Array(POINT_COUNT);
  const sizeJitter = new Float32Array(POINT_COUNT);

  const edgeHalfAngle = Math.asin(Math.min(0.999, Math.sin(pAng) * cxVal / crVal)) || 0.35;

  for (let i = 0; i < POINT_COUNT; i++) {
    const edgeIdx = Math.floor(rand() * 8);
    const a = (edgeIdx * Math.PI) / 4.0;
    const mirror = mirrors[edgeIdx];

    // Parameter along the circular geodesic arc of the central octagon
    const u = (rand() - 0.5) * 2.0 * edgeHalfAngle;
    const arcAngle = a + Math.PI + u;
    let pt = {
      x: mirror.cx + Math.cos(arcAngle) * crVal,
      y: mirror.cy + Math.sin(arcAngle) * crVal,
    };

    // Apply 0..5 random hyperbolic reflections to populate the entire Poincaré disk
    const steps = Math.floor(Math.pow(rand(), 0.72) * 6);
    let lastMirror = edgeIdx;
    for (let s = 0; s < steps; s++) {
      let nextM = Math.floor(rand() * 8);
      if (nextM === lastMirror) nextM = (nextM + 1) % 8;
      pt = invertPoint(pt, mirrors[nextM]);
      lastMirror = nextM;
    }

    positions[i * 3] = pt.x;
    positions[i * 3 + 1] = pt.y;
    positions[i * 3 + 2] = 0.0;
    colorMix[i] = rand();
    sizeJitter[i] = 0.65 + rand() * 0.7;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aColorMix", new THREE.BufferAttribute(colorMix, 1));
  geometry.setAttribute("aJitter", new THREE.BufferAttribute(sizeJitter, 1));

  const uniforms = {
    u_time: { value: 0.0 },
    u_pixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    u_baseSize: { value: BASE_DOT_SIZE },
    u_boostSpeed: { value: BOOST_SPEED },
    u_pointer: { value: new THREE.Vector2(99.0, 99.0) },
    u_repulse: { value: REPULSE_STRENGTH },
    u_dotA: { value: colors.dotA },
    u_dotB: { value: colors.dotB },
    u_dotC: { value: colors.dotC },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float aColorMix;
      attribute float aJitter;

      uniform float u_time;
      uniform float u_pixelRatio;
      uniform float u_baseSize;
      uniform float u_boostSpeed;
      uniform vec2 u_pointer;
      uniform float u_repulse;

      varying float vColorMix;
      varying float vConformal;

      vec2 cMul(vec2 a, vec2 b) { return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x); }
      vec2 cDiv(vec2 a, vec2 b) { return vec2(a.x*b.x + a.y*b.y, a.y*b.x - a.x*b.y) / max(dot(b,b), 1e-6); }
      vec2 mobius(vec2 z, vec2 a) { return cDiv(z - a, vec2(1.0, 0.0) - cMul(vec2(a.x, -a.y), z)); }

      void main() {
        float t = u_time * u_boostSpeed;
        float rot = t * 0.35;
        mat2 R = mat2(cos(rot), -sin(rot), sin(rot), cos(rot));
        vec2 z = R * position.xy;

        // Ambient hyperbolic boost sweeping dots from center to rim
        vec2 boost = vec2(cos(t * 0.72), sin(t * 0.51)) * 0.34;
        z = mobius(z, boost);

        // Gentle hyperbolic repulsion lens around hovered pointer
        vec2 dp = z - u_pointer;
        float dist = length(dp);
        if (dist < 0.38 && dist > 1e-4) {
          float push = (1.0 - dist / 0.38) * u_repulse * (1.0 - dot(z, z));
          z += (dp / dist) * push;
        }

        float r2 = dot(z, z);
        float conf = clamp(1.0 - r2, 0.0, 1.0);
        vConformal = conf;
        vColorMix = aColorMix;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(z, 0.0, 1.0);
        // Scale dot radius strictly by local conformal factor (1 - |z|^2)
        gl_PointSize = max(1.2, u_baseSize * conf * aJitter * u_pixelRatio);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform vec3 u_dotA;
      uniform vec3 u_dotB;
      uniform vec3 u_dotC;
      varying float vColorMix;
      varying float vConformal;

      void main() {
        vec2 c = gl_PointCoord - 0.5;
        if (dot(c, c) > 0.25) discard;

        vec3 col = u_dotA;
        if (vColorMix > 0.84) col = u_dotB;
        else if (vColorMix > 0.72) col = u_dotC;

        float alpha = smoothstep(0.0, 0.08, vConformal);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  function updatePalette() {
    const c = getActiveColors();
    scene.background = c.bg;
    uniforms.u_dotA.value.copy(c.dotA);
    uniforms.u_dotB.value.copy(c.dotB);
    uniforms.u_dotC.value.copy(c.dotC);
  }

  // === INTERACTION ===
  renderer.domElement.addEventListener("pointermove", (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2.0 - 1.0;
    const ny = -(((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2.0 - 1.0);
    uniforms.u_pointer.value.set(nx * 1.12, ny * 1.12);
  });

  renderer.domElement.addEventListener("pointerleave", () => {
    uniforms.u_pointer.value.set(99.0, 99.0);
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    updatePalette();
  });

  function handleResize() {
    const d = getDimensions();
    renderer.setSize(d.width, d.height);
    const aspect = d.width / d.height;
    const padScale = 1.12;
    if (aspect >= 1) {
      camera.left = -padScale * aspect;
      camera.right = padScale * aspect;
      camera.top = padScale;
      camera.bottom = -padScale;
    } else {
      camera.left = -padScale;
      camera.right = padScale;
      camera.top = padScale / aspect;
      camera.bottom = -padScale / aspect;
    }
    camera.updateProjectionMatrix();
  }
  handleResize();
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
    uniforms.u_time.value += dt * (ANIMATION_SPEED / 30.0);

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
    titleEl.textContent = "4-22. Constraint Wildcard: Dots Only — Hyperbolic Stipple Grid";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js stippled point-cloud hyperbolic grid.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Twelve thousand crisp circular dots—with zero lines or solid shapes—trace a curving web inside a circle. As the pattern slowly turns and drifts outward, bold dots shrink into a fine mist near the rim. Move your pointer over it to gently push the dots apart.";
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
    lewittEl.appendChild(document.createTextNode("Thousands of tiny dots pack closer and closer toward the edge while sliding smoothly across the circle. No one could hand-dot an endless, shifting pattern like this on a flat wall."));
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
