/**
 * 5-22: Topographic Contour Equilibrium
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js live topographic contour shader negotiating elevation peaks."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 52208; // default: 52208
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0

  const POLE_COUNT = 6; // default: 6
  const CONTOUR_STEPS = 16.0; // default: 16.0
  const ELEVATION_CAP = 0.85; // default: 0.85

  // === PRNG (Mulberry32) ===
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
  const rand = createPRNG(SEED);

  // === PALETTES ===
  const PALETTES = [
    // 0: Swiss Topographic Map (Adobe Kuler)
    { bg: "#F4F0E6", fg: "#2B2621", accents: ["#C84B31", "#2D5D7B", "#D9A441"] },
    // 1: Cartographic Sage (Adobe Kuler)
    { bg: "#EFF1EC", fg: "#1F2922", accents: ["#B85D3B", "#3B6E5C", "#D4A359"] },
    // 2: Alpine Survey (Adobe Kuler)
    { bg: "#F2F4F7", fg: "#162436", accents: ["#D64933", "#1E4E79", "#E5B25D"] },
    // 3: Parchment & Sepia (Adobe Kuler)
    { bg: "#F3EAD8", fg: "#33261A", accents: ["#A8422D", "#4A6B6E", "#C99232"] },
    // 4: Primary Drafting (Adobe Kuler)
    { bg: "#F6F4EE", fg: "#141414", accents: ["#D93829", "#1E5AA8", "#E6B422"] },
    // 5: Grayscale
    { bg: "#ECECEC", fg: "#1E1E1E", accents: ["#333333", "#666666", "#999999"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", accents: ["#000000", "#000000", "#000000"] }
  ];

  function getActiveColors() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p.fg : p.bg,
      fg: INVERT_BG ? p.bg : p.fg,
      accents: p.accents
    };
  }

  // === RESPONSIVE SIZING ===
  function isMobileView() {
    return (
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true"
    );
  }

  function getCanvasSize() {
    if (isMobileView()) return { width: 480, height: 800 };
    const maxW = Math.min(window.innerWidth || MAX_WIDTH, MAX_WIDTH);
    const maxH = Math.min(window.innerHeight || MAX_HEIGHT, MAX_HEIGHT);
    const side = Math.max(320, Math.min(maxW, maxH));
    return { width: side, height: side };
  }

  // === SCENE & RENDERER ===
  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    while (container.firstChild) container.removeChild(container.firstChild);
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // === 6 DRIFTING POLES + 1 POINTER POLE ===
  const poles = [];
  for (let i = 0; i < POLE_COUNT; i++) {
    poles.push({
      x: 0.2 + rand() * 0.6,
      y: 0.2 + rand() * 0.6,
      vx: (rand() - 0.5) * 0.14,
      vy: (rand() - 0.5) * 0.14,
      sign: i % 2 === 0 ? 1.0 : -1.0,
      amp: 0.55 + rand() * 0.25
    });
  }

  const poleUniforms = [];
  for (let i = 0; i < POLE_COUNT; i++) {
    poleUniforms.push(new THREE.Vector3(poles[i].x, poles[i].y, poles[i].amp * poles[i].sign));
  }

  const topoMat = new THREE.ShaderMaterial({
    extensions: { derivatives: true },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform vec2 uAspect;
      uniform vec3 uPoles[6];
      uniform vec3 uPointerPole;
      uniform float uSteps;
      uniform vec3 uBg;
      uniform vec3 uFg;
      uniform vec3 uPeakColor;
      uniform vec3 uBasinColor;

      void main() {
        vec2 p = (vUv - 0.5) * uAspect + 0.5;
        float h = 0.0;
        for (int i = 0; i < 6; i++) {
          vec2 d = p - uPoles[i].xy;
          h += uPoles[i].z * exp(-dot(d, d) * 16.0);
        }
        vec2 dp = p - uPointerPole.xy;
        h += uPointerPole.z * exp(-dot(dp, dp) * 20.0);

        // Soft clamp to equilibrium band
        h = clamp(h, -1.0, 1.0);

        float scaled = h * uSteps;
        float f = abs(fract(scaled - 0.5) - 0.5);
        float fw = max(fwidth(scaled), 0.001);
        float minorLine = 1.0 - smoothstep(0.0, fw * 1.45, f);

        float majorScaled = h * (uSteps * 0.25);
        float fm = abs(fract(majorScaled - 0.5) - 0.5);
        float fwm = max(fwidth(majorScaled), 0.001);
        float majorLine = 1.0 - smoothstep(0.0, fwm * 2.1, fm);

        vec3 tint = h >= 0.0
          ? mix(uBg, uPeakColor, clamp(h * 0.22, 0.0, 0.22))
          : mix(uBg, uBasinColor, clamp(-h * 0.22, 0.0, 0.22));

        vec3 col = mix(tint, uFg, minorLine * 0.55);
        col = mix(col, uFg, majorLine * 0.92);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    uniforms: {
      uAspect: { value: new THREE.Vector2(1, 1) },
      uPoles: { value: poleUniforms },
      uPointerPole: { value: new THREE.Vector3(0.5, 0.5, 0.0) },
      uSteps: { value: CONTOUR_STEPS },
      uBg: { value: new THREE.Color() },
      uFg: { value: new THREE.Color() },
      uPeakColor: { value: new THREE.Color() },
      uBasinColor: { value: new THREE.Color() }
    }
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), topoMat));

  function applyPalette() {
    const colors = getActiveColors();
    topoMat.uniforms.uBg.value.set(colors.bg);
    topoMat.uniforms.uFg.value.set(colors.fg);
    topoMat.uniforms.uPeakColor.value.set(colors.accents[0]);
    topoMat.uniforms.uBasinColor.value.set(colors.accents[1]);
  }
  applyPalette();

  // === INTERACTION ===
  let pointerActive = false;
  let pointerX = 0.5;
  let pointerY = 0.5;

  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerX = (e.clientX - rect.left) / rect.width;
    pointerY = 1.0 - (e.clientY - rect.top) / rect.height;
    pointerActive = true;
  });

  renderer.domElement.addEventListener("pointerleave", () => {
    pointerActive = false;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  // === RESIZE ===
  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    if (width >= height) {
      topoMat.uniforms.uAspect.value.set(width / height, 1.0);
    } else {
      topoMat.uniforms.uAspect.value.set(1.0, height / width);
    }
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

    const dt = Math.min(0.05, (now - lastTime) / 1000) * (ANIMATION_SPEED / 30);
    lastTime = now;

    // Update drifting poles with mutual repulsion & elevation-band equilibrium
    for (let i = 0; i < POLE_COUNT; i++) {
      const a = poles[i];
      a.x += a.vx * dt;
      a.y += a.vy * dt;

      if (a.x < 0.14 || a.x > 0.86) a.vx *= -1;
      if (a.y < 0.14 || a.y > 0.86) a.vy *= -1;

      let targetAmp = 0.65;
      for (let j = 0; j < POLE_COUNT; j++) {
        if (i === j) continue;
        const b = poles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.28 && dist > 0.001) {
          // Same-sign peaks repel and flatten to stay within elevation band
          if (a.sign === b.sign) {
            const push = (0.28 - dist) * 0.45 * dt;
            a.vx += (dx / dist) * push;
            a.vy += (dy / dist) * push;
            targetAmp = Math.min(targetAmp, ELEVATION_CAP * 0.55);
          }
        }
      }
      // Dampen speed gently
      const spd = Math.hypot(a.vx, a.vy);
      if (spd > 0.16) {
        a.vx = (a.vx / spd) * 0.16;
        a.vy = (a.vy / spd) * 0.16;
      }
      a.amp += (targetAmp - a.amp) * Math.min(1, dt * 3.0);
      poleUniforms[i].set(a.x, a.y, a.amp * a.sign);
    }

    const pAmp = topoMat.uniforms.uPointerPole.value.z;
    const desiredPAmp = pointerActive ? 0.55 : 0.0;
    topoMat.uniforms.uPointerPole.value.set(
      pointerX,
      pointerY,
      pAmp + (desiredPAmp - pAmp) * Math.min(1, dt * 6.0)
    );

    renderer.render(scene, camera);
    frameCount++;
  }
  requestAnimationFrame(animate);

  // === INFO OVERLAY (toggled with I) ===
  (() => {
    const infoHost = document.getElementById("canvas-container") || document.body;
    infoHost.style.position = "relative";

    const prevBtn = document.getElementById("cc-info-btn");
    if (prevBtn) prevBtn.remove();
    const prevOverlay = document.getElementById("cc-info-overlay");
    if (prevOverlay) prevOverlay.remove();

    const btn = document.createElement("button");
    btn.id = "cc-info-btn";
    btn.type = "button";
    btn.textContent = "I · Info";
    Object.assign(btn.style, {
      position: "absolute",
      top: "12px",
      left: "12px",
      zIndex: "20",
      padding: "4px 10px",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "11px",
      letterSpacing: "0.04em",
      color: "rgba(255,255,255,0.92)",
      background: "rgba(18,18,18,0.68)",
      border: "1px solid rgba(255,255,255,0.22)",
      borderRadius: "4px",
      cursor: "pointer",
      backdropFilter: "blur(6px)",
      WebkitBackdropFilter: "blur(6px)"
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
      display: "none",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: "12px",
      lineHeight: "1.5",
      color: "rgba(255,255,255,0.94)",
      background: "rgba(16,16,18,0.86)",
      border: "1px solid rgba(255,255,255,0.18)",
      borderRadius: "8px",
      boxShadow: "0 8px 24px rgba(0,0,0,0.32)",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      textAlign: "left"
    });

    const titleEl = document.createElement("div");
    titleEl.textContent = "5-22 · Topographic Contour Equilibrium";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js live topographic contour shader negotiating elevation peaks.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Crisp map lines ripple across a flat surface as six invisible hills and valleys slowly drift around. Whenever two hills pile up too tall, they gently push apart and flatten out to keep the overall height balanced. Move your pointer across the map to raise a new hill and reshape the rings around it.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt's contour lines were plotted once from fixed rules. Here, the rings constantly redraw themselves live as drifting points argue over the shape of the map." };

    const lewittEl = document.createElement("div");
    const lewittLabel = document.createElement("span");
    lewittLabel.textContent = "Why Sol LeWitt would never / couldn't yet: ";
    Object.assign(lewittLabel.style, {
      color: "#f2c185",
      fontWeight: "600"
    });
    lewittEl.appendChild(lewittLabel);
    lewittEl.appendChild(document.createTextNode(meta.lewittNote));
    Object.assign(lewittEl.style, {
      fontSize: "11.5px",
      lineHeight: "1.45",
      color: "rgba(255,244,230,0.88)",
      background: "rgba(242,193,133,0.08)",
      borderLeft: "2px solid rgba(242,193,133,0.55)",
      padding: "6px 8px",
      borderRadius: "0 4px 4px 0",
      marginBottom: "10px"
    });

    const footerEl = document.createElement("div");
    footerEl.textContent = "Press I to close · Click canvas to cycle palette";
    Object.assign(footerEl.style, {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "10px",
      color: "rgba(255,255,255,0.62)",
      borderTop: "1px solid rgba(255,255,255,0.14)",
      paddingTop: "8px"
    });

    overlay.appendChild(titleEl);
    overlay.appendChild(promptEl);
    overlay.appendChild(descEl);
    overlay.appendChild(lewittEl);
    overlay.appendChild(footerEl);

    const toggleOverlay = () => {
      overlay.style.display = overlay.style.display === "none" ? "block" : "none";
    };

    btn.addEventListener("pointerdown", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleOverlay();
    });
    overlay.addEventListener("pointerdown", (e) => e.stopPropagation());
    overlay.addEventListener("click", (e) => e.stopPropagation());

    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "i" || e.key === "I") {
        toggleOverlay();
      }
    });

    infoHost.appendChild(btn);
    infoHost.appendChild(overlay);
  })();
})();
