/**
 * 4-12. Warped Swiss Grid on a Pseudosphere
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Swiss typographic grid wrapped on a Beltrami pseudosphere."
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // --- Parameters ---
  const SEED = 41208; // default: 41208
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
  const U_STEPS = 72; // default: 72
  const V_STEPS = 64; // default: 64
  const SLIDE_SPEED = 0.28; // default: 0.28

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
  const SEED_PHASE = rng() * Math.PI * 2;

  // --- 7 Color Palettes ---
  const PALETTES = [
    // 0: Swiss International (Off-White, Pitch Black, Vermilion)
    ["#F4F2EC", "#141416", "#E03121", "#1E56A0", "#E5A93C"],
    // 1: Zurich Poster (Warm Paper, Charcoal, Signal Orange)
    ["#EFECE4", "#1C1E22", "#EA580C", "#234E70", "#D99B26"],
    // 2: Nocturnal Typographic (Deep Slate, Chalk, Crimson)
    ["#12161F", "#F4F5F7", "#F43F5E", "#38BDF8", "#FACC15"],
    // 3: Archival Editorial (Limestone, Obsidian, Terracotta)
    ["#F4EFE6", "#1F1D1A", "#C45B3B", "#4A6B5D", "#D4A373"],
    // 4: Bauhaus Technical (Cool Gray, Carbon, Cobalt)
    ["#E5E7EB", "#111827", "#2563EB", "#E11D48", "#F59E0B"],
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
      accent: new THREE.Color(pal[2]),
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
  const colors = getActiveColors();
  scene.background = colors.bg.clone();

  const camera = new THREE.PerspectiveCamera(36, initSize.w / initSize.h, 0.1, 100);
  camera.position.set(0, 0.4, 6.2);
  camera.lookAt(0, 0, 0);

  // Build Beltrami's 1868 Pseudosphere (double-ended tractrix surface of constant negative curvature K = -1)
  // x = sech(u)*cos(v), z = sech(u)*sin(v), y = u - tanh(u)
  const positions = [];
  const uvs = [];
  const indices = [];
  const uMin = -2.45;
  const uMax = 2.45;
  const scale = 1.35;

  for (let i = 0; i <= U_STEPS; i++) {
    const tu = i / U_STEPS;
    const u = uMin + tu * (uMax - uMin);
    const sechU = 1.0 / Math.cosh(u);
    const y = (u - Math.tanh(u)) * scale;
    for (let j = 0; j <= V_STEPS; j++) {
      const tv = j / V_STEPS;
      const v = tv * Math.PI * 2;
      const x = sechU * Math.cos(v) * scale;
      const z = sechU * Math.sin(v) * scale;
      positions.push(x, y, z);
      uvs.push(tv, tu);
    }
  }

  for (let i = 0; i < U_STEPS; i++) {
    for (let j = 0; j < V_STEPS; j++) {
      const a = i * (V_STEPS + 1) + j;
      const b = a + 1;
      const c = (i + 1) * (V_STEPS + 1) + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const uniforms = {
    uTime: { value: 0 },
    uBg: { value: colors.bg.clone() },
    uInk: { value: colors.ink.clone() },
    uAccent: { value: colors.accent.clone() },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    extensions: { derivatives: true },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalDir;
      void main() {
        vUv = uv;
        vNormalDir = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      uniform float uTime;
      uniform vec3 uBg;
      uniform vec3 uInk;
      uniform vec3 uAccent;

      void main() {
        float u = vUv.y * 12.0 + uTime * ${SLIDE_SPEED.toFixed(3)};
        float v = vUv.x * 16.0;

        float du = abs(fract(u) - 0.5);
        float dv = abs(fract(v) - 0.5);
        float wu = max(fwidth(u), 1e-4);
        float wv = max(fwidth(v), 1e-4);

        // Crisp Swiss International Style hairline rules
        float lineU = 1.0 - smoothstep(0.0, wu * 1.4, du);
        float lineV = 1.0 - smoothstep(0.0, wv * 1.4, dv);

        // Asymmetric modular black typographic bars
        float cellU = floor(u);
        float cellV = floor(v);
        float hash = fract(sin(cellU * 13.7 + cellV * 29.3) * 43758.5453);
        float barMask = step(0.76, hash) * step(0.18, fract(u)) * step(fract(u), 0.42);

        // Single vermilion accent band circling the pseudosphere
        float accentBand = step(0.47, vUv.y) * step(vUv.y, 0.53);

        vec3 col = mix(uBg, vec3(1.0), 0.25);
        col = mix(col, uAccent, accentBand * 0.92);
        col = mix(col, uInk, barMask * 0.95);
        col = mix(col, uInk, max(lineU, lineV) * 0.85);

        // Clean architectural directional shading
        vec3 lightDir = normalize(vec3(0.5, 0.7, 0.6));
        float ndl = 0.62 + 0.38 * max(dot(normalize(vNormalDir), lightDir), 0.0);
        col *= ndl;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.z = 0.12;
  scene.add(mesh);

  function updatePalette() {
    const c = getActiveColors();
    scene.background.copy(c.bg);
    uniforms.uBg.value.copy(c.bg);
    uniforms.uInk.value.copy(c.ink);
    uniforms.uAccent.value.copy(c.accent);
  }

  // --- Interaction: Pointer hover pauses & tilts axis; click cycles palette ---
  let isHovering = false;
  let targetTiltX = 0.15;
  let targetTiltZ = 0.12;

  renderer.domElement.addEventListener("pointerenter", () => {
    isHovering = true;
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    isHovering = false;
    targetTiltX = 0.15;
    targetTiltZ = 0.12;
  });
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    targetTiltZ = -nx * 0.55;
    targetTiltX = ny * 0.55;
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
    camera.aspect = s.w / s.h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // --- Animation Loop ---
  let frameCount = 0;
  let animTime = 0;
  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    frameCount++;
    if (!isHovering) {
      animTime += 1 / ANIMATION_SPEED;
      mesh.rotation.y = SEED_PHASE + animTime * 0.35;
    }
    uniforms.uTime.value = animTime;
    mesh.rotation.x += (targetTiltX - mesh.rotation.x) * 0.08;
    mesh.rotation.z += (targetTiltZ - mesh.rotation.z) * 0.08;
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
    titleEl.textContent = "4-12. Warped Swiss Grid on a Pseudosphere";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js Swiss typographic grid wrapped on a Beltrami pseudosphere.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A crisp black-and-white grid with a single red band wraps around a tall, flared trumpet shape. As the form spins, the bands slide upward and stretch thin toward the narrow tip. Move your pointer over it to pause the spin and tilt it.";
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
    lewittEl.appendChild(document.createTextNode("A gallery wall is flat and still, so it can't wrap a neat grid around a curving trumpet shape that twists and turns live. Only a live screen can stretch and shade the whole grid smoothly as it moves."));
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
