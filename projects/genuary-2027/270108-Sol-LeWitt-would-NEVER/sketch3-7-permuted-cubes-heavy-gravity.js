/**
 * Sketch 3-7: Permuted Cubes Under Heavy Gravity
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js serial incomplete cubes collapsing into a rigid-body pile."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === Parameters (with original suggested defaults) ===
  const SEED = 30727; // default: 30727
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
  const CUBE_COUNT = 12; // default: 12
  const GRAVITY = -14.0; // default: -14.0
  const CYCLE_SECONDS = 12.0; // default: 12.0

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
    // 1. Concrete & Primary
    { bg: "#ECEAE4", fg: "#1E1E1E", colors: ["#1F1F21", "#D93B2B", "#1F5EA8", "#D6D2C7"] },
    // 2. Brutalist Warm
    { bg: "#F2E9DF", fg: "#28231E", colors: ["#28231E", "#C8553D", "#588B8B", "#DFD3C3"] },
    // 3. Swiss Graphite
    { bg: "#E7ECF0", fg: "#182026", colors: ["#182026", "#3E6B89", "#E09F3E", "#CBD3DA"] },
    // 4. Kyoto Clay
    { bg: "#F3EFE8", fg: "#24282A", colors: ["#264653", "#E76F51", "#2A9D8F", "#DAD4C8"] },
    // 5. Night Studio
    { bg: "#14161A", fg: "#F2EFE8", colors: ["#F2EFE8", "#FF5E5B", "#00CECB", "#2A2E37"] },
    // 6. Grayscale
    { bg: "#E6E6E6", fg: "#1A1A1A", colors: ["#1A1A1A", "#555555", "#888888", "#CCCCCC"] },
    // 7. Pure Black & White
    { bg: "#FFFFFF", fg: "#000000", colors: ["#000000", "#000000", "#000000", "#FFFFFF"] }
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
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0.5, 2.6, 12.2);
  camera.lookAt(-0.4, -0.4, 0);

  const amb = new THREE.AmbientLight(0xffffff, 0.65);
  scene.add(amb);
  const dir = new THREE.DirectionalLight(0xffffff, 1.15);
  dir.position.set(6, 11, 7);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.camera.near = 2;
  dir.shadow.camera.far = 28;
  dir.shadow.camera.left = -8;
  dir.shadow.camera.right = 8;
  dir.shadow.camera.top = 8;
  dir.shadow.camera.bottom = -8;
  scene.add(dir);

  // Tilted brutalist floor plane
  const floorTilt = -0.22;
  const floorY = -2.4;
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.04 });
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 7), floorMat);
  floorMesh.position.set(0, floorY, 0);
  floorMesh.rotation.z = floorTilt;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  let floorGrid = null;
  if (SHOW_GRID) {
    floorGrid = new THREE.GridHelper(12, 12, 0x000000, 0x000000);
    floorGrid.position.set(0, 0.21, 0);
    floorGrid.material.transparent = true;
    floorGrid.material.opacity = 0.18;
    floorMesh.add(floorGrid);
  }

  // Left brutalist catch wall
  const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.0, 7), floorMat);
  wallMesh.position.set(-5.2, -1.2, 0);
  wallMesh.receiveShadow = true;
  scene.add(wallMesh);

  // Build 12 distinct Incomplete Open Cubes
  const edgeDefs = [
    [[ -1,-1,-1 ], [ 1,-1,-1 ]], [[ 1,-1,-1 ], [ 1,-1, 1 ]],
    [[ 1,-1, 1 ], [ -1,-1, 1 ]], [[ -1,-1, 1 ], [ -1,-1,-1 ]],
    [[ -1, 1,-1 ], [ 1, 1,-1 ]], [[ 1, 1,-1 ], [ 1, 1, 1 ]],
    [[ 1, 1, 1 ], [ -1, 1, 1 ]], [[ -1, 1, 1 ], [ -1, 1,-1 ]],
    [[ -1,-1,-1 ], [ -1, 1,-1 ]], [[ 1,-1,-1 ], [ 1, 1,-1 ]],
    [[ 1,-1, 1 ], [ 1, 1, 1 ]], [[ -1,-1, 1 ], [ -1, 1, 1 ]]
  ];
  const strutSize = 0.42;
  const thick = 0.065;
  const unitBarGeo = new THREE.BoxGeometry(1, thick, thick);
  const cubeMats = [
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.12 }),
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.12 }),
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.12 })
  ];

  function createIncompleteCube(index) {
    const g = new THREE.Group();
    const mat = cubeMats[index % cubeMats.length];
    // Keep 5 to 9 edges deterministically permuted
    const keepCount = 5 + (index % 5);
    const chosen = new Set();
    let k = index * 3;
    while (chosen.size < keepCount) {
      chosen.add(k % 12);
      k += 1 + Math.floor(rng() * 3);
    }
    chosen.forEach((eIdx) => {
      const a = new THREE.Vector3(...edgeDefs[eIdx][0]).multiplyScalar(strutSize);
      const b = new THREE.Vector3(...edgeDefs[eIdx][1]).multiplyScalar(strutSize);
      const len = a.distanceTo(b) + thick;
      const bar = new THREE.Mesh(unitBarGeo, mat);
      bar.scale.set(len, 1, 1);
      bar.position.copy(a).add(b).multiplyScalar(0.5);
      const dirVec = new THREE.Vector3().subVectors(b, a).normalize();
      bar.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dirVec);
      bar.castShadow = true;
      g.add(bar);
    });
    return g;
  }

  const bodies = [];
  for (let i = 0; i < CUBE_COUNT; i++) {
    const mesh = createIncompleteCube(i);
    const homeX = (i - (CUBE_COUNT - 1) * 0.5) * 0.86;
    const homeY = 2.65;
    const homeZ = 0;
    mesh.position.set(homeX, homeY, homeZ);
    scene.add(mesh);
    bodies.push({
      mesh,
      homePos: new THREE.Vector3(homeX, homeY, homeZ),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      released: false,
      releaseTime: 0.4 + i * 0.34,
      settledPos: new THREE.Vector3(),
      settledQuat: new THREE.Quaternion(),
      radius: 0.46
    });
  }

  function resetBodies() {
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      b.mesh.position.copy(b.homePos);
      b.mesh.quaternion.identity();
      b.vel.set(0, 0, 0);
      b.angVel.set(0, 0, 0);
      b.released = false;
    }
  }

  function applyPalette() {
    const active = getActiveColors();
    scene.background = new THREE.Color(active.bg);
    floorMat.color.set(active.colors[3]);
    cubeMats[0].color.set(active.colors[0]);
    cubeMats[1].color.set(active.colors[1]);
    cubeMats[2].color.set(active.colors[2]);
    if (floorGrid) floorGrid.material.color.set(active.fg);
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

  let cycleStart = 0;
  let ptrX = 0;
  window.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ptrX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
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
  const floorNormal = new THREE.Vector3(-Math.sin(floorTilt), Math.cos(floorTilt), 0).normalize();
  let wasRewinding = false;

  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) {
      if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.033);
    const elapsed = clock.getElapsedTime();
    const localT = (elapsed - cycleStart) % CYCLE_SECONDS;

    if (localT < 8.8) {
      if (wasRewinding) {
        resetBodies();
        wasRewinding = false;
      }
      // Rigid-body collapse simulation
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (!b.released && localT >= b.releaseTime) {
          b.released = true;
          b.angVel.set((rng() - 0.5) * 4.0, (rng() - 0.5) * 4.0, (rng() - 0.5) * 5.0);
        }
        if (!b.released) continue;

        b.vel.y += GRAVITY * dt;
        b.mesh.position.addScaledVector(b.vel, dt);
        b.mesh.rotation.x += b.angVel.x * dt;
        b.mesh.rotation.y += b.angVel.y * dt;
        b.mesh.rotation.z += b.angVel.z * dt;

        // Floor plane collision
        const planeY = floorY + 0.2 + b.mesh.position.x * Math.tan(floorTilt) + b.radius * 0.9;
        if (b.mesh.position.y < planeY) {
          b.mesh.position.y = planeY;
          const vn = b.vel.dot(floorNormal);
          if (vn < 0) {
            b.vel.addScaledVector(floorNormal, -1.32 * vn);
            // Slide downhill slightly toward bottom-left
            b.vel.x -= 0.45 * dt * 12;
          }
          b.vel.multiplyScalar(0.92);
          b.angVel.multiplyScalar(0.86);
        }

        // Left wall containment
        if (b.mesh.position.x < -4.55) {
          b.mesh.position.x = -4.55;
          b.vel.x = Math.abs(b.vel.x) * 0.35;
        }
        // Keep Z centered nicely
        if (Math.abs(b.mesh.position.z) > 1.3) {
          b.mesh.position.z = Math.sign(b.mesh.position.z) * 1.3;
          b.vel.z *= -0.3;
        }
      }

      // Simple sphere-sphere separation + bounce
      for (let i = 0; i < bodies.length; i++) {
        if (!bodies[i].released) continue;
        for (let j = i + 1; j < bodies.length; j++) {
          if (!bodies[j].released) continue;
          const delta = new THREE.Vector3().subVectors(bodies[j].mesh.position, bodies[i].mesh.position);
          const dist = delta.length();
          const minDist = bodies[i].radius + bodies[j].radius;
          if (dist > 0.0001 && dist < minDist) {
            const n = delta.divideScalar(dist);
            const overlap = (minDist - dist) * 0.5;
            bodies[i].mesh.position.addScaledVector(n, -overlap);
            bodies[j].mesh.position.addScaledVector(n, overlap);
            const relV = new THREE.Vector3().subVectors(bodies[j].vel, bodies[i].vel);
            const sep = relV.dot(n);
            if (sep < 0) {
              const imp = sep * 0.65;
              bodies[i].vel.addScaledVector(n, imp);
              bodies[j].vel.addScaledVector(n, -imp);
            }
          }
        }
      }
    } else {
      // Smoothly rewind back to pristine conceptual row
      if (!wasRewinding) {
        wasRewinding = true;
        for (let i = 0; i < bodies.length; i++) {
          bodies[i].settledPos.copy(bodies[i].mesh.position);
          bodies[i].settledQuat.copy(bodies[i].mesh.quaternion);
        }
      }
      const u = Math.min(1, (localT - 8.8) / 3.0);
      const ease = u * u * (3 - 2 * u);
      const idQ = new THREE.Quaternion();
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.mesh.position.lerpVectors(b.settledPos, b.homePos, ease);
        b.mesh.quaternion.copy(b.settledQuat).slerp(idQ, ease);
      }
    }

    camera.position.x = 0.5 + ptrX * 1.4;
    camera.lookAt(-0.4, -0.4, 0);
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
    titleEl.textContent = "3-7 · Permuted Cubes Under Heavy Gravity";
    titleEl.style.cssText = "font-weight:700;font-size:13px;margin-bottom:6px;color:#ffffff;";

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js serial incomplete cubes collapsing into a rigid-body pile.";
    promptEl.style.cssText = "font-size:11px;font-style:italic;color:rgba(215,220,232,0.85);margin-bottom:8px;";

    const descEl = document.createElement("div");
    descEl.textContent = "Twelve open cube frames start lined up neatly in a row. One by one, gravity drops them onto a tilted floor where they bounce, tumble, and pile up in a messy heap, then glide back into place to repeat. Move left or right to shift the camera view.";
    descEl.style.cssText = "font-size:11.5px;color:rgba(235,237,242,0.9);margin-bottom:10px;";

    const meta = { lewittNote: "Sol LeWitt kept his open cubes neat, weightless, and arranged by pure math. He would never drop them with heavy gravity so they crash into a messy pile." };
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
