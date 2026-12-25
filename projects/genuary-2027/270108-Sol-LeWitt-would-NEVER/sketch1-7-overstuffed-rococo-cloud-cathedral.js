/**
 * Sketch 1-7: Overstuffed Rococo Cloud Cathedral
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js volumetric rococo cloud shader.
 * Version: 2026.12.24.15.45.07
 */
(() => {
  // --- Parameters (original defaults noted) ---
  const SEED = 2701087; // default: 2701087
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0

  const CLOUD_DENSITY = 1.6; // default: 1.6
  const RAY_STEPS = 42; // default: 42
  const DRIFT_SPEED = 0.24; // default: 0.24

  // 7 Color Palettes: [skyTop, skyHorizon, cloudLit, cloudShadow, sunGlow]
  const PALETTES = [
    // 1. Tiepolo Gold (Adobe Kuler-inspired)
    ["#3b5b8c", "#f2b89b", "#fff1d6", "#7a536b", "#ffda85"],
    // 2. Fragonard Blush
    ["#4b6b94", "#f5cad2", "#fff5ee", "#8a607a", "#ffd1b3"],
    // 3. Baroque Storm
    ["#1d2738", "#b36b4c", "#f7cfa0", "#3e374a", "#ffb663"],
    // 4. Opaline Twilight
    ["#233354", "#9884b5", "#f2d8e6", "#42416e", "#f7b29e"],
    // 5. Gilded Dawn
    ["#2e4e63", "#e09f6d", "#fff2cf", "#594d5b", "#ffe08a"],
    // 6. Grayscale
    ["#2e2e2e", "#9a9a9a", "#f2f2f2", "#4a4a4a", "#ffffff"],
    // 7. Pure Black & White
    ["#000000", "#000000", "#ffffff", "#000000", "#ffffff"]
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
  const seedShift = rng() * 50.0;

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      skyTop: INVERT_BG ? p[2] : p[0],
      skyHor: p[1],
      lit: INVERT_BG ? p[0] : p[2],
      shadow: p[3],
      sun: p[4]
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

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const pal = getActivePalette();
  const uniforms = {
    uTime: { value: 0 },
    uSeed: { value: seedShift },
    uRes: { value: new THREE.Vector2(800, 800) },
    uSunDir: { value: new THREE.Vector3(0.42, 0.35, -0.84).normalize() },
    uSkyTop: { value: new THREE.Color(pal.skyTop) },
    uSkyHor: { value: new THREE.Color(pal.skyHor) },
    uCloudLit: { value: new THREE.Color(pal.lit) },
    uCloudShadow: { value: new THREE.Color(pal.shadow) },
    uSunGlow: { value: new THREE.Color(pal.sun) },
    uDensity: { value: CLOUD_DENSITY }
  };

  scene.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `
          void main() {
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uSeed;
          uniform vec2 uRes;
          uniform vec3 uSunDir;
          uniform vec3 uSkyTop;
          uniform vec3 uSkyHor;
          uniform vec3 uCloudLit;
          uniform vec3 uCloudShadow;
          uniform vec3 uSunGlow;
          uniform float uDensity;

          float hash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }

          float noise(vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                  mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                  mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z
            );
          }

          float fbm(vec3 p) {
            float v = 0.0;
            float a = 0.52;
            for (int i = 0; i < 4; i++) {
              v += a * noise(p);
              p = p * 2.02 + vec3(1.7, 9.2, 4.1);
              a *= 0.5;
            }
            return v;
          }

          float mapCloud(vec3 p) {
            vec3 q = p + vec3(uTime * ${DRIFT_SPEED.toFixed(3)}, -uTime * 0.04, uSeed);
            float n = fbm(q * 0.65);
            // Billowing vertical Rococo cathedral stacks
            float bank = smoothstep(0.32, 0.78, n + 0.18 * sin(p.x * 0.55) - abs(p.y - 0.15) * 0.28);
            return bank * uDensity;
          }

          void main() {
            vec2 uv = (gl_FragCoord.xy - 0.5 * uRes.xy) / min(uRes.x, uRes.y);
            vec3 ro = vec3(sin(uTime * 0.08) * 0.5, 0.0, 2.2);
            vec3 rd = normalize(vec3(uv * 1.15, -1.0));

            vec3 sky = mix(uSkyHor, uSkyTop, clamp(rd.y * 1.35 + 0.35, 0.0, 1.0));
            float sunAmt = max(dot(rd, normalize(uSunDir)), 0.0);
            sky += uSunGlow * (pow(max(sunAmt, 0.0), 8.0) * 0.45 + pow(max(sunAmt, 0.0), 64.0) * 0.85);

            // Volumetric front-to-back raymarch
            vec4 sum = vec4(0.0);
            float t = 0.4;
            for (int i = 0; i < ${RAY_STEPS}; i++) {
              if (sum.a > 0.96) break;
              vec3 pos = ro + rd * t;
              float dens = mapCloud(pos);
              if (dens > 0.01) {
                float shadowSample = mapCloud(pos + normalize(uSunDir) * 0.45);
                float lit = clamp(1.0 - shadowSample * 0.85, 0.0, 1.0);
                // Forward scattering (Henyey-Greenstein-like lobe)
                float scatter = pow(max(sunAmt, 0.0), 3.0) * 0.55;
                vec3 cCol = mix(uCloudShadow, uCloudLit, lit);
                cCol += uSunGlow * scatter * (1.0 - dens * 0.35);
                float alpha = clamp(dens * 0.14, 0.0, 0.85);
                sum.rgb += (1.0 - sum.a) * cCol * alpha;
                sum.a += (1.0 - sum.a) * alpha;
              }
              t += 0.17;
            }

            vec3 col = mix(sky, sum.rgb + sky * (1.0 - sum.a), sum.a);
            gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
          }
        `
      })
    )
  );

  function applyPalette() {
    const p = getActivePalette();
    uniforms.uSkyTop.value.set(p.skyTop);
    uniforms.uSkyHor.value.set(p.skyHor);
    uniforms.uCloudLit.value.set(p.lit);
    uniforms.uCloudShadow.value.set(p.shadow);
    uniforms.uSunGlow.value.set(p.sun);
  }

  function resize() {
    const { w, h } = computeCanvasSize();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
    const dpr = renderer.getPixelRatio();
    uniforms.uRes.value.set(w * dpr, h * dpr);
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  const ptr = { x: 0.35, y: 0.3, tx: 0.35, ty: 0.3 };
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
    ptr.x += (ptr.tx - ptr.x) * 0.06;
    ptr.y += (ptr.ty - ptr.y) * 0.06;
    uniforms.uTime.value = t;
    uniforms.uSunDir.value.set(ptr.x * 0.9, ptr.y * 0.65 + 0.25, -0.8).normalize();
    renderer.render(scene, camera);

    frameCount++;
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) stopped = true;
  }
  requestAnimationFrame(animate);
  // === INFO OVERLAY (toggled with I) ===
  (function setupInfoOverlay() {
    const meta = {"id":"1-7","title":"Overstuffed Rococo Cloud Cathedral","prompt":"Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js volumetric rococo cloud shader.","description":"Towering, fluffy sunset clouds drift across a dreamy sky bathed in warm gold and cool twilight colors. Dramatic shafts of sunlight slice diagonally through the layers of clouds as the view gently floats along. Move your pointer to shift the sun angle and light beams, or click for a subtle shift in the sky.","lewittNote":"Sol LeWitt left out pretty scenery and dreamy moods to focus on simple shapes. Fluffy sunset clouds with dramatic sunbeams are way too sweet and over-the-top."};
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
