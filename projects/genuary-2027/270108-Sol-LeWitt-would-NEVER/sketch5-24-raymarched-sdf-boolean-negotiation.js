/**
 * 5-24: Raymarched SDF Boolean Negotiation
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js raymarched SDF primitives negotiating union vs subtraction."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 52408; // default: 52408
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0

  const SMOOTH_K = 0.18; // default: 0.18
  const ORBIT_SPEED = 0.45; // default: 0.45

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
  const PHASE_OFFSET = rand() * 6.2831;

  // === PALETTES ===
  const PALETTES = [
    // 0: Gallery Plaster (Adobe Kuler)
    { bg: "#F2EFE9", fg: "#1D1D1D", accents: ["#E8E2D7", "#D94E34", "#2B5B84"] },
    // 1: Warm Travertine (Adobe Kuler)
    { bg: "#EFE8DC", fg: "#231F1C", accents: ["#E2D8C8", "#C8553D", "#3D6A73"] },
    // 2: Cool Studio Concrete (Adobe Kuler)
    { bg: "#EAEEF1", fg: "#181E24", accents: ["#D8E0E6", "#E63946", "#1D3557"] },
    // 3: Architectural Ochre (Adobe Kuler)
    { bg: "#F4EDE2", fg: "#211E1A", accents: ["#E7DCCB", "#D97724", "#2E5E6E"] },
    // 4: Minimalist Slate (Adobe Kuler)
    { bg: "#1B1E23", fg: "#F2EFE9", accents: ["#D6DCE2", "#E05A47", "#4A90E2"] },
    // 5: Grayscale
    { bg: "#EAEAEA", fg: "#1C1C1C", accents: ["#CFCFCF", "#777777", "#444444"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", accents: ["#E6E6E6", "#000000", "#000000"] }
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

  const sdfMat = new THREE.ShaderMaterial({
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
      uniform vec2 uResolution;
      uniform float uTime;
      uniform vec2 uRot;
      uniform float uSmoothK;
      uniform vec3 uBg;
      uniform vec3 uBaseCol;
      uniform vec3 uAccentCol;

      mat2 rot2(float a) {
        float c = cos(a);
        float s = sin(a);
        return mat2(c, -s, s, c);
      }

      float sdBox(vec3 p, vec3 b) {
        vec3 q = abs(p) - b;
        return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
      }

      float sdSphere(vec3 p, float r) {
        return length(p) - r;
      }

      float sdCylinder(vec3 p, float h, float r) {
        vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h);
        return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
      }

      float smin(float a, float b, float k) {
        float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
        return mix(b, a, h) - k * h * (1.0 - h);
      }

      float smax(float a, float b, float k) {
        return -smin(-a, -b, k);
      }

      float mapScene(vec3 p) {
        float t = uTime;

        // 1. Central architectural cube
        float dCube = sdBox(p, vec3(0.72));

        // 2. Orbiting sphere negotiating union <-> subtraction
        vec3 sp = p - vec3(sin(t * 0.9) * 0.72, cos(t * 0.7) * 0.45, cos(t * 0.9) * 0.72);
        float dSphere = sdSphere(sp, 0.56);
        float wSub = 0.5 + 0.5 * sin(t * 0.65);
        float d12 = mix(smin(dCube, dSphere, uSmoothK), smax(dCube, -dSphere, uSmoothK), wSub);

        // 3. Vertical cylinder negotiating subtraction <-> union
        vec3 cp = p - vec3(cos(t * 0.6) * 0.48, 0.0, sin(t * 0.6) * 0.48);
        float dCyl = sdCylinder(cp, 1.05, 0.34);
        float wCyl = 0.5 + 0.5 * cos(t * 0.55);
        float d123 = mix(smin(d12, dCyl, uSmoothK), smax(d12, -dCyl, uSmoothK), wCyl);

        // 4. Thin architectural slab
        vec3 slp = p - vec3(0.0, sin(t * 0.8) * 0.5, 0.0);
        slp.xz *= rot2(t * 0.4);
        float dSlab = sdBox(slp, vec3(1.15, 0.14, 0.65));

        // 5. Stepped prism
        vec3 prp = p - vec3(-sin(t * 0.5) * 0.6, -0.35, cos(t * 0.5) * 0.6);
        float dPrism = sdBox(prp, vec3(0.38, 0.62, 0.38));

        float dRest = smin(dSlab, dPrism, uSmoothK * 0.8);
        return smin(d123, dRest, uSmoothK * 0.7);
      }

      vec3 calcNormal(vec3 p) {
        vec2 e = vec2(0.002, 0.0);
        return normalize(vec3(
          mapScene(p + e.xyy) - mapScene(p - e.xyy),
          mapScene(p + e.yxy) - mapScene(p - e.yxy),
          mapScene(p + e.yyx) - mapScene(p - e.yyx)
        ));
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
        vec3 ro = vec3(0.0, 0.25, 4.2);
        vec3 rd = normalize(vec3(uv, -1.65));

        ro.yz *= rot2(uRot.y);
        rd.yz *= rot2(uRot.y);
        ro.xz *= rot2(uRot.x);
        rd.xz *= rot2(uRot.x);

        float t = 0.0;
        bool hit = false;
        for (int i = 0; i < 64; i++) {
          vec3 p = ro + rd * t;
          float d = mapScene(p);
          if (d < 0.002) {
            hit = true;
            break;
          }
          if (t > 12.0) break;
          t += d;
        }

        vec3 col = uBg;
        if (hit) {
          vec3 p = ro + rd * t;
          vec3 n = calcNormal(p);
          vec3 lightDir = normalize(vec3(0.65, 0.85, 0.55));
          float diff = max(dot(n, lightDir), 0.0);
          float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
          float fill = 0.45 + 0.55 * n.y;
          vec3 matCol = mix(uBaseCol, uAccentCol, smoothstep(0.1, 0.9, rim * 0.85));
          col = matCol * (0.38 + 0.62 * diff) + uBg * fill * 0.12;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    uniforms: {
      uResolution: { value: new THREE.Vector2(800, 800) },
      uTime: { value: PHASE_OFFSET },
      uRot: { value: new THREE.Vector2(0.45, 0.28) },
      uSmoothK: { value: SMOOTH_K },
      uBg: { value: new THREE.Color() },
      uBaseCol: { value: new THREE.Color() },
      uAccentCol: { value: new THREE.Color() }
    }
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sdfMat));

  function applyPalette() {
    const colors = getActiveColors();
    sdfMat.uniforms.uBg.value.set(colors.bg);
    sdfMat.uniforms.uBaseCol.value.set(colors.accents[0]);
    sdfMat.uniforms.uAccentCol.value.set(colors.accents[1]);
  }
  applyPalette();

  // === INTERACTION ===
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let rotX = 0.45;
  let rotY = 0.28;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.target !== renderer.domElement) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    rotX += (e.clientX - lastX) * 0.008;
    rotY = Math.max(-1.1, Math.min(1.1, rotY + (e.clientY - lastY) * 0.008));
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointerup", () => {
    dragging = false;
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
    const pr = renderer.getPixelRatio();
    sdfMat.uniforms.uResolution.value.set(width * pr, height * pr);
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let lastTime = performance.now();
  let simTime = PHASE_OFFSET;

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTime) / 1000) * (ANIMATION_SPEED / 30);
    lastTime = now;
    simTime += dt;

    if (!dragging) {
      rotX += dt * ORBIT_SPEED * 0.45;
    }

    sdfMat.uniforms.uTime.value = simTime;
    sdfMat.uniforms.uRot.value.set(rotX, rotY);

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
    titleEl.textContent = "5-24 · Raymarched SDF Boolean Negotiation";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js raymarched SDF primitives negotiating union vs subtraction.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Five clean geometric shapes float and orbit slowly inside a bright gallery space. Instead of staying separate, they take turns smoothly melting together and carving neat curved cutouts out of one another. Drag across the screen to look around the sculpture from different angles.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt's geometric solids followed fixed rules and stayed separate. Here, 5 shapes constantly melt into, cut through, and argue with each other live." };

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
