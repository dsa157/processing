/**
 * 4-6. Spherical Elliptic Cube-Grid (S² Positive Curvature)
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js positive-curvature spherical grid."
 * Version: 2026.12.25.11.55.00
 */
(() => {
  // --- Parameters ---
  const SEED = 40608; // default: 40608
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
  const GRID_COUNT = 12; // default: 12
  const SPHERE_RADIUS = 10.0; // default: 10.0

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
  const INIT_YAW = rng() * Math.PI * 2;

  // --- 7 Color Palettes ---
  const PALETTES = [
    // 0: Primary Glass Glazing
    ["#F6F4EF", "#18181B", "#DC2626", "#2563EB", "#EAB308"],
    // 1: Bauhaus Meridian
    ["#EFECE4", "#1E2024", "#C83E37", "#1D4E89", "#D99B26"],
    // 2: Nocturnal Observatory
    ["#0E1420", "#F3F4F6", "#F43F5E", "#38BDF8", "#FACC15"],
    // 3: Architectural Vellum
    ["#F4EFE6", "#1C1917", "#B84A39", "#3B6978", "#D9A05B"],
    // 4: Swiss Prism
    ["#EAECEF", "#111827", "#E11D48", "#0284C7", "#F59E0B"],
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
  const colors = getActiveColors();
  scene.background = colors.bg.clone();

  // Interior camera placed at the center of the translucent glass sphere
  const camera = new THREE.PerspectiveCamera(95, initSize.w / initSize.h, 0.1, 100);
  camera.position.set(0, 0, 0.01);

  const uniforms = {
    uBg: { value: colors.bg.clone() },
    uInk: { value: colors.ink.clone() },
    uC1: { value: colors.c1.clone() },
    uC2: { value: colors.c2.clone() },
    uC3: { value: colors.c3.clone() },
    uGridCount: { value: GRID_COUNT },
    uTime: { value: 0 },
  };

  // Custom interior spherical geodesic shader: projects 12x12 great-circle ribs
  // from 3 orthogonal cube-sphere axes so "parallel" geodesics bow and collide at antipodal poles
  const sphereMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    extensions: { derivatives: true },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec3 vDir;
      uniform vec3 uBg;
      uniform vec3 uInk;
      uniform vec3 uC1;
      uniform vec3 uC2;
      uniform vec3 uC3;
      uniform float uGridCount;
      uniform float uTime;

      float greatCircleRib(float angle, float count, float widthMul) {
        float g = angle * count / 3.14159265359;
        float dist = abs(fract(g + 0.5) - 0.5);
        float w = max(fwidth(g), 1e-4) * widthMul;
        return 1.0 - smoothstep(0.0, w, dist);
      }

      void main() {
        vec3 d = normalize(vDir);

        // Three orthogonal families of great-circle meridians (positive curvature S^2)
        float lonZ = atan(d.y, d.x);
        float lonX = atan(d.z, d.y);
        float lonY = atan(d.x, d.z);

        float rib1 = greatCircleRib(lonZ, uGridCount, 1.6);
        float rib2 = greatCircleRib(lonX, uGridCount, 1.6);
        float rib3 = greatCircleRib(lonY, uGridCount, 1.35);

        // Translucent layered primary meridian glazing
        float band1 = smoothstep(0.85, 0.98, abs(sin(lonZ * 3.0)));
        float band2 = smoothstep(0.85, 0.98, abs(sin(lonX * 3.0)));
        float band3 = smoothstep(0.85, 0.98, abs(sin(lonY * 3.0)));

        vec3 col = uBg;
        col = mix(col, uC1, band1 * 0.16);
        col = mix(col, uC2, band2 * 0.16);
        col = mix(col, uC3, band3 * 0.14);

        // Crisp colored geodesic ribs converging at antipodal poles
        col = mix(col, uC1, rib1 * 0.72);
        col = mix(col, uC2, rib2 * 0.72);
        col = mix(col, uC3, rib3 * 0.55);

        // Highlight antipodal pole intersections
        float pole = max(max(abs(d.x), abs(d.y)), abs(d.z));
        float poleRing = smoothstep(0.992, 0.997, pole);
        col = mix(col, uInk, poleRing * 0.85);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const sphere = new THREE.Mesh(new THREE.SphereGeometry(SPHERE_RADIUS, 64, 48), sphereMat);
  scene.add(sphere);

  function updatePalette() {
    const c = getActiveColors();
    scene.background.copy(c.bg);
    uniforms.uBg.value.copy(c.bg);
    uniforms.uInk.value.copy(c.ink);
    uniforms.uC1.value.copy(c.c1);
    uniforms.uC2.value.copy(c.c2);
    uniforms.uC3.value.copy(c.c3);
  }

  // --- Interaction: Pointer drag rotates pole axis; click cycles palette ---
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let dragDist = 0;
  const userQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, INIT_YAW, 0.12));
  const deltaQuat = new THREE.Quaternion();
  const axisX = new THREE.Vector3(1, 0, 0);
  const axisY = new THREE.Vector3(0, 1, 0);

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
    deltaQuat.setFromAxisAngle(axisY, dx * 0.006);
    userQuat.premultiply(deltaQuat);
    deltaQuat.setFromAxisAngle(axisX, dy * 0.006);
    userQuat.premultiply(deltaQuat);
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
    camera.aspect = s.w / s.h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // --- Animation Loop: Dual-axis quaternion drift ---
  let frameCount = 0;
  const driftQuat = new THREE.Quaternion();
  const driftAxis = new THREE.Vector3(0.45, 0.82, 0.35).normalize();

  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    frameCount++;
    const t = frameCount / ANIMATION_SPEED;
    uniforms.uTime.value = t;
    driftQuat.setFromAxisAngle(driftAxis, t * 0.14);
    sphere.quaternion.copy(userQuat).multiply(driftQuat);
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
    titleEl.textContent = "4-6. Spherical Elliptic Cube-Grid (`S²` Positive Curvature)";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      lineHeight: "1.35",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js positive-curvature spherical grid.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      lineHeight: "1.4",
      fontStyle: "italic",
      color: "rgba(220,225,235,0.82)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "You are standing inside a giant translucent sphere wrapped in a crisp grid, so every line curves overhead to meet at opposite poles. Colored bands slowly drift and overlap across the glass dome. Drag to turn the sphere around you.";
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
    lewittEl.appendChild(document.createTextNode("On a flat wall, parallel lines stay apart forever. Wrapped onto a spinning ball, every pair of straight-ahead lines curves around and meets again in live motion."));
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
