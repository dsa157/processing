/**
 * Sketch 3-15: Constraint Wildcard: Hard Grid, Soft Glitch Ghost
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js crisp wireframe grid trailing blurry chromatic ghosts."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === Parameters (with original suggested defaults) ===
  const SEED = 31527; // default: 31527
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
  const BASE_DECAY = 0.89; // default: 0.89

  function createRng(seed) {
    let state = seed >>> 0;
    return function () {
      state += 0x6d2b79f5;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = createRng(SEED);

  const PALETTES = [
    // 1. Classic CRT White & RGB Ghost
    { bg: "#090A0E", fg: "#FFFFFF", colors: ["#FFFFFF", "#FF3B5C", "#39F3FF"] },
    // 2. Amber Phosphor Ghost
    { bg: "#0D0B09", fg: "#FFF3DC", colors: ["#FFF3DC", "#FF8800", "#55AAFF"] },
    // 3. Indigo VHS
    { bg: "#0B0E18", fg: "#F2F5FA", colors: ["#F2F5FA", "#F72585", "#4CC9F0"] },
    // 4. Emerald Oscilloscope
    { bg: "#08120F", fg: "#E8FFF5", colors: ["#E8FFF5", "#2EC4B6", "#FFBF69"] },
    // 5. Inverted Paper Glitch
    { bg: "#F2F0EC", fg: "#141414", colors: ["#141414", "#E63946", "#1D70B8"] },
    // 6. Grayscale
    { bg: "#101010", fg: "#F0F0F0", colors: ["#F0F0F0", "#AAAAAA", "#666666"] },
    // 7. Pure Black & White
    { bg: "#000000", fg: "#FFFFFF", colors: ["#FFFFFF", "#FFFFFF", "#FFFFFF"] }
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
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 8.2);

  // Foreground strictly unlit orthogonal wireframe prisms
  const cluster = new THREE.Group();
  scene.add(cluster);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff });

  const defs = [
    [0, 0, 0, 2.2, 2.2, 2.2],
    [-1.4, 0.9, -0.5, 1.3, 1.3, 1.3],
    [1.5, -0.8, 0.6, 1.4, 1.4, 1.4],
    [0.0, 0.0, 0.0, 3.6, 1.2, 1.2],
    [0.0, 0.0, 0.0, 1.2, 3.6, 1.2]
  ];
  for (let i = 0; i < defs.length; i++) {
    const d = defs[i];
    const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(d[3], d[4], d[5]));
    const wire = new THREE.LineSegments(geo, lineMat);
    wire.position.set(d[0] + (rng() - 0.5) * 0.1, d[1] + (rng() - 0.5) * 0.1, d[2]);
    cluster.add(wire);
  }
  if (SHOW_GRID) {
    const cross = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, 1.1, 3.8));
    cluster.add(new THREE.LineSegments(cross, lineMat));
  }

  // Ping-pong FBO targets for chromatic temporal ghost feedback
  let rtScene = new THREE.WebGLRenderTarget(512, 512);
  let rtA = new THREE.WebGLRenderTarget(512, 512);
  let rtB = new THREE.WebGLRenderTarget(512, 512);

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const postUniforms = {
    tCurr: { value: rtScene.texture },
    tPrev: { value: rtA.texture },
    uDecay: { value: BASE_DECAY },
    uShift: { value: 0.008 },
    uTime: { value: 0 },
    uBg: { value: new THREE.Color("#090A0E") }
  };
  const postMat = new THREE.ShaderMaterial({
    uniforms: postUniforms,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tCurr;
      uniform sampler2D tPrev;
      uniform float uDecay;
      uniform float uShift;
      uniform float uTime;
      uniform vec3 uBg;
      varying vec2 vUv;

      void main() {
        vec3 c = texture2D(tCurr, vUv).rgb;
        vec2 dir = vec2(uShift, uShift * 0.35 * sin(uTime * 1.4));
        float pr = texture2D(tPrev, vUv + dir).r;
        float pg = texture2D(tPrev, vUv).g;
        float pb = texture2D(tPrev, vUv - dir).b;
        vec3 ghost = vec3(pr, pg, pb);
        vec3 mixed = mix(uBg, ghost, uDecay);
        vec3 outCol = max(mixed, c);
        gl_FragColor = vec4(outCol, 1.0);
      }
    `
  });
  const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
  postScene.add(postQuad);

  const blitMat = new THREE.MeshBasicMaterial({ map: rtB.texture });
  const blitScene = new THREE.Scene();
  blitScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blitMat));

  function applyPalette() {
    const active = getActiveColors();
    scene.background = new THREE.Color(active.bg);
    lineMat.color.set(active.fg);
    postUniforms.uBg.value.set(active.bg);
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
    rtScene.dispose();
    rtA.dispose();
    rtB.dispose();
    rtScene = new THREE.WebGLRenderTarget(s.w, s.h);
    rtA = new THREE.WebGLRenderTarget(s.w, s.h);
    rtB = new THREE.WebGLRenderTarget(s.w, s.h);
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  let lastPtrX = 0;
  let lastPtrY = 0;
  let ptrSpeed = 0;
  window.addEventListener("pointermove", (e) => {
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    ptrSpeed = Math.min(1.0, Math.hypot(dx, dy) / 60);
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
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
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();
    ptrSpeed = Math.max(0, ptrSpeed - dt * 1.5);

    cluster.rotation.x = t * 0.34;
    cluster.rotation.y = t * 0.48;
    cluster.rotation.z = Math.sin(t * 0.27) * 0.25;

    // 1. Render sharp wireframe scene
    renderer.setRenderTarget(rtScene);
    renderer.render(scene, camera);

    // 2. Blend into chromatic feedback buffer
    postUniforms.tCurr.value = rtScene.texture;
    postUniforms.tPrev.value = rtA.texture;
    postUniforms.uTime.value = t;
    postUniforms.uDecay.value = BASE_DECAY + ptrSpeed * 0.08;
    postUniforms.uShift.value = 0.006 + ptrSpeed * 0.014;
    renderer.setRenderTarget(rtB);
    renderer.render(postScene, postCam);

    // 3. Display
    blitMat.map = rtB.texture;
    renderer.setRenderTarget(null);
    renderer.render(blitScene, postCam);

    const tmp = rtA;
    rtA = rtB;
    rtB = tmp;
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
    titleEl.textContent = "3-15 · Constraint Wildcard: Hard Grid, Soft Glitch Ghost";
    titleEl.style.cssText = "font-weight:700;font-size:13px;margin-bottom:6px;color:#ffffff;";

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js crisp wireframe grid trailing blurry chromatic ghosts.";
    promptEl.style.cssText = "font-size:11px;font-style:italic;color:rgba(215,220,232,0.85);margin-bottom:8px;";

    const descEl = document.createElement("div");
    descEl.textContent = "Crisp white wireframe shapes slowly spin in the center while leaving soft, colorful, glowing trails behind them like an old videotape. Move your mouse or finger faster or slower to change how long the ghostly echoes linger.";
    descEl.style.cssText = "font-size:11.5px;color:rgba(235,237,242,0.9);margin-bottom:10px;";

    const meta = { lewittNote: "Sol LeWitt wanted crisp, clean lines with no dreamy effects. He would never smear his sharp white shapes with blurry, glitchy, glowing trails." };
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
