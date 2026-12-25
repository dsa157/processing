/**
 * Sketch 3-11: Constraint Wildcard: Straight Lines Forming a Human Gesture
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js straight parallel lines bending optically into an expressive wave."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === Parameters (with original suggested defaults) ===
  const SEED = 31127; // default: 31127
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
  const ROD_COUNT = 120; // default: 120
  const ROD_LENGTH = 5.4; // default: 5.4

  function createRng(seed) {
    let state = seed >>> 0;
    return function () {
      state += 0x6d2b79f5;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const seedOffset = createRng(SEED)() * Math.PI * 2;

  const PALETTES = [
    // 1. Minimalist Obsidian & White
    { bg: "#141619", fg: "#F5F4F0", colors: ["#F5F4F0", "#A6ACB2", "#D94E3B"] },
    // 2. Gallery Chalk & Charcoal
    { bg: "#F2EFE9", fg: "#1D1D1B", colors: ["#1D1D1B", "#6B6862", "#B84A27"] },
    // 3. Prussian Night
    { bg: "#0F1D2B", fg: "#EBF2F7", colors: ["#EBF2F7", "#7FA0BA", "#E09F3E"] },
    // 4. Terracotta Wall
    { bg: "#2B1B17", fg: "#F6ECE6", colors: ["#F6ECE6", "#C89F91", "#F4A261"] },
    // 5. Sage Studio
    { bg: "#1A2420", fg: "#EEF3F0", colors: ["#EEF3F0", "#8DA399", "#E9C46A"] },
    // 6. Grayscale
    { bg: "#202020", fg: "#EAEAEA", colors: ["#EAEAEA", "#999999", "#555555"] },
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
  renderer.outputEncoding = THREE.sRGBEncoding;
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0.3, 8.6);

  // Strictly straight rigid rectangular rods (zero curves)
  const rodGeo = new THREE.BoxGeometry(0.032, ROD_LENGTH, 0.032);
  const rodMat = new THREE.MeshBasicMaterial({ color: 0xf5f4f0 });
  const rods = [];
  const wallGroup = new THREE.Group();
  scene.add(wallGroup);

  const spanX = 7.4;
  for (let i = 0; i < ROD_COUNT; i++) {
    const u = i / (ROD_COUNT - 1);
    const x = (u - 0.5) * spanX;
    const mat = rodMat.clone();
    const m = new THREE.Mesh(rodGeo, mat);
    m.position.set(x, 0, 0);
    m.userData = { u, x };
    wallGroup.add(m);
    rods.push(m);
  }

  let baseRule = null;
  if (SHOW_GRID) {
    const ruleGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-4.0, -ROD_LENGTH * 0.52, -0.2),
      new THREE.Vector3(4.0, -ROD_LENGTH * 0.52, -0.2),
      new THREE.Vector3(-4.0, ROD_LENGTH * 0.52, -0.2),
      new THREE.Vector3(4.0, ROD_LENGTH * 0.52, -0.2)
    ]);
    baseRule = new THREE.LineSegments(ruleGeo, new THREE.LineBasicMaterial({ transparent: true, opacity: 0.25 }));
    wallGroup.add(baseRule);
  }

  function applyPalette() {
    const active = getActiveColors();
    scene.background = new THREE.Color(active.bg);
    if (baseRule) baseRule.material.color.set(active.fg);
    const cA = new THREE.Color(active.colors[0]);
    const cB = new THREE.Color(active.colors[1]);
    for (let i = 0; i < rods.length; i++) {
      const f = Math.abs(Math.sin((i / ROD_COUNT) * Math.PI));
      rods[i].material.color.copy(cB).lerp(cA, f);
    }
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

  let vortexX = 0;
  let vortexY = 0;
  let isDragging = false;
  let dragMoved = false;
  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.target !== renderer.domElement) return;
    isDragging = true;
    dragMoved = false;
  });
  window.addEventListener("pointerup", () => { isDragging = false; });
  window.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    vortexX = (((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1) * 3.8;
    vortexY = (-(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)) * 2.0;
    if (isDragging) dragMoved = true;
  });
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement || dragMoved) return;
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
    const active = getActiveColors();
    const colA = new THREE.Color(active.colors[0]);
    const colB = new THREE.Color(active.colors[1]);
    const colC = new THREE.Color(active.colors[2]);

    for (let i = 0; i < rods.length; i++) {
      const m = rods[i];
      const u = m.userData.u;
      const x = m.userData.x;
      const dVortex = Math.abs(x - vortexX);
      const vortexInfl = Math.exp(-(dVortex * dVortex) / 2.2) * (isDragging ? 1.5 : 0.65);

      const wave = Math.sin(u * Math.PI * 3.0 - t * 1.65 + seedOffset);
      const twist = Math.cos(u * Math.PI * 5.0 + t * 0.9) * 0.28;
      const rotZ = wave * 0.42 + vortexInfl * Math.sign(x - vortexX + 0.001) * 0.55;
      const rotX = twist * 0.65 + vortexInfl * vortexY * 0.22;

      m.rotation.z = rotZ;
      m.rotation.x = rotX;
      m.position.z = Math.sin(u * Math.PI * 2.0 - t * 1.3 + seedOffset) * 0.95;

      // Optical thickness / chiaroscuro value modulation
      const thick = 0.65 + 1.45 * (0.5 + 0.5 * wave) + vortexInfl * 0.6;
      m.scale.set(thick, 1.0 + 0.08 * wave, thick);

      const shade = 0.5 + 0.5 * Math.sin(u * Math.PI * 3.0 - t * 1.65 + seedOffset + 0.8);
      m.material.color.copy(colB).lerp(colA, shade);
      if (vortexInfl > 0.75) {
        m.material.color.lerp(colC, Math.min(1, (vortexInfl - 0.75) * 0.8));
      }
    }

    wallGroup.rotation.y = Math.sin(t * 0.22) * 0.28 + vortexX * 0.04;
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
    titleEl.textContent = "3-11 · Constraint Wildcard: Straight Lines Forming a Human Gesture";
    titleEl.style.cssText = "font-weight:700;font-size:13px;margin-bottom:6px;color:#ffffff;";

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js straight parallel lines bending optically into an expressive wave.";
    promptEl.style.cssText = "font-size:11px;font-style:italic;color:rgba(215,220,232,0.85);margin-bottom:8px;";

    const descEl = document.createElement("div");
    descEl.textContent = "A wall of 120 straight vertical rods ripples in slow waves, turning and shifting so they look like sweeping curves even though every piece stays straight. Drag across the screen to pull a swirling ripple through the rods.";
    descEl.style.cssText = "font-size:11.5px;color:rgba(235,237,242,0.9);margin-bottom:10px;";

    const meta = { lewittNote: "Sol LeWitt used straight lines to keep emotion and personal brushwork out of his art. He would never spin them into a wild, dramatic swirl controlled by your hand." };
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
