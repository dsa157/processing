/**
 * Sketch 1-3: Impasto Oil Slap Palimpsest
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js thick impasto brush-stroke accumulation shader.
 * Version: 2026.12.24.15.45.03
 */
(() => {
  // --- Parameters (original defaults noted) ---
  const SEED = 2701083; // default: 2701083
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0

  const BRUSH_RADIUS = 0.085; // default: 0.085
  const RIDGE_HEIGHT = 0.34; // default: 0.34
  const NORMAL_STRENGTH = 6.5; // default: 6.5
  const GLOSS_POWER = 32.0; // default: 32.0

  // 7 Color Palettes: [canvasBase, pigmentA, pigmentB, pigmentC, pigmentHighlight]
  const PALETTES = [
    // 1. Oil Atelier (Adobe Kuler-inspired)
    ["#e6dfd1", "#1d3557", "#c1442e", "#d9a036", "#f4ebd0"],
    // 2. Van Gogh Dusk
    ["#d8d5c9", "#172a4f", "#3a6ea5", "#e0a938", "#f7e5b0"],
    // 3. Cadmium Garden
    ["#e8e2d5", "#2d4c3b", "#8a9b3f", "#d14d36", "#f5cb5c"],
    // 4. Raw Umber Studio
    ["#dfd4c3", "#3b2820", "#8c5230", "#c98b5b", "#f0e3cf"],
    // 5. Fauvist Clash
    ["#ebe4dc", "#5f1f55", "#d93d66", "#2a8c82", "#f2b84b"],
    // 6. Grayscale
    ["#e0e0e0", "#1c1c1c", "#525252", "#8e8e8e", "#f2f2f2"],
    // 7. Pure Black & White
    ["#ffffff", "#000000", "#000000", "#ffffff", "#000000"]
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
    return {
      bg: INVERT_BG ? p[1] : p[0],
      c0: p[1],
      c1: p[2],
      c2: p[3],
      c3: INVERT_BG ? p[0] : p[4]
    };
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

  const rtOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: false,
    stencilBuffer: false
  };
  const FBO_RES = 512;
  let rtA = new THREE.WebGLRenderTarget(FBO_RES, FBO_RES, rtOpts);
  let rtB = new THREE.WebGLRenderTarget(FBO_RES, FBO_RES, rtOpts);

  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const fboCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const pal = getActivePalette();
  const simScene = new THREE.Scene();
  const simUniforms = {
    uPrev: { value: rtA.texture },
    uBrushPos: { value: new THREE.Vector2(0.5, 0.5) },
    uBrushDir: { value: new THREE.Vector2(1.0, 0.0) },
    uBrushColor: { value: new THREE.Color(pal.c1) },
    uBrushRadius: { value: BRUSH_RADIUS },
    uRidgeHeight: { value: RIDGE_HEIGHT },
    uActive: { value: 1.0 },
    uTime: { value: 0.0 },
    uInit: { value: 1.0 },
    uBgCol: { value: new THREE.Color(pal.bg) }
  };

  const simMat = new THREE.ShaderMaterial({
    uniforms: simUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uPrev;
      uniform vec2 uBrushPos;
      uniform vec2 uBrushDir;
      uniform vec3 uBrushColor;
      uniform float uBrushRadius;
      uniform float uRidgeHeight;
      uniform float uActive;
      uniform float uTime;
      uniform float uInit;
      uniform vec3 uBgCol;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        if (uInit > 0.5) {
          float linen = sin(vUv.x * 380.0) * sin(vUv.y * 380.0) * 0.03;
          vec3 base = uBgCol + linen;
          gl_FragColor = vec4(clamp(base, 0.0, 1.0), 0.12 + hash(vUv * 50.0) * 0.04);
          return;
        }

        vec4 prev = texture2D(uPrev, vUv);
        vec3 col = prev.rgb;
        float h = prev.a;

        if (uActive > 0.5) {
          vec2 d = vUv - uBrushPos;
          vec2 dir = normalize(uBrushDir + vec2(0.0001));
          vec2 perp = vec2(-dir.y, dir.x);
          float along = dot(d, dir);
          float across = dot(d, perp);

          // Rectangular palette-knife slap shape with bristle striations
          float knifeLen = uBrushRadius * 1.45;
          float knifeWid = uBrushRadius * 0.72;
          float maskA = smoothstep(knifeLen, knifeLen * 0.25, abs(along));
          float maskB = smoothstep(knifeWid, knifeWid * 0.2, abs(across));
          float mask = maskA * maskB;

          if (mask > 0.001) {
            float bristles = 0.55 + 0.45 * sin(across * 210.0 + sin(along * 40.0 + uTime) * 1.2);
            float ridgeEdge = smoothstep(0.55, 0.95, abs(across / knifeWid)) * 0.55;
            float scrape = smoothstep(0.1, 0.85, abs(along / knifeLen)) * 0.12;
            float thick = mask * (bristles * 0.75 + ridgeEdge);

            // Wet-on-wet subtractive-ish pigment mix
            vec3 multMix = col * uBrushColor * 1.35;
            vec3 wetCol = mix(multMix, uBrushColor, clamp(0.45 + thick * 0.45, 0.0, 0.92));
            col = mix(col, wetCol, mask * 0.72);
            h = clamp(h + thick * uRidgeHeight - scrape * mask, 0.04, 1.0);
          }
        }
        gl_FragColor = vec4(col, h);
      }
    `
  });
  simScene.add(new THREE.Mesh(quadGeo, simMat));

  const displayScene = new THREE.Scene();
  const displayUniforms = {
    uTex: { value: rtA.texture },
    uTexel: { value: new THREE.Vector2(1.0 / FBO_RES, 1.0 / FBO_RES) },
    uLightDir: { value: new THREE.Vector3(0.65, 0.55, 0.52).normalize() },
    uNormalStr: { value: NORMAL_STRENGTH },
    uGlossPow: { value: GLOSS_POWER },
    uTime: { value: 0.0 }
  };
  const displayMat = new THREE.ShaderMaterial({
    uniforms: displayUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTex;
      uniform vec2 uTexel;
      uniform vec3 uLightDir;
      uniform float uNormalStr;
      uniform float uGlossPow;
      varying vec2 vUv;

      void main() {
        vec4 c = texture2D(uTex, vUv);
        float hL = texture2D(uTex, vUv - vec2(uTexel.x, 0.0)).a;
        float hR = texture2D(uTex, vUv + vec2(uTexel.x, 0.0)).a;
        float hD = texture2D(uTex, vUv - vec2(0.0, uTexel.y)).a;
        float hU = texture2D(uTex, vUv + vec2(0.0, uTexel.y)).a;

        vec3 N = normalize(vec3((hL - hR) * uNormalStr, (hD - hU) * uNormalStr, 1.0));
        vec3 L = normalize(uLightDir);
        vec3 V = vec3(0.0, 0.0, 1.0);
        vec3 H = normalize(L + V);

        float diff = max(dot(N, L), 0.0);
        float ao = mix(0.68, 1.08, c.a);
        float spec = pow(max(dot(N, H), 0.0), uGlossPow) * (0.35 + c.a * 0.9);
        float rimValley = smoothstep(0.0, 0.14, length(vec2(hL - hR, hD - hU))) * 0.12;

        vec3 lit = c.rgb * (0.58 + diff * 0.62) * ao + vec3(1.0, 0.97, 0.9) * spec * 0.55 - rimValley;
        gl_FragColor = vec4(clamp(lit, 0.0, 1.0), 1.0);
      }
    `
  });
  displayScene.add(new THREE.Mesh(quadGeo, displayMat));

  function clearCanvasToBg() {
    const p = getActivePalette();
    simUniforms.uBgCol.value.set(p.bg);
    simUniforms.uInit.value = 1.0;
    renderer.setRenderTarget(rtA);
    renderer.render(simScene, fboCamera);
    renderer.setRenderTarget(rtB);
    renderer.render(simScene, fboCamera);
    renderer.setRenderTarget(null);
    simUniforms.uInit.value = 0.0;
  }
  clearCanvasToBg();

  function resize() {
    const { w, h } = computeCanvasSize();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  const pointer = { down: false, x: 0.5, y: 0.5, px: 0.5, py: 0.5 };
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointer.px = pointer.x;
    pointer.py = pointer.y;
    pointer.x = (e.clientX - rect.left) / rect.width;
    pointer.y = 1.0 - (e.clientY - rect.top) / rect.height;
    displayUniforms.uLightDir.value.set(pointer.x * 1.6 - 0.8, pointer.y * 1.6 - 0.8, 0.55).normalize();
  });
  renderer.domElement.addEventListener("pointerdown", () => { pointer.down = true; });
  window.addEventListener("pointerup", () => { pointer.down = false; });

  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  });

  // Seed initial slap strokes so frame 1 is already rich and tactile
  const phaseA = rng() * Math.PI * 2;
  const phaseB = rng() * Math.PI * 2;
  function slapStroke(u, v, dx, dy, colorHex, radius) {
    simUniforms.uPrev.value = rtA.texture;
    simUniforms.uBrushPos.value.set(u, v);
    simUniforms.uBrushDir.value.set(dx, dy);
    simUniforms.uBrushColor.value.set(colorHex);
    simUniforms.uBrushRadius.value = radius;
    simUniforms.uActive.value = 1.0;
    renderer.setRenderTarget(rtB);
    renderer.render(simScene, fboCamera);
    const tmp = rtA; rtA = rtB; rtB = tmp;
  }

  for (let i = 0; i < 18; i++) {
    const p = getActivePalette();
    const cols = [p.c0, p.c1, p.c2, p.c3];
    const ang = rng() * Math.PI * 2;
    slapStroke(0.18 + rng() * 0.64, 0.18 + rng() * 0.64, Math.cos(ang), Math.sin(ang), cols[i % cols.length], 0.09 + rng() * 0.06);
  }

  let frameCount = 0;
  let stopped = false;
  let prevAx = 0.5;
  let prevAy = 0.5;
  const startTime = performance.now();

  function animate(now) {
    if (stopped) return;
    requestAnimationFrame(animate);
    const t = ((now - startTime) * 0.001) * (ANIMATION_SPEED / 30);
    const p = getActivePalette();
    const cols = [p.c0, p.c1, p.c2, p.c3];

    if (pointer.down) {
      const dx = pointer.x - pointer.px;
      const dy = pointer.y - pointer.py;
      const cIdx = Math.floor(t * 1.4) % cols.length;
      slapStroke(pointer.x, pointer.y, dx || 0.1, dy || 0.1, cols[cIdx], BRUSH_RADIUS * 1.15);
    } else if (frameCount % 2 === 0) {
      // Autonomous Lissajous palette-knife slaps
      const ax = 0.5 + 0.36 * Math.sin(t * 0.72 + phaseA) * Math.cos(t * 0.23);
      const ay = 0.5 + 0.36 * Math.sin(t * 0.96 + phaseB) * Math.cos(t * 0.19);
      const dx = ax - prevAx;
      const dy = ay - prevAy;
      prevAx = ax; prevAy = ay;
      const cIdx = Math.floor(t * 0.9 + Math.sin(t * 0.4) * 2.0 + 10) % cols.length;
      const rad = BRUSH_RADIUS * (0.65 + 0.6 * (Math.sin(t * 1.7) * 0.5 + 0.5));
      slapStroke(ax, ay, dx || 1.0, dy || 0.0, cols[cIdx], rad);
    }

    simUniforms.uTime.value = t;
    displayUniforms.uTex.value = rtA.texture;
    displayUniforms.uTime.value = t;
    renderer.setRenderTarget(null);
    renderer.render(displayScene, fboCamera);

    frameCount++;
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) stopped = true;
  }
  requestAnimationFrame(animate);
  // === INFO OVERLAY (toggled with I) ===
  (function setupInfoOverlay() {
    const meta = {"id":"1-3","title":"Impasto Oil Slap Palimpsest","prompt":"Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js thick impasto brush-stroke accumulation shader.","description":"Thick strokes of colorful oil paint keep piling on top of each other like a heavily layered canvas lit from the side. Autonomous swoops smear new ridges and valleys over old ones without ever wiping the screen clean. Move or drag your pointer to slap down your own thick strokes and blend the wet colors.","lewittNote":"Sol LeWitt used flat, even paint inside neat lines so you couldn't see the artist's hand. Thick, sloppy globs of oil paint are messy and all about personal flair."};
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
