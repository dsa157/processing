/**
 * Sketch 1-16: Constraint Wildcard — Single Unbroken Tantrum
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js single continuous violent 3D line scribbles.
 * Version: 2026.12.24.15.45.16
 */
(() => {
  // --- Parameters (original defaults noted) ---
  const SEED = 27010816; // default: 27010816
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0

  const TOTAL_POINTS = 1400; // default: 1400
  const TANTRUM_PROB = 0.032; // default: 0.032
  const BASE_THICKNESS = 0.036; // default: 0.036

  // 7 Color Palettes: [bg, charcoal, accentGouge]
  const PALETTES = [
    // 1. Charcoal Rage (Adobe Kuler-inspired)
    ["#f2ece1", "#1a1715", "#b8332a"],
    // 2. Conté Crayon
    ["#efe4d2", "#3b231a", "#a34a28"],
    // 3. Midnight Scratch
    ["#0c0d10", "#ebe6dc", "#f26444"],
    // 4. Prussian Ink
    ["#f0eee9", "#13294b", "#c95b36"],
    // 5. Graphite & Ochre
    ["#e8e2d5", "#292929", "#c48f2b"],
    // 6. Grayscale
    ["#e8e8e8", "#1f1f1f", "#5e5e5e"],
    // 7. Pure Black & White
    ["#ffffff", "#000000", "#000000"]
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

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return { bg: INVERT_BG ? p[1] : p[0], ink: INVERT_BG ? p[0] : p[1], accent: p[2] };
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
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.set(0, 0.2, 5.4);

  // Build ONE SINGLE unbroken chaotic Lorenz/Rossler hybrid tantrum ribbon
  function buildTantrumLine(impulseStrength) {
    const pts = [];
    const speeds = [];
    let x = 0.2, y = 0.1, z = 0.0;
    const dt = 0.011;
    let kickX = 0, kickY = 0, kickZ = 0;

    for (let i = 0; i < TOTAL_POINTS; i++) {
      // Lorenz hybrid flow
      const dx = 10.0 * (y - x);
      const dy = x * (26.0 - z) - y;
      const dz = x * y - 2.66 * z;

      if (rng() < TANTRUM_PROB) {
        kickX = (rng() - 0.5) * 45.0 * impulseStrength;
        kickY = (rng() - 0.5) * 45.0 * impulseStrength;
        kickZ = (rng() - 0.5) * 45.0 * impulseStrength;
      }
      kickX *= 0.85; kickY *= 0.85; kickZ *= 0.85;

      x += (dx + kickX) * dt;
      y += (dy + kickY) * dt;
      z += (dz + kickZ) * dt;
      // Softly bound inside frame volume
      x = Math.max(-22, Math.min(22, x));
      y = Math.max(-24, Math.min(24, y));
      z = Math.max(0, Math.min(44, z));

      const spd = Math.sqrt(dx * dx + dy * dy + dz * dz) * 0.01;
      pts.push(new THREE.Vector3(x * 0.088, (z - 22.0) * 0.082, y * 0.072));
      speeds.push(spd);
    }

    // Extrude single unbroken ribbon strip whose width inversely responds to velocity
    const positions = [];
    const uvs = [];
    const indices = [];
    const camUp = new THREE.Vector3(0, 1, 0);
    const tangent = new THREE.Vector3();
    const side = new THREE.Vector3();

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const prev = pts[Math.max(0, i - 1)];
      tangent.subVectors(next, prev).normalize();
      side.crossVectors(tangent, camUp).normalize();
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);

      // Slow = thick furious charcoal gouge; fast = dry thin scratch
      const w = BASE_THICKNESS * (0.45 + 1.45 / (0.6 + speeds[i] * 2.5));
      positions.push(
        p.x - side.x * w, p.y - side.y * w, p.z - side.z * w,
        p.x + side.x * w, p.y + side.y * w, p.z + side.z * w
      );
      const u = i / (pts.length - 1);
      uvs.push(u, 0, u, 1);
      if (i < pts.length - 1) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  const pal = getActivePalette();
  const uniforms = {
    uInk: { value: new THREE.Color(pal.ink) },
    uAccent: { value: new THREE.Color(pal.accent) },
    uProgress: { value: 0.0 }
  };
  const ribbonMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    transparent: true,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uInk;
      uniform vec3 uAccent;
      uniform float uProgress;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        if (vUv.x > uProgress) discard;
        // Dry charcoal paper tooth roughness
        float tooth = hash(vUv * vec2(800.0, 24.0));
        float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
        float alpha = smoothstep(0.0, 0.35, edge + (tooth - 0.5) * 0.45);
        if (alpha < 0.25) discard;
        float tip = smoothstep(uProgress - 0.04, uProgress, vUv.x);
        vec3 col = mix(uInk, uAccent, tip * 0.9);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const mesh = new THREE.Mesh(buildTantrumLine(1.0), ribbonMat);
  scene.add(mesh);

  function applyPalette() {
    const p = getActivePalette();
    scene.background = new THREE.Color(p.bg);
    uniforms.uInk.value.set(p.ink);
    uniforms.uAccent.value.set(p.accent);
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
    ptr.x += (ptr.tx - ptr.x) * 0.07;
    ptr.y += (ptr.ty - ptr.y) * 0.07;

    // Continuously draws out the violent single line and loops gently
    const loop = (t * 0.14) % 1.25;
    uniforms.uProgress.value = Math.min(1.0, 0.35 + loop * 0.85);
    mesh.rotation.y = t * 0.22 + ptr.x * 0.85;
    mesh.rotation.x = Math.sin(t * 0.15) * 0.25 - ptr.y * 0.45;

    renderer.render(scene, camera);
    frameCount++;
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) stopped = true;
  }
  requestAnimationFrame(animate);
  // === INFO OVERLAY (toggled with I) ===
  (function setupInfoOverlay() {
    const meta = {"id":"1-16","title":"Constraint Wildcard: Single Unbroken Tantrum","prompt":"Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js single continuous violent 3D line scribbles.","description":"One single unbroken black line whips around in 3D like a messy, furious charcoal scribble. It grows thick and heavy when it slows down, then turns thin and scratchy when it darts fast, while the camera drifts around the tangled knot. Move your pointer or click to give the scribble a fresh jolt of energy.","lewittNote":"Sol LeWitt kept his feelings out of his art and wrote calm rules anyone could follow. An angry, messy scribble full of emotion is the exact opposite."};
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
