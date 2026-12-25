/*
 * 6-5. Quine Cube Matrix (Code = Geometry)
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D voxel quine whose faces encode its own build rules."
 * Version: 2026.12.25.12.05.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 6052027; // Default: 6052027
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

  const CUBE_DIM = 6; // Default: 6
  const BEAT_FRAMES = 55; // Default: 55
  const VOXEL_SPACING = 0.72; // Default: 0.72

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
    // 0: De Stijl Quine (Adobe Kuler)
    { bg: "#F4F1EA", fg: "#181818", colors: ["#D62828", "#1D4E89", "#F2C14E", "#2B2D42", "#EDF2F4"] },
    // 1: Bauhaus Kinetic (Adobe Kuler)
    { bg: "#EFECE6", fg: "#1E1E1E", colors: ["#E63946", "#457B9D", "#F4A261", "#2A9D8F", "#264653"] },
    // 2: Swiss Concrete (Adobe Kuler)
    { bg: "#ECEFF1", fg: "#1A1F24", colors: ["#C85A32", "#3D5A80", "#E0A458", "#5C6B73", "#293241"] },
    // 3: Studio Primary (Adobe Kuler)
    { bg: "#F7F5F0", fg: "#141414", colors: ["#B23A48", "#2F4858", "#D9A441", "#4A7C59", "#6D597A"] },
    // 4: Obsidian Neon (Adobe Kuler)
    { bg: "#141619", fg: "#F2F4F8", colors: ["#FF4D4D", "#3A86FF", "#FFBE0B", "#06D6A0", "#8338EC"] },
    // 5: Grayscale
    { bg: "#F0F0F0", fg: "#1A1A1A", colors: ["#222222", "#555555", "#888888", "#BBBBBB", "#DDDDDD"] },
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
  const camera = new THREE.PerspectiveCamera(38, initSize.w / initSize.h, 0.1, 100);
  camera.position.set(7.5, 6.2, 9.2);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
  dirLight.position.set(10, 14, 10);
  scene.add(dirLight);

  if (SHOW_GRID) {
    const gh = new THREE.GridHelper(10, 10, 0x888888, 0xcccccc);
    gh.position.y = -3.2;
    scene.add(gh);
  }

  // === 6x6x6 VOXEL QUINE ===
  const totalVoxels = CUBE_DIM * CUBE_DIM * CUBE_DIM;
  // Opcode per voxel: 0 = empty, 1 = EXTRUDE, 2 = CARVE, 3 = ROTATE, 4 = MIRROR
  const voxels = new Uint8Array(totalVoxels);
  const scales = new Float32Array(totalVoxels);

  function vIdx(x, y, z) {
    return (z * CUBE_DIM + y) * CUBE_DIM + x;
  }

  for (let z = 0; z < CUBE_DIM; z++) {
    for (let y = 0; y < CUBE_DIM; y++) {
      for (let x = 0; x < CUBE_DIM; x++) {
        const isShell = x === 0 || x === CUBE_DIM - 1 || y === 0 || y === CUBE_DIM - 1 || z === 0 || z === CUBE_DIM - 1;
        const val = isShell ? (rng() < 0.78 ? 1 + Math.floor(rng() * 4) : 0) : (rng() < 0.35 ? 1 + Math.floor(rng() * 4) : 0);
        voxels[vIdx(x, y, z)] = val;
        scales[vIdx(x, y, z)] = val > 0 ? 1 : 0;
      }
    }
  }

  const cubeGroup = new THREE.Group();
  scene.add(cubeGroup);

  const boxGeo = new THREE.BoxGeometry(0.62, 0.62, 0.62);
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0.08 });
  const instMesh = new THREE.InstancedMesh(boxGeo, boxMat, totalVoxels);
  cubeGroup.add(instMesh);

  const dummy = new THREE.Object3D();
  const colTmp = new THREE.Color();
  const half = (CUBE_DIM - 1) * 0.5;

  function applyPalette() {
    const pal = getPalette();
    scene.background = new THREE.Color(pal.bg);
    for (let i = 0; i < totalVoxels; i++) {
      const op = voxels[i];
      colTmp.set(op > 0 ? pal.colors[(op - 1) % pal.colors.length] : pal.bg);
      instMesh.setColorAt(i, colTmp);
    }
    if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
  }
  applyPalette();

  let targetRotY = 0;
  let targetRotX = 0;

  // Execute front face (z = CUBE_DIM - 1) as program on the 3D array, then rotate
  function executeFrontFaceProgram() {
    const next = new Uint8Array(voxels);
    for (let y = 0; y < CUBE_DIM; y++) {
      for (let x = 0; x < CUBE_DIM; x++) {
        const op = voxels[vIdx(x, y, CUBE_DIM - 1)];
        if (op === 1) {
          // EXTRUDE: copy column forward
          for (let z = 0; z < CUBE_DIM - 1; z++) {
            next[vIdx(x, y, z)] = voxels[vIdx(x, y, z + 1)] || 1;
          }
        } else if (op === 2) {
          // CARVE: hollow middle layer
          next[vIdx(x, y, 2)] = 0;
          next[vIdx(x, y, 3)] = 0;
        } else if (op === 3) {
          // ROTATE: 90 deg in XY for this cell's depth
          const rx = CUBE_DIM - 1 - y;
          const ry = x;
          next[vIdx(rx, ry, CUBE_DIM - 1)] = (op % 4) + 1;
        } else if (op === 4) {
          // MIRROR: flip X
          const mx = CUBE_DIM - 1 - x;
          next[vIdx(mx, y, 0)] = voxels[vIdx(x, y, CUBE_DIM - 1)];
        }
      }
    }
    // Rotate voxel array 90 deg around Y so side face becomes the new front face
    for (let z = 0; z < CUBE_DIM; z++) {
      for (let y = 0; y < CUBE_DIM; y++) {
        for (let x = 0; x < CUBE_DIM; x++) {
          voxels[vIdx(x, y, z)] = next[vIdx(z, y, CUBE_DIM - 1 - x)];
        }
      }
    }
    targetRotY += Math.PI / 2;
    applyPalette();
  }

  // Pointer drag orbit + click palette cycle
  let isDragging = false;
  let dragMoved = false;
  let prevX = 0;
  let prevY = 0;
  let userYaw = 0;
  let userPitch = 0;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragMoved = false;
    prevX = e.clientX;
    prevY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
    userYaw += dx * 0.01;
    userPitch = Math.max(-1.0, Math.min(1.0, userPitch + dy * 0.01));
    prevX = e.clientX;
    prevY = e.clientY;
  });
  window.addEventListener("pointerup", () => {
    isDragging = false;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement || dragMoved) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  function handleResize() {
    const { w, h } = getCanvasSize();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  let frame = 0;
  function animate() {
    if (SAVE_FRAMES && frame >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    if (frame > 0 && frame % BEAT_FRAMES === 0) {
      executeFrontFaceProgram();
    }

    for (let z = 0; z < CUBE_DIM; z++) {
      for (let y = 0; y < CUBE_DIM; y++) {
        for (let x = 0; x < CUBE_DIM; x++) {
          const i = vIdx(x, y, z);
          const targetS = voxels[i] > 0 ? 1.0 : 0.001;
          scales[i] += (targetS - scales[i]) * 0.14;
          dummy.position.set((x - half) * VOXEL_SPACING, (y - half) * VOXEL_SPACING, (z - half) * VOXEL_SPACING);
          dummy.scale.setScalar(scales[i]);
          dummy.updateMatrix();
          instMesh.setMatrixAt(i, dummy.matrix);
        }
      }
    }
    instMesh.instanceMatrix.needsUpdate = true;

    cubeGroup.rotation.y += (targetRotY + userYaw - cubeGroup.rotation.y) * 0.09;
    cubeGroup.rotation.x += (targetRotX + userPitch - cubeGroup.rotation.x) * 0.09;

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

    const INFO_TITLE = "6-5. Quine Cube Matrix (Code = Geometry)";
    const INFO_PROMPT = "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D voxel quine whose faces encode its own build rules.";
    const INFO_DESC = "A big cube of small blocks displays flat colored tiles across its front face that act as its own instructions. On every beat, those colors tell the cube where to push blocks out, carve holes, spin, or mirror itself, then it turns a new side forward to repeat the process. Drag to spin the cube and inspect all six sides.";
    const INFO_LEWITT = "Sol LeWitt kept his written rules separate and untouchable from the finished sculpture. Here, the sculpture itself is the rulebook—reading its own blocks to rewrite its instructions and reshape itself.";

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
