/**
 * Sketch 1-4: Gilded Kintsugi Erosion
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js shattered monolith repaired with glowing gold seams.
 * Version: 2026.12.25.14.46.00
 */
(() => {
  // --- Parameters (original defaults noted) ---
  const SEED = 2701084; // default: 2701084
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30 (fps)
  const MAX_FRAMES = 702; // default: 702 (exact 00:00:23:12 at 30fps = 23.4s seamless cycle)
  const SAVE_FRAMES = false; // default: false
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0

  const SLAB_GRID = 3; // default: 3
  const SHATTER_SPREAD = 0.65; // default: 0.65 (max expansion distance)
  const EXPAND_MIN = 0.0; // default: 0.0 (fully contracted monolith)
  const EXPAND_CYCLES = 1; // default: 1 (integer expand/contract cycles per loop)
  const GOLD_EMISSIVE = 1.15; // default: 1.15
  const AUTO_ROT_X_TURNS = 1; // default: 1 (integer full 360° X turns per loop)
  const AUTO_ROT_Y_TURNS = 2; // default: 2 (integer full 360° Y turns per loop)
  const AUTO_ROT_Z_TURNS = 1; // default: 1 (integer full 360° Z turns per loop)
  const CRACK_IMPULSE = 0.85; // default: 0.85 (extra burst spread on click)
  const CRACK_DECAY = 0.945; // default: 0.945 (how quickly click crack settles back into loop)
  const CRACK_FLARE = 1.65; // default: 1.65 (extra gold seam glow boost on click)

  // 7 Color Palettes: [bg, stoneDark, stoneLight, goldEdge, ambientRim]
  const PALETTES = [
    // 1. Kyoto Kintsugi (Adobe Kuler-inspired)
    ["#0c0b0a", "#262320", "#554e46", "#f2c14e", "#b88a32"],
    // 2. Obsidian & Rose Gold
    ["#0b0a0c", "#1e1b22", "#47414d", "#e8a598", "#c27d70"],
    // 3. Celadon Fracture
    ["#090d0c", "#243330", "#537069", "#f0cf7b", "#c49e48"],
    // 4. Charcoal & Silver Urushi
    ["#0a0a0c", "#222429", "#4f545e", "#e2e7f0", "#9ba7bd"],
    // 5. Terracotta Heirloom
    ["#0d0806", "#3d231a", "#784635", "#f5be58", "#d48d2a"],
    // 6. Grayscale
    ["#0c0c0c", "#2b2b2b", "#666666", "#eaeaea", "#b0b0b0"],
    // 7. Pure Black & White
    ["#000000", "#000000", "#000000", "#ffffff", "#ffffff"]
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
      bg: INVERT_BG ? p[3] : p[0],
      stoneDark: p[1],
      stoneLight: p[2],
      gold: INVERT_BG ? p[0] : p[3],
      rim: p[4]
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
  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_FPS = ANIMATION_SPEED;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.set(2.8, 1.4, 5.2);

  const pal = getActivePalette();
  const uniforms = {
    uTime: { value: 0 },
    uLightPos: { value: new THREE.Vector3(3.5, 4.0, 3.2) },
    uStoneDark: { value: new THREE.Color(pal.stoneDark) },
    uStoneLight: { value: new THREE.Color(pal.stoneLight) },
    uGold: { value: new THREE.Color(pal.gold) },
    uRim: { value: new THREE.Color(pal.rim) },
    uGoldEmissive: { value: GOLD_EMISSIVE }
  };

  const kintsugiMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying vec3 vLocalPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uLightPos;
      uniform vec3 uStoneDark;
      uniform vec3 uStoneLight;
      uniform vec3 uGold;
      uniform vec3 uRim;
      uniform float uGoldEmissive;

      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying vec3 vLocalPos;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        vec3 L = normalize(uLightPos - vPosW);
        vec3 H = normalize(L + V);

        float stoneTex = fbm(vPosW.xy * 4.5 + vPosW.z * 3.0);
        float fineGrain = noise(vUv * 40.0);

        // Edge seam detection on each shard face + organic noise cracks
        float edgeX = min(vUv.x, 1.0 - vUv.x);
        float edgeY = min(vUv.y, 1.0 - vUv.y);
        float edgeDist = min(edgeX, edgeY) - fbm(vUv * 6.5) * 0.055;
        float goldMask = 1.0 - smoothstep(0.0, 0.095, edgeDist);

        // Secondary diagonal vein across stone
        float vein = abs(fbm(vPosW.xy * 2.1 + 1.7) - 0.5);
        goldMask = max(goldMask, 1.0 - smoothstep(0.0, 0.022, vein));

        float diff = max(dot(N, L), 0.0);
        float rim = pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 3.0);
        float spec = pow(max(dot(N, H), 0.0), mix(14.0, 72.0, goldMask));

        vec3 stoneCol = mix(uStoneDark, uStoneLight, stoneTex * 0.8 + fineGrain * 0.2);
        vec3 stoneLit = stoneCol * (0.28 + diff * 0.85) + uRim * rim * 0.2 + vec3(spec * 0.14);

        float pulse = 0.82 + 0.18 * sin(uTime * 2.0 + vPosW.y * 2.5);
        vec3 goldLit = uGold * (0.5 + diff * 0.9 + uGoldEmissive * 0.42 * pulse) + vec3(1.0, 0.95, 0.8) * spec * 1.35 + uRim * rim * 0.5;

        gl_FragColor = vec4(mix(stoneLit, goldLit, goldMask), 1.0);
      }
    `
  });

  // Build tilted monolith group split into staggered Voronoi-like shard blocks
  const monolith = new THREE.Group();
  monolith.rotation.set(-0.08, -0.25, 0.11);
  scene.add(monolith);

  const shards = [];
  const totalW = 2.0;
  const totalH = 3.2;
  const totalD = 0.72;
  const nx = SLAB_GRID;
  const ny = SLAB_GRID + 1;
  const nz = 2;

  for (let ix = 0; ix < nx; ix++) {
    for (let iy = 0; iy < ny; iy++) {
      for (let iz = 0; iz < nz; iz++) {
        const w = (totalW / nx) * (0.94 + (rng() - 0.5) * 0.08);
        const h = (totalH / ny) * (0.94 + (rng() - 0.5) * 0.08);
        const d = (totalD / nz) * (0.94 + (rng() - 0.5) * 0.08);
        const geo = new THREE.BoxGeometry(w, h, d, 2, 2, 2);

        // Slightly bevel/chisel shard vertices for organic broken look
        const pos = geo.attributes.position;
        for (let k = 0; k < pos.count; k++) {
          pos.setXYZ(
            k,
            pos.getX(k) + (rng() - 0.5) * 0.055,
            pos.getY(k) + (rng() - 0.5) * 0.055,
            pos.getZ(k) + (rng() - 0.5) * 0.045
          );
        }
        geo.computeVertexNormals();

        const mesh = new THREE.Mesh(geo, kintsugiMat);
        const hx = ((ix + 0.5) / nx - 0.5) * totalW;
        const hy = ((iy + 0.5) / ny - 0.5) * totalH;
        const hz = ((iz + 0.5) / nz - 0.5) * totalD;
        const home = new THREE.Vector3(hx, hy, hz);
        const dir = home.clone().normalize().add(new THREE.Vector3((rng() - 0.5) * 0.4, (rng() - 0.5) * 0.4, (rng() - 0.5) * 0.4)).normalize();
        const rotAxis = new THREE.Vector3((rng() - 0.5) * 0.6, (rng() - 0.5) * 0.6, (rng() - 0.5) * 0.6);

        mesh.position.copy(home);
        monolith.add(mesh);
        shards.push({ mesh, home, dir, rotAxis, phase: rng() * Math.PI * 2 });
      }
    }
  }

  // Golden dust motes escaping fractures (seamless integer-turn vertical wrap)
  const sparkCount = 90;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkBaseU = new Float32Array(sparkCount);
  const sparkTurns = new Float32Array(sparkCount);
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = (rng() - 0.5) * 3.0;
    sparkBaseU[i] = rng();
    sparkPos[i * 3 + 1] = -2.2 + sparkBaseU[i] * 4.6;
    sparkPos[i * 3 + 2] = (rng() - 0.5) * 2.0;
    sparkTurns[i] = rng() < 0.5 ? 1 : 2;
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: new THREE.Color(pal.gold),
    size: 0.04,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  scene.add(new THREE.Points(sparkGeo, sparkMat));

  function applyPalette() {
    const p = getActivePalette();
    scene.background = new THREE.Color(p.bg);
    uniforms.uStoneDark.value.set(p.stoneDark);
    uniforms.uStoneLight.value.set(p.stoneLight);
    uniforms.uGold.value.set(p.gold);
    uniforms.uRim.value.set(p.rim);
    sparkMat.color.set(p.gold);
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

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const raycaster = new THREE.Raycaster();
  const clickNdc = new THREE.Vector2();
  const crackOrigin = new THREE.Vector3(0, 0, 0);
  let crackEnergy = 0; // 0 = pure seamless loop, >0 = clicked fracture burst decaying back to 0

  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointer.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.ty = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  });

  // Clicking cracks the monolith open instead of changing palettes
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    clickNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -(((e.clientY - rect.top) / rect.height) * 2 - 1)
    );
    raycaster.setFromCamera(clickNdc, camera);
    const hits = raycaster.intersectObjects(monolith.children, false);
    if (hits.length > 0) {
      crackOrigin.copy(hits[0].point);
      monolith.worldToLocal(crackOrigin);
    } else {
      crackOrigin.set(clickNdc.x * 1.2, clickNdc.y * 1.6, 0);
    }
    crackEnergy = Math.min(1.6, crackEnergy + 1.0);
  });

  // Optional keyboard shortcut P to cycle palettes
  window.addEventListener("keydown", (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (e.key === "p" || e.key === "P") {
      PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
      applyPalette();
    }
  });

  let frameCount = 0;
  let stopped = false;
  const TAU = Math.PI * 2.0;
  const LOOP_SECONDS = MAX_FRAMES / ANIMATION_SPEED; // 702 / 30 = 23.4s (00:00:23:12)
  const startTime = performance.now();

  function animate(now) {
    if (stopped) return;
    requestAnimationFrame(animate);

    // Exact normalized loop phase u in [0, 1) over LOOP_SECONDS (23.4s = 00:00:23:12 at 30fps)
    const elapsedSec = ((now || performance.now()) - startTime) * 0.001;
    const u = SAVE_FRAMES
      ? (frameCount % MAX_FRAMES) / MAX_FRAMES
      : (elapsedSec % LOOP_SECONDS) / LOOP_SECONDS;
    const angle = u * TAU;

    pointer.x += (pointer.tx - pointer.x) * 0.07;
    pointer.y += (pointer.ty - pointer.y) * 0.07;

    // Decay click crack impulse cleanly back to zero so idle playback stays seamless
    crackEnergy *= CRACK_DECAY;
    if (crackEnergy < 0.002) crackEnergy = 0;

    // Seamless automated expansion and contraction cycle (0 -> 1 -> 0 with ease-in-out)
    const rawWave = 0.5 - 0.5 * Math.cos(angle * EXPAND_CYCLES);
    const smoothExpand = rawWave * rawWave * (3.0 - 2.0 * rawWave);
    const baseExplode = EXPAND_MIN + smoothExpand * (SHATTER_SPREAD - EXPAND_MIN);

    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      const wobble = Math.sin(angle * 3.0 + s.phase) * 0.04 * (smoothExpand + crackEnergy * 0.5);
      // Shards nearest the click point burst open harder
      const distToHit = s.home.distanceTo(crackOrigin);
      const localBurst = crackEnergy * CRACK_IMPULSE * (0.45 + 0.85 * Math.exp(-distToHit * 0.65));
      const totalExplode = baseExplode + localBurst;
      s.mesh.position.copy(s.home).addScaledVector(s.dir, totalExplode + wobble);
      s.mesh.rotation.set(
        s.rotAxis.x * totalExplode * 0.9,
        s.rotAxis.y * totalExplode * 0.9,
        s.rotAxis.z * totalExplode * 0.9
      );
    }

    // Seamless integer-turn X, Y, Z rotations layered with interactive mouse tilt
    monolith.rotation.x = -0.08 + angle * AUTO_ROT_X_TURNS - pointer.y * 0.65;
    monolith.rotation.y = -0.25 + angle * AUTO_ROT_Y_TURNS + pointer.x * 0.95;
    monolith.rotation.z = 0.11 + angle * AUTO_ROT_Z_TURNS + pointer.x * pointer.y * 0.35;
    uniforms.uLightPos.value.set(Math.sin(angle) * 3.5 + pointer.x * 2.5, 2.8 + pointer.y * 2.0, 3.8);
    uniforms.uGoldEmissive.value = GOLD_EMISSIVE + crackEnergy * CRACK_FLARE;
    uniforms.uTime.value = angle;

    const sp = sparkGeo.attributes.position.array;
    for (let i = 0; i < sparkCount; i++) {
      const wrapU = (sparkBaseU[i] + u * sparkTurns[i]) % 1.0;
      sp[i * 3 + 1] = -2.2 + wrapU * 4.6;
    }
    sparkGeo.attributes.position.needsUpdate = true;

    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);

    frameCount++;
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) stopped = true;
  }
  requestAnimationFrame(animate);
  // === INFO OVERLAY (toggled with I) ===
  (function setupInfoOverlay() {
    const meta = {"id":"1-4","title":"Gilded Kintsugi Erosion","prompt":"Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js shattered monolith repaired with glowing gold seams.","description":"A heavy tilted stone slab floats in warm light and slowly splits into jagged pieces that drift apart before settling back. Glowing rivers of melted gold shine inside every crack and seam, catching the light as the camera gently shifts. Move your pointer to change the viewing angle, or click to crack it open again.","lewittNote":"Sol LeWitt cared about repeatable ideas, not precious one-of-a-kind objects. Repairing a broken stone with glowing gold treats it like a priceless treasure."};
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
    footerEl.textContent = "Click to crack open · P to cycle palette · Press I to close";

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
