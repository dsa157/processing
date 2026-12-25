/**
 * Sketch 1-8: The Lying Blueprint (Perspective Hallucination)
 * Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js architectural blueprint that warps into impossible Escher folds.
 * Version: 2026.12.24.15.45.08
 */
(() => {
  // --- Parameters (original defaults noted) ---
  const SEED = 2701088; // default: 2701088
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

  const WARP_STRENGTH = 0.28; // default: 0.28
  const CORRIDOR_DEPTH = 14; // default: 14
  const FOV_PRESETS = [38, 68, 102, 22]; // default: [38, 68, 102, 22]

  // 7 Color Palettes: [bg, linePrimary, lineSecondary, hatchTint, glowAccent]
  const PALETTES = [
    // 1. Vintage Cyanotype (Adobe Kuler-inspired)
    ["#0d2d52", "#e8f4fc", "#6ba4d6", "#164273", "#ffd27a"],
    // 2. Sepia Drafting Paper
    ["#f2e8d5", "#2c241d", "#7a6855", "#dfd2ba", "#c1442e"],
    // 3. Redline Architect
    ["#12161c", "#eef1f5", "#606e80", "#1e242e", "#e84f4f"],
    // 4. Emerald Survey
    ["#0c2622", "#e6f5f0", "#5aa897", "#143b35", "#f2c14e"],
    // 5. Inverted Vellum
    ["#ebe7df", "#1a355b", "#5c7ca3", "#d8d1c5", "#d96b27"],
    // 6. Grayscale
    ["#1e1e1e", "#e8e8e8", "#888888", "#333333", "#cccccc"],
    // 7. Pure Black & White
    ["#000000", "#ffffff", "#ffffff", "#000000", "#ffffff"]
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
      lineA: INVERT_BG ? p[0] : p[1],
      lineB: p[2],
      hatch: p[3],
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
  let fovIdx = 1;
  const camera = new THREE.PerspectiveCamera(FOV_PRESETS[fovIdx], 1, 0.1, 100);
  camera.position.set(0.35, 0.15, 2.5);

  const pal = getActivePalette();
  const uniforms = {
    uTime: { value: 0 },
    uWarp: { value: WARP_STRENGTH },
    uColor: { value: new THREE.Color(pal.lineA) },
    uColorAlt: { value: new THREE.Color(pal.lineB) },
    uAccent: { value: new THREE.Color(pal.accent) },
    uPointer: { value: new THREE.Vector2(0, 0) }
  };

  function makeWarpMaterial(colorUniform, opacity = 1.0) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: uniforms.uTime,
        uWarp: uniforms.uWarp,
        uColor: colorUniform,
        uPointer: uniforms.uPointer,
        uOpacity: { value: opacity }
      },
      transparent: opacity < 1.0,
      vertexShader: `
        uniform float uTime;
        uniform float uWarp;
        uniform vec2 uPointer;
        varying float vDepth;
        void main() {
          vec3 p = position;
          float zNorm = (p.z) * 0.12;
          // Non-linear Escher barrel & twist hallucination
          float twist = sin(uTime * 0.65 + p.z * 0.25) * uWarp * 1.45 + uPointer.x * 0.45;
          float c = cos(twist * zNorm * 1.8);
          float s = sin(twist * zNorm * 1.8);
          p.xy = mat2(c, -s, s, c) * p.xy;

          float r2 = dot(p.xy, p.xy);
          p.x += sin(p.y * 0.9 + uTime * 0.8 + p.z * 0.3) * uWarp * 0.65;
          p.y += cos(p.x * 0.85 - uTime * 0.7 + p.z * 0.35) * uWarp * 0.65;
          p.xy *= 1.0 + uWarp * 0.18 * r2 * sin(uTime * 0.5 + p.z * 0.2);

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          vDepth = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vDepth;
        void main() {
          float fade = smoothstep(26.0, 2.5, vDepth);
          gl_FragColor = vec4(uColor, uOpacity * fade);
        }
      `
    });
  }

  const lineMatA = makeWarpMaterial(uniforms.uColor, 0.95);
  const lineMatB = makeWarpMaterial(uniforms.uColorAlt, 0.55);
  const accentMat = makeWarpMaterial(uniforms.uAccent, 0.9);

  // Build subdivided architectural corridor frames, stairs, and diagonal bracing
  const corridor = new THREE.Group();
  scene.add(corridor);

  function addSubdivSegment(p0, p1, segs, out) {
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      out.push(
        p0.x + (p1.x - p0.x) * t0,
        p0.y + (p1.y - p0.y) * t0,
        p0.z + (p1.z - p0.z) * t0,
        p0.x + (p1.x - p0.x) * t1,
        p0.y + (p1.y - p0.y) * t1,
        p0.z + (p1.z - p0.z) * t1
      );
    }
  }

  const vertsA = [];
  const vertsB = [];
  const vertsAccent = [];

  for (let i = 0; i < CORRIDOR_DEPTH; i++) {
    const z = -i * 1.45;
    const w = 2.6 + (rng() - 0.5) * 0.25;
    const h = 2.2 + (rng() - 0.5) * 0.2;
    const tl = new THREE.Vector3(-w, h, z);
    const tr = new THREE.Vector3(w, h, z);
    const br = new THREE.Vector3(w, -h, z);
    const bl = new THREE.Vector3(-w, -h, z);
    addSubdivSegment(tl, tr, 10, vertsA);
    addSubdivSegment(tr, br, 10, vertsA);
    addSubdivSegment(br, bl, 10, vertsA);
    addSubdivSegment(bl, tl, 10, vertsA);

    // Impossible Escher staircase rungs across alternating frames
    if (i % 2 === 0) {
      for (let s = 0; s < 5; s++) {
        const fx = -1.6 + s * 0.55;
        const fy = -1.8 + s * 0.48;
        addSubdivSegment(
          new THREE.Vector3(fx, fy, z),
          new THREE.Vector3(fx + 0.55, fy, z - 0.72),
          4,
          vertsAccent
        );
        addSubdivSegment(
          new THREE.Vector3(fx, fy, z),
          new THREE.Vector3(fx, fy + 0.48, z),
          3,
          vertsAccent
        );
      }
    }

    if (i < CORRIDOR_DEPTH - 1) {
      const nz = -(i + 1) * 1.45;
      addSubdivSegment(tl, new THREE.Vector3(-w, h, nz), 6, vertsB);
      addSubdivSegment(tr, new THREE.Vector3(w, h, nz), 6, vertsB);
      addSubdivSegment(br, new THREE.Vector3(w, -h, nz), 6, vertsB);
      addSubdivSegment(bl, new THREE.Vector3(-w, -h, nz), 6, vertsB);
      if (SHOW_GRID) {
        for (let g = -1; g <= 1; g++) {
          addSubdivSegment(new THREE.Vector3(g * 1.2, -h, z), new THREE.Vector3(g * 1.2, -h, nz), 5, vertsB);
          addSubdivSegment(new THREE.Vector3(g * 1.2, h, z), new THREE.Vector3(g * 1.2, h, nz), 5, vertsB);
        }
      }
    }
  }

  function makeLines(arr, mat) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return new THREE.LineSegments(geo, mat);
  }
  corridor.add(makeLines(vertsA, lineMatA));
  corridor.add(makeLines(vertsB, lineMatB));
  corridor.add(makeLines(vertsAccent, accentMat));

  function applyPalette() {
    const p = getActivePalette();
    scene.background = new THREE.Color(p.bg);
    uniforms.uColor.value.set(p.lineA);
    uniforms.uColorAlt.value.set(p.lineB);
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
    fovIdx = (fovIdx + 1) % FOV_PRESETS.length;
    camera.fov = FOV_PRESETS[fovIdx];
    camera.updateProjectionMatrix();
    if (fovIdx === 0) {
      PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
      applyPalette();
    }
  });

  let frameCount = 0;
  let stopped = false;
  const startTime = performance.now();

  function animate(now) {
    if (stopped) return;
    requestAnimationFrame(animate);
    const t = ((now - startTime) * 0.001) * (ANIMATION_SPEED / 30);
    ptr.x += (ptr.tx - ptr.x) * 0.08;
    ptr.y += (ptr.ty - ptr.y) * 0.08;
    uniforms.uTime.value = t;
    uniforms.uPointer.value.set(ptr.x, ptr.y);

    camera.position.x = 0.35 + ptr.x * 1.1 + Math.sin(t * 0.35) * 0.3;
    camera.position.y = 0.15 + ptr.y * 0.8 + Math.cos(t * 0.28) * 0.25;
    camera.lookAt(ptr.x * 0.4, ptr.y * 0.3, -8.5);
    corridor.position.z = (t * 0.65) % 2.9;

    renderer.render(scene, camera);
    frameCount++;
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) stopped = true;
  }
  requestAnimationFrame(animate);
  // === INFO OVERLAY (toggled with I) ===
  (function setupInfoOverlay() {
    const meta = {"id":"1-8","title":"The Lying Blueprint (Perspective Hallucination)","prompt":"Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js architectural blueprint that warps into impossible Escher folds.","description":"A glowing blue architectural hallway drawn in crisp blueprint lines constantly bends, breathes, and warps like an impossible staircase. Straight lines curve and right angles twist out of shape so the room never quite sits still. Move your pointer to tilt the view, or click to cycle through wild camera distortions from wide fisheye to flattened zoom.","lewittNote":"Sol LeWitt relied on honest, straightforward geometry that always follows its own plan. A blueprint that bends and lies breaks the very rules it's supposed to show."};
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
