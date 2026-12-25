/**
 * Sketch 1-13: Greedy Centerpiece (Anti-Non-Hierarchy)
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js greedy hero sphere crushing an instanced grid.
 * Version: 2026.12.24.15.45.13
 */
(() => {
  // --- Parameters (original defaults noted) ---
  const SEED = 27010813; // default: 27010813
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

  const GRID_SIZE = 13; // default: 13
  const TILE_SPACING = 0.48; // default: 0.48
  const SPHERE_RADIUS = 0.85; // default: 0.85

  // 7 Color Palettes: [bg, tileCol, tileCrushed, chromeTint, accentLight]
  const PALETTES = [
    // 1. Mercury & Slate (Adobe Kuler-inspired)
    ["#14161a", "#3d4450", "#8f3a2e", "#e8eef5", "#f2c14e"],
    // 2. Gallery Alabaster
    ["#e8e5df", "#6c7378", "#b84a39", "#ffffff", "#d99a2b"],
    // 3. Obsidian & Brass
    ["#0d0c0a", "#2e2a26", "#995c2b", "#f0d79e", "#ffb84d"],
    // 4. Steel & Vermilion
    ["#10151c", "#3a4c5e", "#cf3f32", "#dbe9f5", "#ff9e7d"],
    // 5. Sage Monolith
    ["#121714", "#3b4f45", "#c47d3d", "#e6f2ec", "#f5d78e"],
    // 6. Grayscale
    ["#171717", "#4a4a4a", "#858585", "#ededed", "#ffffff"],
    // 7. Pure Black & White
    ["#000000", "#000000", "#ffffff", "#ffffff", "#ffffff"]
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
      tile: p[1],
      crush: p[2],
      chrome: INVERT_BG ? p[0] : p[3],
      accent: p[4]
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
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  camera.position.set(4.5, 4.2, 5.8);
  camera.lookAt(0, 0.2, 0);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x222630, 0.65);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(4, 7, 5);
  scene.add(key);
  const rim = new THREE.PointLight(0xf2c14e, 1.2, 16);
  rim.position.set(-4, 3, -3);
  scene.add(rim);

  // Instanced egalitarian floor grid
  const count = GRID_SIZE * GRID_SIZE;
  const tileGeo = new THREE.BoxGeometry(TILE_SPACING * 0.88, 0.14, TILE_SPACING * 0.88);
  const tileMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.15 });
  const tiles = new THREE.InstancedMesh(tileGeo, tileMat, count);
  scene.add(tiles);

  const tileHomes = [];
  for (let ix = 0; ix < GRID_SIZE; ix++) {
    for (let iz = 0; iz < GRID_SIZE; iz++) {
      tileHomes.push({
        x: (ix - (GRID_SIZE - 1) * 0.5) * TILE_SPACING,
        z: (iz - (GRID_SIZE - 1) * 0.5) * TILE_SPACING,
        rand: rng()
      });
    }
  }

  // Greedy mirror-chromed mercury hero sphere with subtle ripple shader
  const pal = getActivePalette();
  const sphereUniforms = {
    uTime: { value: 0 },
    uChrome: { value: new THREE.Color(pal.chrome) },
    uAccent: { value: new THREE.Color(pal.accent) },
    uCrush: { value: new THREE.Color(pal.crush) }
  };
  const sphereMat = new THREE.ShaderMaterial({
    uniforms: sphereUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        float ripple = sin(position.y * 8.0 - uTime * 3.5) * 0.015 + cos(position.x * 6.0 + uTime * 2.4) * 0.012;
        vec3 p = position + normal * ripple;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uChrome;
      uniform vec3 uAccent;
      uniform vec3 uCrush;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        vec3 R = reflect(-V, N);
        // Fake studio softbox reflections for hyper-chrome mercury sheen
        float strip1 = smoothstep(0.6, 0.92, dot(R, normalize(vec3(0.6, 0.8, 0.4))));
        float strip2 = smoothstep(0.55, 0.95, dot(R, normalize(vec3(-0.7, 0.5, -0.5))));
        float horizon = exp(-abs(R.y) * 5.0);
        float fres = pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 3.0);
        vec3 col = mix(vec3(0.08, 0.09, 0.12), uChrome, 0.25 + horizon * 0.45);
        col += vec3(1.0) * strip1 * 1.15;
        col += uAccent * strip2 * 0.65;
        col += uCrush * fres * 0.4;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  });
  const heroSphere = new THREE.Mesh(new THREE.SphereGeometry(SPHERE_RADIUS, 48, 48), sphereMat);
  scene.add(heroSphere);

  const dummy = new THREE.Object3D();
  const colTile = new THREE.Color();
  const colCrush = new THREE.Color();
  const colTmp = new THREE.Color();
  let jolt = 0;

  function applyPalette() {
    const p = getActivePalette();
    scene.background = new THREE.Color(p.bg);
    colTile.set(p.tile);
    colCrush.set(p.crush);
    sphereUniforms.uChrome.value.set(p.chrome);
    sphereUniforms.uAccent.value.set(p.accent);
    sphereUniforms.uCrush.value.set(p.crush);
    rim.color.set(p.accent);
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

  const ptr = { x: 0, y: 0 };
  renderer.domElement.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  });
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    jolt = 1.0;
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
    jolt *= 0.92;
    sphereUniforms.uTime.value = t;

    const sx = Math.sin(t * 0.72) * 1.45 + ptr.x * 0.9;
    const sz = Math.cos(t * 0.56) * 1.45 - ptr.y * 0.9;
    const sy = SPHERE_RADIUS + 0.06 + Math.abs(Math.sin(t * 1.8)) * 0.25 - jolt * 0.35;
    heroSphere.position.set(sx, sy, sz);

    if (SHOW_GRID) {
      for (let i = 0; i < count; i++) {
        const h = tileHomes[i];
        const dx = h.x - sx;
        const dz = h.z - sz;
        const d = Math.sqrt(dx * dx + dz * dz) + 0.001;
        const under = Math.max(0, 1.0 - d / (SPHERE_RADIUS * 1.45));
        const crushAmt = under * under * (1.0 + jolt * 0.8);

        dummy.position.set(
          h.x + (dx / d) * crushAmt * 0.38,
          -crushAmt * 0.75 + Math.max(0, 1.0 - d / 3.8) * 0.08,
          h.z + (dz / d) * crushAmt * 0.38
        );
        // Distant tiles obediently tilt inward to stare at the greedy hero sphere
        const tilt = Math.min(0.68, (1.0 - under) * 0.42 + crushAmt * 0.9);
        dummy.rotation.set(
          (dz / d) * tilt,
          crushAmt * (h.rand - 0.5) * 1.1,
          -(dx / d) * tilt
        );
        dummy.scale.set(1, 1 - crushAmt * 0.25, 1);
        dummy.updateMatrix();
        tiles.setMatrixAt(i, dummy.matrix);

        colTmp.copy(colTile).lerp(colCrush, Math.min(1, crushAmt * 1.4));
        tiles.setColorAt(i, colTmp);
      }
      tiles.instanceMatrix.needsUpdate = true;
      if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    }

    camera.position.x = Math.sin(t * 0.16) * 5.8;
    camera.position.z = Math.cos(t * 0.16) * 5.8;
    camera.position.y = 4.1;
    camera.lookAt(sx * 0.25, 0.1, sz * 0.25);

    renderer.render(scene, camera);
    frameCount++;
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) stopped = true;
  }
  requestAnimationFrame(animate);
  // === INFO OVERLAY (toggled with I) ===
  (function setupInfoOverlay() {
    const meta = {"id":"1-13","title":"Greedy Centerpiece (Anti-Non-Hierarchy)","prompt":"Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js greedy hero sphere crushing an instanced grid.","description":"A giant, shiny mirror ball rolls across a neat floor of small gray tiles. As it moves, the tiles right under it get pushed down and shoved aside while distant tiles tilt up to watch it pass. Move your pointer to nudge where it rolls, or click to slam it down with a heavier jolt.","lewittNote":"Sol LeWitt treated every part of a grid equally, with no star of the show. A giant shiny ball crushing the rest of the tiles is pure showing off."};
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
