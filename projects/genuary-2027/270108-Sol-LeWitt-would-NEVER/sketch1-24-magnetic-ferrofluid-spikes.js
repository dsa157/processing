/**
 * Sketch 1-24: Magnetic Ferrofluid Spikes
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js interactive glossy ferrofluid sculpture.
 * Version: 2026.12.24.15.45.24
 */
(() => {
  // --- Parameters (original defaults noted) ---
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

  const SPIKE_HEIGHT = 0.72; // default: 0.72
  const SPIKE_SHARPNESS = 3.6; // default: 3.6

  // 7 Color Palettes: [bg, fluidBase, softboxA, softboxB]
  const PALETTES = [
    // 1. Obsidian Mercury (Adobe Kuler-inspired)
    ["#0c0d10", "#0b0c10", "#f0f5ff", "#7fa8d9"],
    // 2. Molten Gold Fluid
    ["#0c0a07", "#140e08", "#ffe49e", "#d97a2b"],
    // 3. Chrome Crimson
    ["#0b0709", "#120a0d", "#ffcad4", "#e83f6f"],
    // 4. Liquid Emerald
    ["#060d0b", "#081410", "#c9ffe8", "#2ec4b6"],
    // 5. Cobalt Ferro
    ["#070912", "#090d1a", "#dbe9ff", "#5b7cfa"],
    // 6. Grayscale
    ["#0f0f0f", "#121212", "#ffffff", "#999999"],
    // 7. Pure Black & White
    ["#000000", "#000000", "#ffffff", "#ffffff"]
  ];

  function createRng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = createRng(SEED);
  const seedShift = rng() * 10.0;

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return { bg: INVERT_BG ? p[2] : p[0], base: p[1], softA: p[2], softB: p[3] };
  }

  function computeCanvasSize() {
    const isMobile =
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true";
    if (isMobile) return { w: 480, h: 800 };
    return {
      w: Math.floor(Math.min(MAX_WIDTH, Math.max(200, window.innerWidth - PADDING * 2))),
      h: Math.floor(Math.min(MAX_HEIGHT, Math.max(200, window.innerHeight - PADDING * 2)))
    };
  }

  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    while (container.firstChild) container.removeChild(container.firstChild);
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
  camera.position.set(0, 1.35, 3.85);
  camera.lookAt(0, 0, 0);

  const pal = getActivePalette();
  const uniforms = {
    uTime: { value: 0 },
    uSeed: { value: seedShift },
    uMagPos: { value: new THREE.Vector3(0.0, 0.4, 0.9) },
    uBase: { value: new THREE.Color(pal.base) },
    uSoftA: { value: new THREE.Color(pal.softA) },
    uSoftB: { value: new THREE.Color(pal.softB) }
  };

  const geo = new THREE.SphereGeometry(1.05, 112, 96);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uSeed;
      uniform vec3 uMagPos;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying float vSpike;

      float spikeField(vec3 dir, float t) {
        vec3 mDir = normalize(uMagPos);
        float align = max(dot(dir, mDir), 0.0);
        // Rosensweig magnetic spike harmonics
        float s1 = abs(sin(dir.x * 9.0 + t * 1.4 + uSeed) * cos(dir.y * 9.0 - t * 1.1) * sin(dir.z * 9.0 + t * 0.9));
        float s2 = abs(sin(dot(dir, vec3(7.0, -5.0, 6.0)) + t * 1.9));
        float pulse = 0.72 + 0.28 * pow(max(sin(t * 2.1), 0.0), 3.0);
        float field = pow(max(s1 * 0.7 + s2 * 0.35, 0.0), ${SPIKE_SHARPNESS.toFixed(1)}) * (0.55 + align * 1.45) * pulse;
        return field;
      }

      void main() {
        vec3 dir = normalize(position);
        float sp = spikeField(dir, uTime);
        float disp = sp * ${SPIKE_HEIGHT.toFixed(2)};
        vec3 p = position + normal * disp;
        vSpike = sp;

        // Tangent normal perturbation for crisp liquid softbox reflections
        float eps = 0.05;
        float sx = spikeField(normalize(dir + vec3(eps, 0.0, 0.0)), uTime);
        float sy = spikeField(normalize(dir + vec3(0.0, eps, 0.0)), uTime);
        vec3 nPerturb = normalize(normal - vec3(sx - sp, sy - sp, 0.0) * 14.0);

        vec4 wp = modelMatrix * vec4(p, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * nPerturb);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uBase;
      uniform vec3 uSoftA;
      uniform vec3 uSoftB;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying float vSpike;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        vec3 R = reflect(-V, N);

        float stripA = smoothstep(0.65, 0.94, dot(R, normalize(vec3(0.65, 0.75, 0.35))));
        float stripB = smoothstep(0.55, 0.92, dot(R, normalize(vec3(-0.7, 0.4, 0.55))));
        float fres = pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 3.2);
        float crest = smoothstep(0.18, 0.68, vSpike);

        vec3 col = uBase + uSoftA * (stripA * 1.15 + fres * 0.48) + uSoftB * (stripB * 0.65 + crest * 0.25);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });
  const blob = new THREE.Mesh(geo, mat);
  scene.add(blob);

  function applyPalette() {
    const p = getActivePalette();
    scene.background = new THREE.Color(p.bg);
    uniforms.uBase.value.set(p.base);
    uniforms.uSoftA.value.set(p.softA);
    uniforms.uSoftB.value.set(p.softB);
  }
  applyPalette();

  function resize() {
    const { w, h } = computeCanvasSize();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    ptr.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.ty = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  });
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  let frameCount = 0;
  let stopped = false;
  const startTime = performance.now();

  function animate(now) {
    if (stopped) return;
    requestAnimationFrame(animate);
    const t = ((now - startTime) * 0.001) * (ANIMATION_SPEED / 30);
    ptr.x += (ptr.tx - ptr.x) * 0.09;
    ptr.y += (ptr.ty - ptr.y) * 0.09;
    uniforms.uTime.value = t;
    uniforms.uMagPos.value.set(ptr.x * 1.4, ptr.y * 1.2 + 0.25, 0.9);
    blob.rotation.y = t * 0.28 + ptr.x * 0.5;
    blob.rotation.x = Math.sin(t * 0.2) * 0.2 - ptr.y * 0.35;
    renderer.render(scene, camera);

    frameCount++;
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) stopped = true;
  }
  requestAnimationFrame(animate);
  // === INFO OVERLAY (toggled with I) ===
  (function setupInfoOverlay() {
    const meta = {"id":"1-24","title":"Magnetic Ferrofluid Spikes","prompt":"Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js interactive glossy ferrofluid sculpture.","description":"A glossy pool of dark liquid metal bubbles and pulls up sharp black spikes that catch bright reflections. Invisible magnets drift around to make the spikes snap, sway, and settle back into the pool. Move your pointer across the surface to attract the spikes, or click to trigger a stronger pulse.","lewittNote":"Sol LeWitt liked flat, plain surfaces and clear rules you could see right away. Glossy black spikes snapping around like magic are all about flashy shock value."};
    container.style.position = "relative";

    const existingBtn = document.getElementById("cc-info-btn");
    if (existingBtn) existingBtn.remove();
    const existingOverlay = document.getElementById("cc-info-overlay");
    if (existingOverlay) existingOverlay.remove();

    const btn = document.createElement("button");
    btn.id = "cc-info-btn";
    btn.type = "button";
    btn.textContent = "I · Info";
    btn.style.cssText = [
      "position:absolute",
      "top:12px",
      "left:12px",
      "z-index:20",
      "padding:5px 10px",
      "font:12px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif",
      "letter-spacing:0.04em",
      "color:rgba(255,255,255,0.88)",
      "background:rgba(15,15,20,0.58)",
      "border:1px solid rgba(255,255,255,0.22)",
      "border-radius:6px",
      "backdrop-filter:blur(6px)",
      "-webkit-backdrop-filter:blur(6px)",
      "cursor:pointer",
      "user-select:none",
    ].join(";");

    const overlay = document.createElement("div");
    overlay.id = "cc-info-overlay";
    overlay.style.cssText = [
      "display:none",
      "position:absolute",
      "top:44px",
      "left:12px",
      "z-index:21",
      "max-width:340px",
      "padding:14px 16px",
      "font:12.5px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif",
      "color:rgba(255,255,255,0.92)",
      "background:rgba(12,12,16,0.84)",
      "border:1px solid rgba(255,255,255,0.2)",
      "border-radius:10px",
      "backdrop-filter:blur(10px)",
      "-webkit-backdrop-filter:blur(10px)",
      "box-shadow:0 10px 30px rgba(0,0,0,0.45)",
      "box-sizing:border-box",
    ].join(";");

    const heading = document.createElement("div");
    heading.style.cssText = "font-size:14px;font-weight:600;margin-bottom:6px;color:#fff;";
    heading.textContent = meta.id + " · " + meta.title;

    const promptEl = document.createElement("div");
    promptEl.style.cssText = "font-size:11.5px;font-style:italic;color:rgba(255,255,255,0.72);margin-bottom:8px;";
    promptEl.textContent = "Prompt: " + meta.prompt;

    const descEl = document.createElement("div");
    descEl.style.cssText = "font-size:12px;line-height:1.5;color:rgba(255,255,255,0.88);margin-bottom:10px;";
    descEl.textContent = meta.description;

    const lewittEl = document.createElement("div");
    lewittEl.style.cssText = "font-size:11.5px;line-height:1.45;color:rgba(255,255,255,0.82);margin-bottom:10px;padding:7px 9px;background:rgba(242,193,78,0.08);border-left:2px solid rgba(242,193,78,0.65);border-radius:0 4px 4px 0;";
    const lewittLabel = document.createElement("span");
    lewittLabel.style.cssText = "font-weight:600;color:#f2c14e;";
    lewittLabel.textContent = "Why Sol LeWitt would never: ";
    lewittEl.appendChild(lewittLabel);
    lewittEl.appendChild(document.createTextNode(meta.lewittNote));

    const footerEl = document.createElement("div");
    footerEl.style.cssText = "font-size:11px;color:rgba(255,255,255,0.58);border-top:1px solid rgba(255,255,255,0.12);padding-top:8px;";
    footerEl.textContent = "Press I to close · Click canvas to cycle palette";

    overlay.appendChild(heading);
    overlay.appendChild(promptEl);
    overlay.appendChild(descEl);
    overlay.appendChild(lewittEl);
    overlay.appendChild(footerEl);

    function toggleOverlay() {
      const visible = overlay.style.display !== "none";
      overlay.style.display = visible ? "none" : "block";
    }

    function stopEvt(e) {
      e.stopPropagation();
    }

    btn.addEventListener("pointerdown", stopEvt);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleOverlay();
    });

    overlay.addEventListener("pointerdown", stopEvt);
    overlay.addEventListener("click", stopEvt);

    if (window.__ccInfoKeyHandler) {
      window.removeEventListener("keydown", window.__ccInfoKeyHandler);
    }
    window.__ccInfoKeyHandler = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "i" || e.key === "I") {
        toggleOverlay();
      }
    };
    window.addEventListener("keydown", window.__ccInfoKeyHandler);

    container.appendChild(btn);
    container.appendChild(overlay);
  })();

})();
