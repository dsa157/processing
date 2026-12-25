/**
 * Sketch 3-9: Chaotic Color, Rigid Form
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js rigid modular cube matrix with iridescent oil-slick shader."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === Parameters (with original suggested defaults) ===
  const SEED = 30927; // default: 30927
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0
  const SHOW_GRID = true; // default: true
  const MATRIX_DIM = 5; // default: 5 (5x5x5)
  const CUBE_SIZE = 0.68; // default: 0.68
  const SPACING = 0.96; // default: 0.96

  function createRng(seed) {
    let state = seed >>> 0;
    return function () {
      state += 0x6d2b79f5;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const seedShift = createRng(SEED)() * 10.0;

  const PALETTES = [
    // 1. Oil-Slick Peacock & Violet
    { bg: "#0D0E12", fg: "#F4F4F6", colors: ["#00B4D8", "#7B2CBF", "#FFD166", "#101014"] },
    // 2. Iridescent Emerald
    { bg: "#0C1210", fg: "#EDF7F2", colors: ["#2EC4B6", "#3A86FF", "#FFBE0B", "#0A0F0E"] },
    // 3. Obsidian Opal
    { bg: "#111014", fg: "#F5F2F8", colors: ["#FF4D6D", "#7209B7", "#4CC9F0", "#111014"] },
    // 4. Solar Gasoline
    { bg: "#15120E", fg: "#FAF3E0", colors: ["#F72585", "#4361EE", "#FEE440", "#12100C"] },
    // 5. White Gallery Oil
    { bg: "#F2F1EE", fg: "#161618", colors: ["#00B4D8", "#7B2CBF", "#FFD166", "#18181A"] },
    // 6. Grayscale
    { bg: "#1C1C1C", fg: "#E8E8E8", colors: ["#444444", "#888888", "#CCCCCC", "#111111"] },
    // 7. Pure Black & White
    { bg: "#000000", fg: "#FFFFFF", colors: ["#FFFFFF", "#000000", "#FFFFFF", "#000000"] }
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return { bg: INVERT_BG ? pal.fg : pal.bg, fg: INVERT_BG ? pal.bg : pal.fg, colors: pal.colors };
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
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(6.4, 5.2, 7.6);
  camera.lookAt(0, 0, 0);

  const uniforms = {
    uTime: { value: 0 },
    uSeed: { value: seedShift },
    uColA: { value: new THREE.Color() },
    uColB: { value: new THREE.Color() },
    uColC: { value: new THREE.Color() },
    uDark: { value: new THREE.Color() }
  };

  const oilMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSeed;
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform vec3 uColC;
      uniform vec3 uDark;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - ndv, 2.2);

        // Domain-warped fluid coordinates across rigid faces
        vec2 q = vWorldPos.xy * 0.65 + vWorldPos.zy * 0.45 + uSeed;
        float warp = fbm(q + fbm(q * 1.6 + uTime * 0.25) - uTime * 0.18);
        float film = fract(warp * 2.2 + fresnel * 1.5 + uTime * 0.12);

        vec3 col = mix(uColA, uColB, smoothstep(0.0, 0.5, film));
        col = mix(col, uColC, smoothstep(0.45, 0.85, film));
        col = mix(uDark, col, 0.35 + 0.65 * fresnel + 0.35 * sin(warp * 12.56));

        vec3 L = normalize(vec3(0.7, 0.9, 0.5));
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 48.0);
        col += vec3(1.0) * spec * 0.85;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const group = new THREE.Group();
  scene.add(group);
  const cubeGeo = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
  const edgeGeo = new THREE.EdgesGeometry(cubeGeo);
  const edgeMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.28 });

  const half = (MATRIX_DIM - 1) * 0.5;
  for (let x = 0; x < MATRIX_DIM; x++) {
    for (let y = 0; y < MATRIX_DIM; y++) {
      for (let z = 0; z < MATRIX_DIM; z++) {
        const mesh = new THREE.Mesh(cubeGeo, oilMat);
        mesh.position.set((x - half) * SPACING, (y - half) * SPACING, (z - half) * SPACING);
        if (SHOW_GRID) {
          mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
        }
        group.add(mesh);
      }
    }
  }

  function applyPalette() {
    const active = getActiveColors();
    scene.background = new THREE.Color(active.bg);
    uniforms.uColA.value.set(active.colors[0]);
    uniforms.uColB.value.set(active.colors[1]);
    uniforms.uColC.value.set(active.colors[2]);
    uniforms.uDark.value.set(active.colors[3]);
    edgeMat.color.set(active.fg);
  }
  applyPalette();

  function getTargetSize() {
    const isMobile =
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true";
    if (isMobile) return { w: 480, h: 800 };
    return {
      w: Math.min(MAX_WIDTH, Math.max(200, window.innerWidth - PADDING * 2)),
      h: Math.min(MAX_HEIGHT, Math.max(200, window.innerHeight - PADDING * 2))
    };
  }
  function resize() {
    const s = getTargetSize();
    renderer.setSize(s.w, s.h, true);
    camera.aspect = s.w / s.h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  let ptrX = 0;
  let ptrY = 0;
  window.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ptrX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    ptrY = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
  });
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  let mediaRecorder = null;
  if (RECORD_VIDEO && renderer.domElement.captureStream && window.MediaRecorder) {
    try {
      mediaRecorder = new MediaRecorder(renderer.domElement.captureStream(ANIMATION_SPEED), { mimeType: "video/webm" });
      mediaRecorder.start();
    } catch (_err) {
      mediaRecorder = null;
    }
  }

  let frameCount = 0;
  const clock = new THREE.Clock();
  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) {
      if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
      return;
    }
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    uniforms.uTime.value = t;
    group.rotation.y = t * 0.24 + ptrX * 0.7;
    group.rotation.x = Math.sin(t * 0.16) * 0.22 + ptrY * 0.4;
    renderer.render(scene, camera);
    frameCount++;
  }
  animate();

  // === INFO OVERLAY (toggled with I) ===
  (function initInfoOverlay() {
    const host = (typeof container !== "undefined" && container) ? container : (document.getElementById("canvas-container") || document.body);
    if (host.style) host.style.position = "relative";

    const prevBtn = document.getElementById("cc-info-btn");
    if (prevBtn) prevBtn.remove();
    const prevOverlay = document.getElementById("cc-info-overlay");
    if (prevOverlay) prevOverlay.remove();

    const btn = document.createElement("button");
    btn.id = "cc-info-btn";
    btn.type = "button";
    btn.textContent = "I · Info";
    btn.setAttribute("aria-expanded", "false");
    btn.style.cssText = [
      "position:absolute",
      "top:12px",
      "left:12px",
      "z-index:20",
      "padding:5px 10px",
      "font:600 11px/1.2 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      "letter-spacing:0.04em",
      "color:rgba(245,245,245,0.92)",
      "background:rgba(15,15,18,0.68)",
      "border:1px solid rgba(255,255,255,0.22)",
      "border-radius:6px",
      "cursor:pointer",
      "backdrop-filter:blur(6px)",
      "-webkit-backdrop-filter:blur(6px)",
      "transition:background 140ms ease, border-color 140ms ease"
    ].join(";");

    const card = document.createElement("div");
    card.id = "cc-info-overlay";
    card.style.cssText = [
      "position:absolute",
      "top:44px",
      "left:12px",
      "z-index:21",
      "max-width:340px",
      "padding:12px 14px",
      "display:none",
      "font:400 12px/1.45 -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif",
      "color:rgba(245,245,248,0.94)",
      "background:rgba(14,14,18,0.86)",
      "border:1px solid rgba(255,255,255,0.2)",
      "border-radius:8px",
      "box-shadow:0 8px 24px rgba(0,0,0,0.42)",
      "backdrop-filter:blur(10px)",
      "-webkit-backdrop-filter:blur(10px)"
    ].join(";");

    const titleEl = document.createElement("div");
    titleEl.textContent = "3-9 · Chaotic Color, Rigid Form";
    titleEl.style.cssText = "font-weight:700;font-size:13px;margin-bottom:6px;color:#ffffff;";

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js rigid modular cube matrix with iridescent oil-slick shader.";
    promptEl.style.cssText = "font-size:11px;font-style:italic;color:rgba(215,220,232,0.85);margin-bottom:8px;";

    const descEl = document.createElement("div");
    descEl.textContent = "A strict, perfectly lined-up block of cubes slowly turns while swirling oil-slick colors ripple across every face. Shimmering shades of teal, violet, and gold keep shifting in contrast to the rigid grid. Move your mouse or finger around to rotate the block.";
    descEl.style.cssText = "font-size:11.5px;color:rgba(235,237,242,0.9);margin-bottom:10px;";

    const meta = { lewittNote: "Sol LeWitt used plain, flat colors so nothing would distract from his strict grid. He would never coat his tidy cubes in swirling, flashy, oil-slick colors." };
    const lewittEl = document.createElement("div");
    lewittEl.style.cssText = "font-size:11px;line-height:1.45;color:rgba(240,224,200,0.92);background:rgba(255,190,110,0.08);border-left:2px solid rgba(255,180,90,0.65);padding:6px 8px;border-radius:0 4px 4px 0;margin-bottom:10px;";
    const lewittLabel = document.createElement("span");
    lewittLabel.textContent = "Why Sol LeWitt would never: ";
    lewittLabel.style.cssText = "font-weight:700;color:rgba(255,196,120,0.98);";
    lewittEl.appendChild(lewittLabel);
    lewittEl.appendChild(document.createTextNode(meta.lewittNote));

    const footerEl = document.createElement("div");
    footerEl.textContent = "Press I to close · Click canvas to cycle palette";
    footerEl.style.cssText = "font:500 10.5px/1.3 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;color:rgba(190,196,210,0.78);border-top:1px solid rgba(255,255,255,0.14);padding-top:7px;";

    card.appendChild(titleEl);
    card.appendChild(promptEl);
    card.appendChild(descEl);
    card.appendChild(lewittEl);
    card.appendChild(footerEl);

    let open = false;
    function toggleOverlay() {
      open = !open;
      card.style.display = open ? "block" : "none";
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    btn.addEventListener("pointerdown", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleOverlay();
    });
    card.addEventListener("pointerdown", (e) => e.stopPropagation());
    card.addEventListener("click", (e) => e.stopPropagation());

    window.addEventListener("keydown", (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "i" || e.key === "I") {
        toggleOverlay();
      }
    });

    host.appendChild(btn);
    host.appendChild(card);
  })();
})();
