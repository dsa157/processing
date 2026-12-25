/**
 * 5-15: Gravity vs. Grid (Physics Interrupt)
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js modular cubes oscillating between Cartesian grid and gravity."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 51508; // default: 51508
  const MAX_WIDTH = 800; // default: 800
  const MAX_HEIGHT = 800; // default: 800
  const PADDING = 40; // default: 40
  const INVERT_BG = false; // default: false
  const MAX_FRAMES = 900; // default: 900
  const SAVE_FRAMES = false; // default: false
  const ANIMATION_SPEED = 30; // default: 30
  const RECORD_VIDEO = false; // default: false
  let PALETTE_INDEX = 0; // default: 0
  const SHOW_GRID = false; // default: false

  const MATRIX_DIM = 4; // default: 4
  const CUBE_SIZE = 0.82; // default: 0.82
  const GRID_SPACING = 1.32; // default: 1.32
  const GRAVITY = -16.5; // default: -16.5
  const FLOOR_Y = -3.8; // default: -3.8
  const INTERRUPT_PERIOD = 4.2; // default: 4.2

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
  const rand = createPRNG(SEED);

  // === PALETTES ===
  const PALETTES = [
    // 0: Gallery Plaster (Adobe Kuler)
    { bg: "#F3F0EA", fg: "#1C1C1C", accents: ["#E8E4DC", "#D6402E", "#24578F", "#E2B13C"] },
    // 1: Brutalist Concrete (Adobe Kuler)
    { bg: "#EAE7E1", fg: "#202020", accents: ["#D8D3C8", "#B93B2A", "#304C6D", "#C99A3B"] },
    // 2: Warm Studio (Adobe Kuler)
    { bg: "#F7F3EC", fg: "#181818", accents: ["#ECE6DA", "#C84B31", "#2D4263", "#ECDBBA"] },
    // 3: Nordic Minimal (Adobe Kuler)
    { bg: "#EEF1F3", fg: "#1A1E24", accents: ["#DCE2E7", "#D95D39", "#355C7D", "#F6B93B"] },
    // 4: Primary Slate (Adobe Kuler)
    { bg: "#F2EFE9", fg: "#141414", accents: ["#E0DCD3", "#E63946", "#1D3557", "#457B9D"] },
    // 5: Grayscale
    { bg: "#ECECEC", fg: "#1A1A1A", accents: ["#D4D4D4", "#8C8C8C", "#525252", "#B5B5B5"] },
    // 6: Pure B&W
    { bg: "#FFFFFF", fg: "#000000", accents: ["#FFFFFF", "#000000", "#FFFFFF", "#000000"] }
  ];

  function getActiveColors() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p.fg : p.bg,
      fg: INVERT_BG ? p.bg : p.fg,
      accents: p.accents
    };
  }

  // === RESPONSIVE SIZING ===
  function isMobileView() {
    return (
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true"
    );
  }

  function getCanvasSize() {
    if (isMobileView()) return { width: 480, height: 800 };
    const maxW = Math.min(window.innerWidth || MAX_WIDTH, MAX_WIDTH);
    const maxH = Math.min(window.innerHeight || MAX_HEIGHT, MAX_HEIGHT);
    const side = Math.max(320, Math.min(maxW, maxH));
    return { width: side, height: side };
  }

  // === SCENE & RENDERER ===
  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    while (container.firstChild) container.removeChild(container.firstChild);
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(8.2, 4.6, 10.5);
  camera.lookAt(0, -0.4, 0);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 0.78);
  keyLight.position.set(8, 14, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  scene.add(keyLight);

  // Invisible shadow-receiving plinth
  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.18 });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = FLOOR_Y;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const gridHelper = new THREE.GridHelper(10, 10, 0x888888, 0xcccccc);
  gridHelper.position.y = FLOOR_Y + 0.01;
  gridHelper.visible = SHOW_GRID;
  scene.add(gridHelper);

  // === CUBES ===
  const cubeGeo = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
  const edgeGeo = new THREE.EdgesGeometry(cubeGeo);
  const edgeMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.35 });

  const cubes = [];
  const cubeGroup = new THREE.Group();
  scene.add(cubeGroup);

  const halfOffset = ((MATRIX_DIM - 1) * GRID_SPACING) / 2;

  for (let ix = 0; ix < MATRIX_DIM; ix++) {
    for (let iy = 0; iy < MATRIX_DIM; iy++) {
      for (let iz = 0; iz < MATRIX_DIM; iz++) {
        const accentIdx = rand() < 0.72 ? 0 : 1 + Math.floor(rand() * 3);
        const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.04 });
        const mesh = new THREE.Mesh(cubeGeo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const wire = new THREE.LineSegments(edgeGeo, edgeMat);
        mesh.add(wire);

        const home = new THREE.Vector3(
          ix * GRID_SPACING - halfOffset,
          iy * GRID_SPACING - halfOffset + 0.7,
          iz * GRID_SPACING - halfOffset
        );
        mesh.position.copy(home);
        cubeGroup.add(mesh);

        cubes.push({
          mesh,
          mat,
          accentIdx,
          home,
          vel: new THREE.Vector3(),
          angVel: new THREE.Vector3(),
          falling: false,
          fallTimer: 0
        });
      }
    }
  }

  function applyPalette() {
    const colors = getActiveColors();
    scene.background = new THREE.Color(colors.bg);
    edgeMat.color.set(colors.fg);
    for (let i = 0; i < cubes.length; i++) {
      cubes[i].mat.color.set(colors.accents[cubes[i].accentIdx % colors.accents.length]);
    }
  }
  applyPalette();

  // === GRAVITY INTERRUPT TRIGGER ===
  function triggerGravityPulse(center, radius) {
    for (let i = 0; i < cubes.length; i++) {
      const c = cubes[i];
      if (c.mesh.position.distanceTo(center) <= radius) {
        c.falling = true;
        c.fallTimer = 2.1 + rand() * 1.1;
        c.vel.set((rand() - 0.5) * 2.4, (rand() - 0.2) * 1.8, (rand() - 0.5) * 2.4);
        c.angVel.set((rand() - 0.5) * 5.0, (rand() - 0.5) * 5.0, (rand() - 0.5) * 5.0);
      }
    }
  }

  // === INTERACTION ===
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;

    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(cubeGroup.children, false);
    if (hits.length > 0) {
      triggerGravityPulse(hits[0].point, 3.2);
    } else {
      triggerGravityPulse(new THREE.Vector3(0, 0.5, 0), 3.0);
    }
  });

  // === RESIZE ===
  function handleResize() {
    const { width, height } = getCanvasSize();
    renderer.setSize(width, height);
    camera.aspect = width / height;
    const scale = width < height ? 1.38 : 1.0;
    camera.position.set(8.2 * scale, 4.6 * scale, 10.5 * scale);
    camera.lookAt(0, -0.4, 0);
    camera.updateProjectionMatrix();
  }
  handleResize();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === ANIMATION LOOP ===
  let frameCount = 0;
  let lastTime = performance.now();
  let pulseAccum = 1.6;
  const halfCube = CUBE_SIZE * 0.5;

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTime) / 1000) * (ANIMATION_SPEED / 30);
    lastTime = now;
    pulseAccum += dt;

    if (pulseAccum >= INTERRUPT_PERIOD) {
      pulseAccum = 0;
      const rx = (rand() - 0.5) * 4.2;
      const ry = (rand() - 0.3) * 3.5;
      const rz = (rand() - 0.5) * 4.2;
      triggerGravityPulse(new THREE.Vector3(rx, ry, rz), 2.8 + rand() * 1.4);
    }

    const t = now * 0.00035;
    const camScale = getCanvasSize().width < getCanvasSize().height ? 1.38 : 1.0;
    const camR = 13.3 * camScale;
    camera.position.x = Math.cos(t) * camR;
    camera.position.z = Math.sin(t) * camR;
    camera.lookAt(0, -0.5, 0);

    for (let i = 0; i < cubes.length; i++) {
      const c = cubes[i];
      if (c.falling) {
        c.fallTimer -= dt;
        c.vel.y += GRAVITY * dt;
        c.mesh.position.addScaledVector(c.vel, dt);
        c.mesh.rotation.x += c.angVel.x * dt;
        c.mesh.rotation.y += c.angVel.y * dt;
        c.mesh.rotation.z += c.angVel.z * dt;

        // Floor bounce
        if (c.mesh.position.y < FLOOR_Y + halfCube) {
          c.mesh.position.y = FLOOR_Y + halfCube;
          c.vel.y = -c.vel.y * 0.42;
          c.vel.x *= 0.82;
          c.vel.z *= 0.82;
          c.angVel.multiplyScalar(0.76);
        }

        // Simple pairwise separation on floor
        for (let j = i + 1; j < cubes.length; j++) {
          const other = cubes[j];
          if (!other.falling) continue;
          const dx = c.mesh.position.x - other.mesh.position.x;
          const dy = c.mesh.position.y - other.mesh.position.y;
          const dz = c.mesh.position.z - other.mesh.position.z;
          const distSq = dx * dx + dy * dy + dz * dz;
          const minD = CUBE_SIZE * 1.04;
          if (distSq > 0.0001 && distSq < minD * minD) {
            const dist = Math.sqrt(distSq);
            const push = (minD - dist) * 0.5;
            const nx = dx / dist;
            const ny = dy / dist;
            const nz = dz / dist;
            c.mesh.position.x += nx * push;
            c.mesh.position.y += ny * push;
            c.mesh.position.z += nz * push;
            other.mesh.position.x -= nx * push;
            other.mesh.position.y -= ny * push;
            other.mesh.position.z -= nz * push;
          }
        }

        if (c.fallTimer <= 0) {
          c.falling = false;
        }
      } else {
        // Grid rule reasserts Cartesian authority
        const hoist = 1 - Math.exp(-4.5 * dt);
        c.mesh.position.lerp(c.home, hoist);
        c.mesh.rotation.x *= 1 - hoist;
        c.mesh.rotation.y *= 1 - hoist;
        c.mesh.rotation.z *= 1 - hoist;
      }
    }

    renderer.render(scene, camera);
    frameCount++;
  }
  requestAnimationFrame(animate);

  // === INFO OVERLAY (toggled with I) ===
  (() => {
    const infoHost = document.getElementById("canvas-container") || document.body;
    infoHost.style.position = "relative";

    const prevBtn = document.getElementById("cc-info-btn");
    if (prevBtn) prevBtn.remove();
    const prevOverlay = document.getElementById("cc-info-overlay");
    if (prevOverlay) prevOverlay.remove();

    const btn = document.createElement("button");
    btn.id = "cc-info-btn";
    btn.type = "button";
    btn.textContent = "I · Info";
    Object.assign(btn.style, {
      position: "absolute",
      top: "12px",
      left: "12px",
      zIndex: "20",
      padding: "4px 10px",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "11px",
      letterSpacing: "0.04em",
      color: "rgba(255,255,255,0.92)",
      background: "rgba(18,18,18,0.68)",
      border: "1px solid rgba(255,255,255,0.22)",
      borderRadius: "4px",
      cursor: "pointer",
      backdropFilter: "blur(6px)",
      WebkitBackdropFilter: "blur(6px)"
    });

    const overlay = document.createElement("div");
    overlay.id = "cc-info-overlay";
    Object.assign(overlay.style, {
      position: "absolute",
      top: "44px",
      left: "12px",
      zIndex: "21",
      maxWidth: "340px",
      padding: "14px 16px",
      display: "none",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: "12px",
      lineHeight: "1.5",
      color: "rgba(255,255,255,0.94)",
      background: "rgba(16,16,18,0.86)",
      border: "1px solid rgba(255,255,255,0.18)",
      borderRadius: "8px",
      boxShadow: "0 8px 24px rgba(0,0,0,0.32)",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      textAlign: "left"
    });

    const titleEl = document.createElement("div");
    titleEl.textContent = "5-15 · Gravity vs. Grid (Physics Interrupt)";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js modular cubes oscillating between Cartesian grid and gravity.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "Sixty-four matte cubes float in a neat 4×4×4 grid until gravity suddenly takes hold. Individual cubes break free, tumble down to bounce off an invisible floor, and then get lifted cleanly back into their spots. Click anywhere to drop a sudden burst of gravity right under your pointer.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt's grids followed fixed instructions and never broke. Here, gravity keeps pulling the cubes out of line while the grid argues back and snaps them home live." };

    const lewittEl = document.createElement("div");
    const lewittLabel = document.createElement("span");
    lewittLabel.textContent = "Why Sol LeWitt would never / couldn't yet: ";
    Object.assign(lewittLabel.style, {
      color: "#f2c185",
      fontWeight: "600"
    });
    lewittEl.appendChild(lewittLabel);
    lewittEl.appendChild(document.createTextNode(meta.lewittNote));
    Object.assign(lewittEl.style, {
      fontSize: "11.5px",
      lineHeight: "1.45",
      color: "rgba(255,244,230,0.88)",
      background: "rgba(242,193,133,0.08)",
      borderLeft: "2px solid rgba(242,193,133,0.55)",
      padding: "6px 8px",
      borderRadius: "0 4px 4px 0",
      marginBottom: "10px"
    });

    const footerEl = document.createElement("div");
    footerEl.textContent = "Press I to close · Click canvas to cycle palette";
    Object.assign(footerEl.style, {
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "10px",
      color: "rgba(255,255,255,0.62)",
      borderTop: "1px solid rgba(255,255,255,0.14)",
      paddingTop: "8px"
    });

    overlay.appendChild(titleEl);
    overlay.appendChild(promptEl);
    overlay.appendChild(descEl);
    overlay.appendChild(lewittEl);
    overlay.appendChild(footerEl);

    const toggleOverlay = () => {
      overlay.style.display = overlay.style.display === "none" ? "block" : "none";
    };

    btn.addEventListener("pointerdown", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleOverlay();
    });
    overlay.addEventListener("pointerdown", (e) => e.stopPropagation());
    overlay.addEventListener("click", (e) => e.stopPropagation());

    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "i" || e.key === "I") {
        toggleOverlay();
      }
    });

    infoHost.appendChild(btn);
    infoHost.appendChild(overlay);
  })();
})();
