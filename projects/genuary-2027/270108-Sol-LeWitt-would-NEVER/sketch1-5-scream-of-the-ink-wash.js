/**
 * Sketch 1-5: Scream of the Ink Wash (Fluid Advection)
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js interactive Navier-Stokes ink wash bleeding off-axis.
 * Version: 2026.12.24.15.45.05
 */
(() => {
  // --- Parameters (original defaults noted) ---
  const SEED = 2701085; // default: 2701085
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0

  const FBO_RES = 512; // default: 512
  const FLOW_STRENGTH = 0.0042; // default: 0.0042
  const INK_FADE = 0.994; // default: 0.994
  const BURST_RADIUS = 0.075; // default: 0.075

  // 7 Color Palettes: [paperBg, indigo, vermilion, soot, goldStain]
  const PALETTES = [
    // 1. Sumi-e Rebellion (Adobe Kuler-inspired)
    ["#efe8dc", "#1a2842", "#c13b2b", "#181715", "#b88a44"],
    // 2. Ukiyo-e Storm
    ["#e9e1d2", "#143659", "#d6523c", "#1a2026", "#467a8a"],
    // 3. Bruised Plum
    ["#ede4df", "#3a1e3d", "#a63a50", "#1b141a", "#7f5b82"],
    // 4. Iron Gall & Rust
    ["#e6decf", "#2d302e", "#9c4727", "#141210", "#6b5a45"],
    // 5. Monsoon Jade
    ["#eae6dc", "#13403c", "#cf4f36", "#161a19", "#3f7d6e"],
    // 6. Grayscale
    ["#ececec", "#333333", "#666666", "#111111", "#999999"],
    // 7. Pure Black & White
    ["#ffffff", "#000000", "#000000", "#000000", "#000000"]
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
      paper: INVERT_BG ? p[3] : p[0],
      ink0: INVERT_BG ? p[0] : p[1],
      ink1: p[2],
      ink2: INVERT_BG ? p[4] : p[3],
      ink3: p[4]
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
  let rtA = new THREE.WebGLRenderTarget(FBO_RES, FBO_RES, rtOpts);
  let rtB = new THREE.WebGLRenderTarget(FBO_RES, FBO_RES, rtOpts);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const pal = getActivePalette();
  const advScene = new THREE.Scene();
  const advUniforms = {
    uPrev: { value: rtA.texture },
    uTime: { value: 0 },
    uTexel: { value: new THREE.Vector2(1.0 / FBO_RES, 1.0 / FBO_RES) },
    uPaper: { value: new THREE.Color(pal.paper) },
    uInkCol: { value: new THREE.Color(pal.ink0) },
    uBurstPos: { value: new THREE.Vector2(0.32, 0.58) },
    uBurstRadius: { value: BURST_RADIUS },
    uBurstOn: { value: 0.0 },
    uFlowStr: { value: FLOW_STRENGTH },
    uFade: { value: INK_FADE },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    uPointerVel: { value: new THREE.Vector2(0.0, 0.0) },
    uInit: { value: 1.0 }
  };

  advScene.add(
    new THREE.Mesh(
      quadGeo,
      new THREE.ShaderMaterial({
        uniforms: advUniforms,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uPrev;
          uniform float uTime;
          uniform vec2 uTexel;
          uniform vec3 uPaper;
          uniform vec3 uInkCol;
          uniform vec2 uBurstPos;
          uniform float uBurstRadius;
          uniform float uBurstOn;
          uniform float uFlowStr;
          uniform float uFade;
          uniform vec2 uPointer;
          uniform vec2 uPointerVel;
          uniform float uInit;
          varying vec2 vUv;

          vec2 curl(vec2 p, float t) {
            float n1 = sin(p.y * 9.0 + t * 0.6) * cos(p.x * 7.0 - t * 0.4);
            float n2 = cos(p.x * 11.0 + t * 0.5) * sin(p.y * 8.0 + t * 0.35);
            return vec2(n1, n2);
          }

          void main() {
            if (uInit > 0.5) {
              gl_FragColor = vec4(uPaper, 1.0);
              return;
            }

            // Turbulent curl-field advection mimicking Navier-Stokes ink drift
            vec2 v = curl(vUv, uTime) * uFlowStr;
            // Pointer vorticity swirl
            vec2 pd = vUv - uPointer;
            float pDist = length(pd);
            float swirl = exp(-pDist * pDist * 40.0);
            v += (vec2(-pd.y, pd.x) * 0.008 + uPointerVel * 0.45) * swirl;

            vec2 srcUv = vUv - v;
            vec3 c0 = texture2D(uPrev, srcUv).rgb;
            vec3 c1 = texture2D(uPrev, srcUv + vec2(uTexel.x, 0.0)).rgb;
            vec3 c2 = texture2D(uPrev, srcUv - vec2(uTexel.x, 0.0)).rgb;
            vec3 c3 = texture2D(uPrev, srcUv + vec2(0.0, uTexel.y)).rgb;
            vec3 c4 = texture2D(uPrev, srcUv - vec2(0.0, uTexel.y)).rgb;

            // Subtle bleeding diffusion into paper fibers
            vec3 adv = c0 * 0.68 + (c1 + c2 + c3 + c4) * 0.08;
            adv = mix(uPaper, adv, uFade);

            // Off-axis violent ink injection
            if (uBurstOn > 0.5) {
              float d = length(vUv - uBurstPos);
              float wobble = 0.025 * sin(atan(vUv.y - uBurstPos.y, vUv.x - uBurstPos.x) * 7.0 + uTime * 3.0);
              float splat = smoothstep(uBurstRadius + wobble, uBurstRadius * 0.15, d);
              adv = mix(adv, uInkCol, splat * 0.82);
            }
            gl_FragColor = vec4(clamp(adv, 0.0, 1.0), 1.0);
          }
        `
      })
    )
  );

  // Present buckled deckle-edge paper plane with fiber bump
  const viewScene = new THREE.Scene();
  const viewUniforms = {
    uTex: { value: rtA.texture },
    uTime: { value: 0 },
    uPaper: { value: new THREE.Color(pal.paper) }
  };
  viewScene.add(
    new THREE.Mesh(
      quadGeo,
      new THREE.ShaderMaterial({
        uniforms: viewUniforms,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uTex;
          uniform float uTime;
          uniform vec3 uPaper;
          varying vec2 vUv;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          void main() {
            vec3 ink = texture2D(uTex, vUv).rgb;
            float fiber = (hash(vUv * 420.0) - 0.5) * 0.045;
            float grain = sin(vUv.x * 160.0 + sin(vUv.y * 40.0)) * 0.014;
            float buckle = 1.0 - 0.08 * sin(vUv.x * 7.0 + uTime * 0.2) * cos(vUv.y * 6.0);
            vec3 col = (ink + fiber + grain) * buckle;
            // Subtle warm vignette staining near torn edges
            float edge = smoothstep(0.32, 0.56, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
            col = mix(col, col * 0.86, edge * 0.45);
            gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
          }
        `
      })
    )
  );

  function initPaper() {
    const p = getActivePalette();
    advUniforms.uPaper.value.set(p.paper);
    viewUniforms.uPaper.value.set(p.paper);
    advUniforms.uInit.value = 1.0;
    renderer.setRenderTarget(rtA);
    renderer.render(advScene, orthoCam);
    renderer.setRenderTarget(rtB);
    renderer.render(advScene, orthoCam);
    renderer.setRenderTarget(null);
    advUniforms.uInit.value = 0.0;
  }
  initPaper();

  function injectBurst(u, v, colorHex, rad) {
    advUniforms.uPrev.value = rtA.texture;
    advUniforms.uBurstPos.value.set(u, v);
    advUniforms.uBurstRadius.value = rad;
    advUniforms.uInkCol.value.set(colorHex);
    advUniforms.uBurstOn.value = 1.0;
    renderer.setRenderTarget(rtB);
    renderer.render(advScene, orthoCam);
    const tmp = rtA; rtA = rtB; rtB = tmp;
    advUniforms.uBurstOn.value = 0.0;
  }

  // Initial dramatic off-axis splash
  for (let i = 0; i < 4; i++) {
    const p = getActivePalette();
    const cs = [p.ink0, p.ink1, p.ink2, p.ink3];
    injectBurst(0.2 + rng() * 0.6, 0.2 + rng() * 0.6, cs[i], 0.08 + rng() * 0.07);
  }

  function resize() {
    const { w, h } = computeCanvasSize();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  const ptr = { x: 0.5, y: 0.5, px: 0.5, py: 0.5 };
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    ptr.px = ptr.x;
    ptr.py = ptr.y;
    ptr.x = (e.clientX - rect.left) / rect.width;
    ptr.y = 1.0 - (e.clientY - rect.top) / rect.height;
    advUniforms.uPointer.value.set(ptr.x, ptr.y);
    advUniforms.uPointerVel.value.set((ptr.x - ptr.px) * 1.4, (ptr.y - ptr.py) * 1.4);
  });

  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    const p = getActivePalette();
    advUniforms.uPaper.value.set(p.paper);
    viewUniforms.uPaper.value.set(p.paper);
    injectBurst(ptr.x, ptr.y, p.ink1, 0.11);
  });

  let frameCount = 0;
  let stopped = false;
  let lastBurst = 0;
  const startTime = performance.now();

  function animate(now) {
    if (stopped) return;
    requestAnimationFrame(animate);
    const t = ((now - startTime) * 0.001) * (ANIMATION_SPEED / 30);
    advUniforms.uTime.value = t;
    viewUniforms.uTime.value = t;

    if (t - lastBurst > 1.35) {
      lastBurst = t;
      const p = getActivePalette();
      const cs = [p.ink0, p.ink1, p.ink2, p.ink3];
      const angle = rng() * Math.PI * 2;
      const rad = 0.18 + rng() * 0.28;
      injectBurst(0.5 + Math.cos(angle) * rad, 0.5 + Math.sin(angle) * rad, cs[Math.floor(rng() * cs.length)], BURST_RADIUS * (0.7 + rng() * 0.9));
    } else {
      advUniforms.uPrev.value = rtA.texture;
      advUniforms.uBurstOn.value = 0.0;
      renderer.setRenderTarget(rtB);
      renderer.render(advScene, orthoCam);
      const tmp = rtA; rtA = rtB; rtB = tmp;
    }

    advUniforms.uPointerVel.value.multiplyScalar(0.9);
    viewUniforms.uTex.value = rtA.texture;
    renderer.setRenderTarget(null);
    renderer.render(viewScene, orthoCam);

    frameCount++;
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) stopped = true;
  }
  requestAnimationFrame(animate);
  // === INFO OVERLAY (toggled with I) ===
  (function setupInfoOverlay() {
    const meta = {"id":"1-5","title":"Scream of the Ink Wash (Fluid Advection)","prompt":"Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js interactive Navier-Stokes ink wash bleeding off-axis.","description":"Bursts of dark indigo, red, and soot ink splash across a textured sheet of paper and bleed right off the edges. The ink curls, swirls, and stains the page in wild clouds that never stay inside neat lines. Move your pointer to stir the swirling ink, or click to drop a fresh burst of color.","lewittNote":"Sol LeWitt kept his ink washes neat, even, and strictly inside the lines. Wild splashes of ink bleeding off the page trade his calm order for total chaos."};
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
