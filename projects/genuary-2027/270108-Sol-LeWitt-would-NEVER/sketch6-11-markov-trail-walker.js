/*
 * 6-11. Markov Matrix That Learns From Its Own Trail
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D geometric walker updating its own Markov probabilities."
 * Version: 2026.12.25.12.05.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 6112027; // Default: 6112027
  const MAX_WIDTH = 800; // Default: 800
  const MAX_HEIGHT = 800; // Default: 800
  const PADDING = 40; // Default: 40
  const INVERT_BG = false; // Default: false
  const MAX_FRAMES = 900; // Default: 900
  const SAVE_FRAMES = false; // Default: false
  const ANIMATION_SPEED = 30; // Default: 30
  const RECORD_VIDEO = false; // Default: false
  let PALETTE_INDEX = 0; // Default: 0
  const SHOW_GRID = false; // Default: false

  const TRAIL_MAX = 260; // Default: 260
  const STEP_FRAMES = 3; // Default: 3
  const BOUND_GRID = 8; // Default: 8

  // === PRNG (Mulberry32) ===
  function createPRNG(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = createPRNG(SEED);

  // === PALETTES ===
  const PALETTES = [
    // 0: Isometric Paper (Adobe Kuler)
    { bg: "#F4F1EA", fg: "#1C1B18", colors: ["#D62828", "#1D4E89", "#E6B422", "#2A9D8F", "#2B2D42"] },
    // 1: Blueprint Slate (Adobe Kuler)
    { bg: "#EDF2F4", fg: "#14213D", colors: ["#E63946", "#1D3557", "#457B9D", "#F4A261", "#264653"] },
    // 2: Terracotta Ink (Adobe Kuler)
    { bg: "#F5EFE6", fg: "#262220", colors: ["#C85A32", "#2F4858", "#D9A441", "#8AB17D", "#6D597A"] },
    // 3: Obsidian Ribbon (Adobe Kuler)
    { bg: "#141619", fg: "#F2F4F8", colors: ["#FF4D4D", "#3A86FF", "#FFBE0B", "#06D6A0", "#8338EC"] },
    // 4: Kyoto Ochre (Adobe Kuler)
    { bg: "#F2EFE9", fg: "#1F1D1A", colors: ["#9B2226", "#005F73", "#CA6702", "#0A9396", "#BB3E03"] },
    // 5: Grayscale
    { bg: "#F0F0F0", fg: "#1A1A1A", colors: ["#222222", "#525252", "#828282", "#B2B2B2", "#D4D4D4"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", colors: ["#000000", "#000000", "#000000", "#000000", "#000000"] }
  ];

  function getPalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p.fg : p.bg,
      fg: INVERT_BG ? p.bg : p.fg,
      colors: p.colors
    };
  }

  function getCanvasSize() {
    const isMobile =
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true";
    if (isMobile) return { w: 480, h: 800 };
    const w = Math.min(MAX_WIDTH, window.innerWidth - PADDING * 2);
    const h = Math.min(MAX_HEIGHT, window.innerHeight - PADDING * 2);
    return { w: Math.max(320, w), h: Math.max(320, h) };
  }

  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    const existing = container.querySelector("canvas");
    if (existing) existing.remove();
  }

  const initSize = getCanvasSize();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(initSize.w, initSize.h);
  container.appendChild(renderer.domElement);

  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const frustum = 15;
  const aspect = initSize.w / initSize.h;
  const camera = new THREE.OrthographicCamera(
    (-frustum * aspect) / 2,
    (frustum * aspect) / 2,
    frustum / 2,
    -frustum / 2,
    0.1,
    100
  );
  camera.position.set(14, 14, 14);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.78));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.55);
  dirLight.position.set(10, 18, 8);
  scene.add(dirLight);

  if (SHOW_GRID) {
    const gh = new THREE.GridHelper(16, 16, 0x888888, 0xcccccc);
    scene.add(gh);
  }

  // 4-state Markov transition matrix (states: 0=+X, 1=+Z, 2=-X, 3=-Z)
  const markov = [
    [0.25, 0.25, 0.25, 0.25],
    [0.25, 0.25, 0.25, 0.25],
    [0.25, 0.25, 0.25, 0.25],
    [0.25, 0.25, 0.25, 0.25]
  ];
  const DIRS = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 0, -1)
  ];

  let curState = 0;
  let gx = 0;
  let gy = 0;
  let gz = 0;
  let hoverAntiHebbian = false;

  const segGeo = new THREE.BoxGeometry(0.92, 0.18, 0.32);
  const segMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.08 });
  const trailMesh = new THREE.InstancedMesh(segGeo, segMat, TRAIL_MAX);
  scene.add(trailMesh);

  const dummy = new THREE.Object3D();
  const colTmp = new THREE.Color();
  let trailCursor = 0;
  const trailStates = new Uint8Array(TRAIL_MAX);

  // Initialize hidden instances
  dummy.scale.set(0.001, 0.001, 0.001);
  dummy.updateMatrix();
  for (let i = 0; i < TRAIL_MAX; i++) trailMesh.setMatrixAt(i, dummy.matrix);
  trailMesh.instanceMatrix.needsUpdate = true;

  function applyPalette() {
    const pal = getPalette();
    scene.background = new THREE.Color(pal.bg);
    for (let i = 0; i < TRAIL_MAX; i++) {
      colTmp.set(pal.colors[trailStates[i] % pal.colors.length]);
      trailMesh.setColorAt(i, colTmp);
    }
    if (trailMesh.instanceColor) trailMesh.instanceColor.needsUpdate = true;
  }
  applyPalette();

  function stepWalker() {
    // Sample next state from Markov row
    const row = markov[curState];
    const r = rng();
    let acc = 0;
    let nextState = 0;
    for (let i = 0; i < 4; i++) {
      acc += row[i];
      if (r <= acc) {
        nextState = i;
        break;
      }
    }

    // Hebbian or anti-Hebbian self-modification
    const reinforce = hoverAntiHebbian ? -0.14 : 0.12;
    row[nextState] = Math.max(0.04, Math.min(0.88, row[nextState] + reinforce));
    // Normalize row
    let sum = row[0] + row[1] + row[2] + row[3];
    for (let i = 0; i < 4; i++) row[i] /= sum;

    // Anti-boredom decay if locked too tightly
    if (row[nextState] > 0.8) {
      for (let i = 0; i < 4; i++) row[i] = 0.25;
    }

    const d = DIRS[nextState];
    const prevX = gx;
    const prevZ = gz;
    gx += d.x;
    gz += d.z;
    if (Math.abs(gx) > BOUND_GRID || Math.abs(gz) > BOUND_GRID) {
      gx = 0;
      gz = 0;
      gy = ((gy + 1) % 5) - 2;
    }

    // Place ribbon segment
    dummy.position.set((prevX + gx) * 0.45, gy * 0.45, (prevZ + gz) * 0.45);
    dummy.rotation.set(0, nextState % 2 === 0 ? 0 : Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trailMesh.setMatrixAt(trailCursor, dummy.matrix);
    trailStates[trailCursor] = nextState;

    const pal = getPalette();
    colTmp.set(pal.colors[nextState % pal.colors.length]);
    trailMesh.setColorAt(trailCursor, colTmp);

    trailCursor = (trailCursor + 1) % TRAIL_MAX;
    trailMesh.instanceMatrix.needsUpdate = true;
    if (trailMesh.instanceColor) trailMesh.instanceColor.needsUpdate = true;
    curState = nextState;
  }

  renderer.domElement.addEventListener("pointerenter", () => {
    hoverAntiHebbian = true;
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    hoverAntiHebbian = false;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  function handleResize() {
    const { w, h } = getCanvasSize();
    const asp = w / h;
    camera.left = (-frustum * asp) / 2;
    camera.right = (frustum * asp) / 2;
    camera.top = frustum / 2;
    camera.bottom = -frustum / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  let frame = 0;
  function animate() {
    if (SAVE_FRAMES && frame >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    if (frame % STEP_FRAMES === 0) {
      stepWalker();
    }

    renderer.render(scene, camera);
    frame++;
  }

  animate();

  // === INFO OVERLAY (toggled with I) ===
  {
    const infoContainer = document.getElementById("canvas-container") || document.body;
    infoContainer.style.position = "relative";

    const existingBtn = document.getElementById("cc-info-btn");
    if (existingBtn) existingBtn.remove();
    const existingOverlay = document.getElementById("cc-info-overlay");
    if (existingOverlay) existingOverlay.remove();

    const INFO_TITLE = "6-11. Markov Matrix That Learns From Its Own Trail";
    const INFO_PROMPT = "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D geometric walker updating its own Markov probabilities.";
    const INFO_DESC = "A 3D ribbon glides across a grid, changing its own habits with every step it takes. It gets caught in tight repeating loops, then breaks free into long straight lines across the open space. Move your cursor over the canvas to flip whether it repeats favorite turns or avoids them.";
    const INFO_LEWITT = "Sol LeWitt’s written rules never changed once a drawing began. Here, every step the pen takes rewrites its own instructions for where to move next.";

    const infoBtn = document.createElement("button");
    infoBtn.id = "cc-info-btn";
    infoBtn.type = "button";
    infoBtn.textContent = "I · Info";
    infoBtn.setAttribute("aria-expanded", "false");
    infoBtn.setAttribute("aria-controls", "cc-info-overlay");
    Object.assign(infoBtn.style, {
      position: "absolute",
      top: "12px",
      left: "12px",
      zIndex: "20",
      padding: "5px 10px",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "11px",
      letterSpacing: "0.04em",
      color: "#F4F1EA",
      background: "rgba(20, 20, 20, 0.72)",
      border: "1px solid rgba(255, 255, 255, 0.18)",
      borderRadius: "4px",
      cursor: "pointer",
      backdropFilter: "blur(6px)",
      WebkitBackdropFilter: "blur(6px)",
      userSelect: "none",
    });

    const infoOverlay = document.createElement("div");
    infoOverlay.id = "cc-info-overlay";
    Object.assign(infoOverlay.style, {
      position: "absolute",
      top: "44px",
      left: "12px",
      zIndex: "21",
      maxWidth: "340px",
      padding: "14px 16px",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: "12px",
      lineHeight: "1.5",
      color: "#F4F1EA",
      background: "rgba(18, 18, 18, 0.88)",
      border: "1px solid rgba(255, 255, 255, 0.16)",
      borderRadius: "6px",
      boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      display: "none",
    });

    const titleEl = document.createElement("div");
    titleEl.textContent = INFO_TITLE;
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#FFFFFF",
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: " + INFO_PROMPT;
    Object.assign(promptEl.style, {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "11px",
      fontStyle: "italic",
      color: "#CFCBC2",
      marginBottom: "8px",
    });

    const descEl = document.createElement("div");
    descEl.textContent = INFO_DESC;
    Object.assign(descEl.style, {
      color: "#E8E4DC",
      marginBottom: "10px",
    });

    const lewittEl = document.createElement("div");
    Object.assign(lewittEl.style, {
      color: "#D8D2C5",
      marginBottom: "10px",
      paddingTop: "8px",
      borderTop: "1px solid rgba(255, 255, 255, 0.10)",
    });
    const lewittLabel = document.createElement("div");
    lewittLabel.textContent = "Why Sol LeWitt would never / couldn’t yet:";
    Object.assign(lewittLabel.style, {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "10px",
      letterSpacing: "0.04em",
      color: "#E0A86B",
      marginBottom: "3px",
      textTransform: "uppercase",
    });
    const lewittBody = document.createElement("div");
    lewittBody.textContent = INFO_LEWITT;
    lewittEl.appendChild(lewittLabel);
    lewittEl.appendChild(lewittBody);

    const footerEl = document.createElement("div");
    footerEl.textContent = "Press I to close · Click canvas to cycle palette";
    Object.assign(footerEl.style, {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "10px",
      color: "#A8A39A",
      borderTop: "1px solid rgba(255, 255, 255, 0.12)",
      paddingTop: "8px",
    });

    infoOverlay.appendChild(titleEl);
    infoOverlay.appendChild(promptEl);
    infoOverlay.appendChild(descEl);
    infoOverlay.appendChild(lewittEl);
    infoOverlay.appendChild(footerEl);

    function toggleInfoOverlay() {
      const open = infoOverlay.style.display === "none";
      infoOverlay.style.display = open ? "block" : "none";
      infoBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    infoBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    infoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleInfoOverlay();
    });
    infoOverlay.addEventListener("pointerdown", (e) => e.stopPropagation());
    infoOverlay.addEventListener("click", (e) => e.stopPropagation());

    window.addEventListener("keydown", (e) => {
      const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "i" || e.key === "I") {
        toggleInfoOverlay();
      }
    });

    infoContainer.appendChild(infoBtn);
    infoContainer.appendChild(infoOverlay);
  }
})();
