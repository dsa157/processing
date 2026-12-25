/**
 * Sketch 3-14: Self-Correcting Chaos (Annealing Lattice)
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js simulated annealing morphing random scatter into perfect grid."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === Parameters (with original suggested defaults) ===
  const SEED = 31427; // default: 31427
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
  const PIECE_COUNT = 64; // default: 64 (4x4x4)
  const CYCLE_SECONDS = 10.0; // default: 10.0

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
    // 1. LeWitt Bright Struts
    { bg: "#F4F1EA", fg: "#1C1C1E", colors: ["#E63946", "#FFB703", "#1F5EA8", "#2A9D8F"] },
    // 2. Constructivist Pop
    { bg: "#EFECE4", fg: "#1A1A1A", colors: ["#D93B2B", "#F2C12E", "#264653", "#E76F51"] },
    // 3. Swiss Studio
    { bg: "#EBEEF0", fg: "#1D262E", colors: ["#3E6B89", "#D16666", "#7FB069", "#E09F3E"] },
    // 4. Warm Minimal
    { bg: "#F3EAE0", fg: "#2B241E", colors: ["#C8553D", "#588B8B", "#F28F3B", "#4F3824"] },
    // 5. Night Lattice
    { bg: "#12141A", fg: "#F2EFE8", colors: ["#FF5E5B", "#00CECB", "#FFED66", "#9D75CB"] },
    // 6. Grayscale
    { bg: "#E6E6E6", fg: "#191919", colors: ["#222222", "#555555", "#888888", "#BBBBBB"] },
    // 7. Pure Black & White
    { bg: "#FFFFFF", fg: "#000000", colors: ["#000000", "#000000", "#FFFFFF", "#000000"] }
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
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(5.4, 4.2, 6.8);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const dir = new THREE.DirectionalLight(0xffffff, 0.9);
  dir.position.set(5, 8, 6);
  scene.add(dir);

  const root = new THREE.Group();
  scene.add(root);

  const strutGeo = new THREE.BoxGeometry(0.68, 0.22, 0.22);
  const blockGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  const mats = [0, 1, 2, 3].map(() => new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.12 }));

  const pieces = [];
  const spacing = 1.05;
  let idx = 0;
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      for (let z = 0; z < 4; z++) {
        const isStrut = idx % 2 === 0;
        const m = new THREE.Mesh(isStrut ? strutGeo : blockGeo, mats[idx % 4]);
        const target = new THREE.Vector3((x - 1.5) * spacing, (y - 1.5) * spacing, (z - 1.5) * spacing);
        const chaosPos = new THREE.Vector3((rng() - 0.5) * 6.8, (rng() - 0.5) * 6.8, (rng() - 0.5) * 6.8);
        const chaosRot = new THREE.Euler(rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2);
        const targetRot = new THREE.Euler(0, isStrut ? (idx % 3 === 0 ? Math.PI * 0.5 : 0) : 0, 0);
        m.position.copy(target);
        root.add(m);
        pieces.push({
          mesh: m,
          target,
          chaosPos,
          chaosRot,
          targetRot,
          phase: rng() * Math.PI * 2,
          freq: 1.5 + rng() * 2.5
        });
        idx++;
      }
    }
  }

  let guideBox = null;
  if (SHOW_GRID) {
    guideBox = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(spacing * 4, spacing * 4, spacing * 4)),
      new THREE.LineBasicMaterial({ transparent: true, opacity: 0.22 })
    );
    root.add(guideBox);
  }

  function applyPalette() {
    const active = getActiveColors();
    scene.background = new THREE.Color(active.bg);
    for (let i = 0; i < 4; i++) mats[i].color.set(active.colors[i]);
    if (guideBox) guideBox.material.color.set(active.fg);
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

  let thermalBoost = 0;
  renderer.domElement.addEventListener("click", (e) => {
    if (e.target !== renderer.domElement) return;
    thermalBoost = 1.0;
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
    const u = (t % CYCLE_SECONDS) / CYCLE_SECONDS;

    // Annealing temperature curve: hot scatter -> exponential cool -> stillness hold -> spike
    let temp = 0;
    if (u < 0.12) {
      temp = u / 0.12;
    } else if (u < 0.72) {
      const k = (u - 0.12) / 0.6;
      temp = Math.pow(1.0 - k, 2.4);
    } else {
      temp = 0.0;
    }
    thermalBoost = Math.max(0, thermalBoost - dt * 0.7);
    const T = Math.min(1, temp + thermalBoost);

    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      const jitter = new THREE.Vector3(
        Math.sin(t * p.freq + p.phase),
        Math.cos(t * (p.freq * 1.1) - p.phase),
        Math.sin(t * (p.freq * 0.9) + p.phase * 0.7)
      ).multiplyScalar(T * 0.45);
      p.mesh.position.lerpVectors(p.target, p.chaosPos, T).add(jitter);
      p.mesh.rotation.x = THREE.MathUtils.lerp(p.targetRot.x, p.chaosRot.x + t * p.freq * 0.4, T);
      p.mesh.rotation.y = THREE.MathUtils.lerp(p.targetRot.y, p.chaosRot.y + t * p.freq * 0.3, T);
      p.mesh.rotation.z = THREE.MathUtils.lerp(p.targetRot.z, p.chaosRot.z + t * p.freq * 0.5, T);
    }

    root.rotation.y = t * 0.22;
    root.rotation.x = Math.sin(t * 0.18) * 0.18;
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
    titleEl.textContent = "3-14 · Self-Correcting Chaos (Annealing Lattice)";
    titleEl.style.cssText = "font-weight:700;font-size:13px;margin-bottom:6px;color:#ffffff;";

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js simulated annealing morphing random scatter into perfect grid.";
    promptEl.style.cssText = "font-size:11px;font-style:italic;color:rgba(215,220,232,0.85);margin-bottom:8px;";

    const descEl = document.createElement("div");
    descEl.textContent = "Sixty-four bright 3D blocks and bars start out tumbling wildly through the air with motion trails. Slowly they calm down and snap into a neat, balanced grid. After resting for a moment, they burst apart and do it all over again.";
    descEl.style.cssText = "font-size:11.5px;color:rgba(235,237,242,0.9);margin-bottom:10px;";

    const meta = { lewittNote: "Sol LeWitt started with calm, fixed rules and never wanted drama or mess. He would never blow his neat grid apart into wild chaos just to watch it snap back together." };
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
