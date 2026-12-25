/**
 * Sketch 3-1: Diptych: The Instruction vs. The Mistake
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js split diptych comparing strict cube grid vs melting chaos."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === Parameters (with original suggested defaults) ===
  const SEED = 30127; // default: 30127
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
  const GRID_COLS = 5; // default: 5
  const GRID_ROWS = 4; // default: 4
  const CUBE_SIZE = 0.85; // default: 0.85
  const DISTORT_AMP = 0.34; // default: 0.34
  const INITIAL_SPLIT = 0.0; // default: 0.0 (-1..1 NDC meridian)

  // === Deterministic PRNG (Mulberry32) ===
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

  // === 7 Color Palettes ===
  const PALETTES = [
    // 1. Bauhaus Primary (Adobe Kuler-inspired)
    { bg: "#F4F1EA", fg: "#1C1C1E", colors: ["#D93B2B", "#1F5EA8", "#E8B923", "#2A2A2E"] },
    // 2. Desert Dusk
    { bg: "#F2E6D8", fg: "#2C222B", colors: ["#C8553D", "#588B8B", "#F28F3B", "#3A2D32"] },
    // 3. Nordic Studio
    { bg: "#ECEFF1", fg: "#1F2933", colors: ["#3E6B89", "#D16666", "#7FB069", "#2F3E46"] },
    // 4. Kyoto Indigo
    { bg: "#F5F2EB", fg: "#1B263B", colors: ["#264653", "#E76F51", "#2A9D8F", "#E9C46A"] },
    // 5. Velvet Nocturne
    { bg: "#14161F", fg: "#F1ECE1", colors: ["#FF5E5B", "#00CECB", "#FFED66", "#9D75CB"] },
    // 6. Grayscale
    { bg: "#E6E6E6", fg: "#1A1A1A", colors: ["#333333", "#666666", "#999999", "#CCCCCC"] },
    // 7. Pure Black & White
    { bg: "#FFFFFF", fg: "#000000", colors: ["#000000", "#000000", "#FFFFFF", "#000000"] }
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? pal.fg : pal.bg,
      fg: INVERT_BG ? pal.bg : pal.fg,
      colors: pal.colors
    };
  }

  // === Renderer & Container Setup ===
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
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 1.4, 9.2);

  function getTargetSize() {
    const isMobile =
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true";
    if (isMobile) return { w: 480, h: 800 };
    const availW = Math.max(200, window.innerWidth - PADDING * 2);
    const availH = Math.max(200, window.innerHeight - PADDING * 2);
    return {
      w: Math.min(MAX_WIDTH, availW),
      h: Math.min(MAX_HEIGHT, availH)
    };
  }

  function resize() {
    const size = getTargetSize();
    renderer.setSize(size.w, size.h, true);
    camera.aspect = size.w / size.h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  // === Shared Uniforms ===
  const uniforms = {
    uTime: { value: 0 },
    uSplitX: { value: INITIAL_SPLIT },
    uDistortAmp: { value: DISTORT_AMP },
    uBgColor: { value: new THREE.Color() },
    uFgColor: { value: new THREE.Color() },
    uColorA: { value: new THREE.Color() },
    uColorB: { value: new THREE.Color() },
    uColorC: { value: new THREE.Color() }
  };

  function applyPalette() {
    const active = getActiveColors();
    scene.background = new THREE.Color(active.bg);
    uniforms.uBgColor.value.set(active.bg);
    uniforms.uFgColor.value.set(active.fg);
    uniforms.uColorA.value.set(active.colors[0]);
    uniforms.uColorB.value.set(active.colors[1]);
    uniforms.uColorC.value.set(active.colors[2]);
    meridianMat.color.set(active.fg);
    if (gridHelper) {
      gridHelper.material.color.set(active.fg);
      gridHelper.material.opacity = 0.18;
    }
  }

  // === Custom Diptych ShaderMaterial ===
  const vertexShader = `
    uniform float uTime;
    uniform float uSplitX;
    uniform float uDistortAmp;
    attribute float aColorId;
    varying vec3 vNormalWorld;
    varying vec3 vViewDir;
    varying float vChaos;
    varying float vColorId;
    varying vec3 vLocalPos;

    float hash31(vec3 p) {
      return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
    }

    vec3 curlWarp(vec3 p, float t) {
      float s1 = sin(p.y * 2.7 + t * 1.4) + cos(p.z * 2.3 - t * 1.1);
      float s2 = sin(p.z * 2.9 - t * 1.2) + cos(p.x * 2.5 + t * 1.5);
      float s3 = sin(p.x * 2.4 + t * 1.3) + cos(p.y * 2.8 - t * 1.6);
      return vec3(s1, s2, s3) * 0.5;
    }

    void main() {
      vec4 worldBase = modelMatrix * vec4(position, 1.0);
      vec4 clipBase = projectionMatrix * viewMatrix * worldBase;
      float ndcX = clipBase.x / max(abs(clipBase.w), 0.0001);
      float chaos = smoothstep(uSplitX - 0.04, uSplitX + 0.04, ndcX);

      vec3 warped = worldBase.xyz;
      vec3 warp = curlWarp(warped, uTime);
      warped += warp * chaos * uDistortAmp * (0.7 + 0.3 * sin(uTime * 0.9 + worldBase.y));
      warped.y -= chaos * abs(sin(worldBase.x * 1.7 + uTime * 0.8)) * 0.22;

      vec3 nBase = normalize(mat3(modelMatrix) * normal);
      vec3 nChaos = normalize(nBase + warp * 1.4);
      vNormalWorld = normalize(mix(nBase, nChaos, chaos));
      vViewDir = normalize(cameraPosition - warped);
      vChaos = chaos;
      vColorId = aColorId;
      vLocalPos = position;

      gl_Position = projectionMatrix * viewMatrix * vec4(warped, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform vec3 uBgColor;
    uniform vec3 uFgColor;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uColorC;
    varying vec3 vNormalWorld;
    varying vec3 vViewDir;
    varying float vChaos;
    varying float vColorId;
    varying vec3 vLocalPos;

    vec3 paletteColor(float id) {
      if (id < 0.33) return uColorA;
      if (id < 0.66) return uColorB;
      return uColorC;
    }

    void main() {
      vec3 N = normalize(vNormalWorld);
      vec3 V = normalize(vViewDir);
      vec3 L = normalize(vec3(0.5, 0.85, 0.6));

      // Strict LeWitt flat matte + crisp orthogonal edge rules on left
      vec3 edgeDist = abs(vLocalPos) / (${(CUBE_SIZE * 0.5).toFixed(4)});
      float edgeMask = step(0.89, max(max(edgeDist.x, edgeDist.y), edgeDist.z) - min(min(edgeDist.x, edgeDist.y), edgeDist.z) * 0.0);
      vec2 faceEdge = vec2(0.0);
      if (abs(N.x) > 0.7) faceEdge = abs(vLocalPos.yz) / ${(CUBE_SIZE * 0.5).toFixed(4)};
      else if (abs(N.y) > 0.7) faceEdge = abs(vLocalPos.xz) / ${(CUBE_SIZE * 0.5).toFixed(4)};
      else faceEdge = abs(vLocalPos.xy) / ${(CUBE_SIZE * 0.5).toFixed(4)};
      float border = max(step(0.88, faceEdge.x), step(0.88, faceEdge.y));

      vec3 strictBase = paletteColor(vColorId);
      float flatLight = 0.85 + 0.15 * step(0.2, dot(N, L));
      vec3 strictColor = mix(strictBase * flatLight, uFgColor, border * 0.85);

      // Glossy iridescent chiaroscuro on right
      float ndl = max(dot(N, L), 0.0);
      float ndv = max(dot(N, V), 0.0);
      float fresnel = pow(1.0 - ndv, 3.0);
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 42.0);
      vec3 irid = 0.5 + 0.5 * cos(6.28318 * (fresnel * 1.4 + uTime * 0.18 + vec3(0.0, 0.33, 0.67)));
      vec3 chaosColor = mix(strictBase * 0.18, irid, 0.65) * (0.25 + 1.15 * ndl) + vec3(1.0) * spec * 1.2 + irid * fresnel * 0.55;

      vec3 finalCol = mix(strictColor, chaosColor, vChaos);
      gl_FragColor = vec4(finalCol, 1.0);
    }
  `;

  const cubeMat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms
  });

  // === Build Subdivided Open-Cube-Style Modular Grid ===
  const group = new THREE.Group();
  scene.add(group);

  const unitGeo = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE, 10, 10, 10);
  const cubes = [];
  const spacing = 1.28;
  for (let gx = 0; gx < GRID_COLS; gx++) {
    for (let gy = 0; gy < GRID_ROWS; gy++) {
      for (let gz = 0; gz < 2; gz++) {
        const geo = unitGeo.clone();
        const count = geo.attributes.position.count;
        const cid = Math.floor(rng() * 3) / 3 + 0.05;
        const cArr = new Float32Array(count);
        cArr.fill(cid);
        geo.setAttribute("aColorId", new THREE.BufferAttribute(cArr, 1));

        const mesh = new THREE.Mesh(geo, cubeMat);
        const ox = (gx - (GRID_COLS - 1) * 0.5) * spacing;
        const oy = (gy - (GRID_ROWS - 1) * 0.5) * spacing;
        const oz = (gz - 0.5) * spacing;
        mesh.position.set(ox, oy, oz);
        mesh.userData = { ox, oy, oz, phase: rng() * Math.PI * 2 };
        group.add(mesh);
        cubes.push(mesh);
      }
    }
  }

  // Optional background guide grid
  let gridHelper = null;
  if (SHOW_GRID) {
    gridHelper = new THREE.GridHelper(16, 16, 0x000000, 0x000000);
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.16;
    gridHelper.position.y = -3.4;
    scene.add(gridHelper);
  }

  // Center meridian divider overlay in NDC via simple plane attached to camera
  const meridianGeo = new THREE.PlaneGeometry(0.012, 10);
  const meridianMat = new THREE.MeshBasicMaterial({ color: 0x000000, depthTest: false, transparent: true, opacity: 0.75 });
  const meridianLine = new THREE.Mesh(meridianGeo, meridianMat);
  meridianLine.renderOrder = 10;
  scene.add(meridianLine);

  // === Pointer Interactivity ===
  let splitTarget = INITIAL_SPLIT;
  let isDragging = false;
  let dragMoved = false;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.target !== renderer.domElement) return;
    isDragging = true;
    dragMoved = false;
  });
  window.addEventListener("pointerup", () => {
    isDragging = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    dragMoved = true;
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    splitTarget = Math.max(-0.92, Math.min(0.92, nx));
  });
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement || dragMoved) return;
    const rect = renderer.domElement.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  applyPalette();

  // === Optional Recording ===
  let mediaRecorder = null;
  if (RECORD_VIDEO && renderer.domElement.captureStream && window.MediaRecorder) {
    try {
      const stream = renderer.domElement.captureStream(ANIMATION_SPEED);
      mediaRecorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      mediaRecorder.start();
    } catch (_err) {
      mediaRecorder = null;
    }
  }

  // === Animation Loop ===
  let frameCount = 0;
  const clock = new THREE.Clock();

  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) {
      if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();
    uniforms.uTime.value = elapsed;
    uniforms.uSplitX.value += (splitTarget - uniforms.uSplitX.value) * Math.min(1, dt * 8);

    // Slowly orbit and drift cubes across the meridian
    group.rotation.y = elapsed * 0.22;
    group.rotation.x = Math.sin(elapsed * 0.17) * 0.18;

    for (let i = 0; i < cubes.length; i++) {
      const c = cubes[i];
      const u = c.userData;
      c.position.x = u.ox + Math.sin(elapsed * 0.55 + u.phase) * 0.38;
      c.position.y = u.oy + Math.cos(elapsed * 0.42 + u.phase) * 0.12;
    }

    // Keep meridian divider line aligned to camera at split NDC
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 2.0;
    const halfW = halfH * camera.aspect;
    const divPos = new THREE.Vector3(uniforms.uSplitX.value * halfW, 0, -2.0).applyMatrix4(camera.matrixWorld);
    meridianLine.position.copy(divPos);
    meridianLine.quaternion.copy(camera.quaternion);
    meridianLine.scale.set(1, halfH * 0.3, 1);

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
    titleEl.textContent = "3-1 · Diptych: The Instruction vs. The Mistake";
    titleEl.style.cssText = "font-weight:700;font-size:13px;margin-bottom:6px;color:#ffffff;";

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js split diptych comparing strict cube grid vs melting chaos.";
    promptEl.style.cssText = "font-size:11px;font-style:italic;color:rgba(215,220,232,0.85);margin-bottom:8px;";

    const descEl = document.createElement("div");
    descEl.textContent = "A spinning grid of 3D cubes is split down the middle by a vertical line. On the left, the cubes stay neat, flat, and crisp; as they cross to the right, they twist, wobble, and turn shiny and colorful. Drag left or right to move the dividing line and choose which side takes over.";
    descEl.style.cssText = "font-size:11.5px;color:rgba(235,237,242,0.9);margin-bottom:10px;";

    const meta = { lewittNote: "Sol LeWitt believed strict rules should run the whole artwork with no messy surprises. He would never let you drag a line to melt his neat cubes into glowing, warped chaos." };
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
