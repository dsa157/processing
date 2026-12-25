/**
 * Sketch 1-21: Constraint Wildcard — Asymmetrical Red Dot
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js extreme negative space single glowing red dot.
 * Version: 2026.12.24.15.45.21
 */
(() => {
  // --- Parameters (original defaults noted) ---
  const SEED = 27010821; // default: 27010821
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0

  const DOT_RADIUS = 0.14; // default: 0.14
  const SHYNESS = 1.15; // default: 1.15

  // 7 Color Palettes: [charcoalVoid, dotColor]
  const PALETTES = [
    // 1. Crimson Void (Adobe Kuler-inspired)
    ["#0c0c0e", "#e62e2d"],
    // 2. Vermilion Ash
    ["#121010", "#ff4a2e"],
    // 3. Signal Amber
    ["#0e0f12", "#f59e0b"],
    // 4. Cerise Shadow
    ["#0d090e", "#ff2e6e"],
    // 5. Bone & Blood
    ["#141210", "#c91f28"],
    // 6. Grayscale
    ["#0e0e0e", "#e6e6e6"],
    // 7. Pure Black & White
    ["#000000", "#ffffff"]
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
  const breathOffset = rng() * 6.28;

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return { bg: INVERT_BG ? p[1] : p[0], dot: INVERT_BG ? p[0] : p[1] };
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
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
  camera.position.set(0, 0, 5.0);

  const pal = getActivePalette();
  const uniforms = {
    uTime: { value: 0 },
    uDotPos: { value: new THREE.Vector2(0.32, 0.34) },
    uBg: { value: new THREE.Color(pal.bg) },
    uDot: { value: new THREE.Color(pal.dot) },
    uRadius: { value: DOT_RADIUS }
  };

  scene.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(6.0, 6.0),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec2 uDotPos;
          uniform vec3 uBg;
          uniform vec3 uDot;
          uniform float uRadius;
          varying vec2 vUv;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          void main() {
            // Subtle undulating charcoal horizon terrain grain
            float horizon = smoothstep(0.0, 0.65, 1.0 - vUv.y) * 0.08;
            float grain = (hash(vUv * 500.0) - 0.5) * 0.025;
            float undulate = sin(vUv.x * 4.0 + uTime * 0.25) * 0.02;
            vec3 ground = uBg + vec3(horizon + undulate * 0.2 + grain);

            float d = length(vUv - uDotPos);
            float breath = 1.0 + sin(uTime * 1.6 + ${breathOffset.toFixed(2)}) * 0.08;
            float r = uRadius * 0.22 * breath;

            float core = smoothstep(r * 1.15, r * 0.65, d);
            float halo = exp(-d * d * 24.0) * 0.52 * breath;
            float bloom = exp(-d * 4.2) * 0.16;

            // Long dramatic psychological shadow sweeping away from dot
            vec2 sh = (vUv - uDotPos);
            float shadow = smoothstep(0.04, 0.35, dot(sh, normalize(vec2(1.0, -0.35)))) * exp(-abs(dot(sh, normalize(vec2(0.35, 1.0)))) * 18.0) * 0.35;

            vec3 col = ground * (1.0 - shadow) + uDot * (core * 1.1 + halo + bloom);
            gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
          }
        `
      })
    )
  );

  function applyPalette() {
    const p = getActivePalette();
    scene.background = new THREE.Color(p.bg);
    uniforms.uBg.value.set(p.bg);
    uniforms.uDot.value.set(p.dot);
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

  const ptr = { x: 0.7, y: 0.7 };
  const dot = { x: 0.32, y: 0.34, vx: 0, vy: 0 };

  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    ptr.x = (e.clientX - rect.left) / rect.width;
    ptr.y = 1.0 - (e.clientY - rect.top) / rect.height;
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
    uniforms.uTime.value = t;

    // Rule-of-thirds home anchor with nervous hesitant flee from pointer
    const homeX = 0.33 + Math.sin(t * 0.42) * 0.03;
    const homeY = 0.33 + Math.cos(t * 0.37) * 0.03;
    const dx = dot.x - ptr.x;
    const dy = dot.y - ptr.y;
    const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;
    let fx = (homeX - dot.x) * 0.04;
    let fy = (homeY - dot.y) * 0.04;
    if (dist < 0.28) {
      const flee = (0.28 - dist) * 0.045 * SHYNESS;
      fx += (dx / dist) * flee;
      fy += (dy / dist) * flee;
    }
    dot.vx = (dot.vx + fx) * 0.88;
    dot.vy = (dot.vy + fy) * 0.88;
    dot.x = Math.max(0.12, Math.min(0.88, dot.x + dot.vx));
    dot.y = Math.max(0.12, Math.min(0.88, dot.y + dot.vy));
    uniforms.uDotPos.value.set(dot.x, dot.y);

    renderer.render(scene, camera);
    frameCount++;
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) stopped = true;
  }
  requestAnimationFrame(animate);
  // === INFO OVERLAY (toggled with I) ===
  (function setupInfoOverlay() {
    const meta = {"id":"1-21","title":"Constraint Wildcard: Asymmetrical Red Dot","prompt":"Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js extreme negative space single glowing red dot.","description":"A single tiny red glowing dot floats over a dark, gently rolling landscape filled with empty space. It softly pulses and casts a long shadow across the floor as it drifts slowly through the dark. Move your pointer near the dot to make it shyly drift away, or click to stir it up.","lewittNote":"Sol LeWitt filled spaces evenly with simple patterns instead of setting up moody drama. One nervous red dot glowing in the dark is way too theatrical for him."};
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
