/**
 * Sketch 5-3: Self-Balancing Force-Directed Blueprint
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js spring-constraint architectural plan negotiating equilibrium."
 * Version: 2026.12.25.12.00.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 503; // default: 503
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

  const ROOM_COUNT = 10; // default: 10
  const RULE_SWITCH_SEC = 4.5; // default: 4.5
  const SPRING_STIFFNESS = 0.08; // default: 0.08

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
    // 0: Cyanotype Blueprint (Kuler)
    { bg: "#12355B", fg: "#E8F1F8", accents: ["#5FA8D3", "#BEE9E8", "#F4D35E"] },
    // 1: Archival Vellum (Kuler)
    { bg: "#F4F0E6", fg: "#1C2833", accents: ["#2E5EAA", "#C84B31", "#52796F"] },
    // 2: Prussian Studio (Kuler)
    { bg: "#1B263B", fg: "#E0E1DD", accents: ["#778DA9", "#E63946", "#A8DADC"] },
    // 3: Architectural Slate (Kuler)
    { bg: "#2B2D42", fg: "#EDF2F4", accents: ["#8D99AE", "#EF233C", "#FFD166"] },
    // 4: Warm Drafting (Kuler)
    { bg: "#EFE7DA", fg: "#222222", accents: ["#3D5A80", "#EE6C4D", "#98C1D9"] },
    // 5: Grayscale
    { bg: "#222222", fg: "#EAEAEA", accents: ["#888888", "#BBBBBB", "#555555"] },
    // 6: Pure B&W
    { bg: "#000000", fg: "#FFFFFF", accents: ["#FFFFFF", "#FFFFFF", "#FFFFFF"] }
  ];

  function getActivePalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p.fg : p.bg,
      fg: INVERT_BG ? p.bg : p.fg,
      accents: p.accents
    };
  }

  // === SIZING & MOUNTING ===
  function getTargetSize() {
    const isMobile =
      document.body.dataset.mobileView === "true" ||
      localStorage.getItem("cc_mobile_view") === "true";
    const maxW = isMobile ? 480 : MAX_WIDTH;
    const maxH = isMobile ? 800 : MAX_HEIGHT;
    const container = document.getElementById("canvas-container");
    const availW = container ? container.clientWidth || window.innerWidth : window.innerWidth;
    const availH = container ? container.clientHeight || window.innerHeight : window.innerHeight;
    return {
      width: Math.max(240, Math.min(maxW, availW)),
      height: Math.max(240, Math.min(maxH, availH))
    };
  }

  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    const existing = container.querySelector("canvas");
    if (existing) existing.remove();
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, -3.2, 13.5);
  camera.lookAt(0, 0, 0);

  const planGroup = new THREE.Group();
  scene.add(planGroup);

  if (SHOW_GRID) {
    const grid = new THREE.GridHelper(12, 24, 0x557799, 0x334455);
    grid.rotation.x = Math.PI / 2;
    grid.position.z = -0.3;
    planGroup.add(grid);
  }

  // === ROOMS & CORRIDOR GRAPH ===
  const rooms = [];
  const links = [];
  const roomHitMeshes = [];

  for (let i = 0; i < ROOM_COUNT; i++) {
    const angle = (i / ROOM_COUNT) * Math.PI * 2;
    const radius = 2.2 + rand() * 1.4;
    const w = 1.1 + rand() * 0.9;
    const h = 0.9 + rand() * 0.8;
    const z = (rand() - 0.5) * 0.5;

    const fillMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.12
    });
    const fillMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fillMat);
    fillMesh.scale.set(w, h, 1);
    fillMesh.userData.roomIndex = i;
    planGroup.add(fillMesh);
    roomHitMeshes.push(fillMesh);

    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 0.25));
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff });
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
    edgeLines.scale.set(w, h, 1);
    planGroup.add(edgeLines);

    const nodeGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
    planGroup.add(nodeMesh);

    rooms.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      px: Math.cos(angle) * radius,
      py: Math.sin(angle) * radius,
      z,
      w,
      h,
      baseArea: w * h,
      fillMesh,
      edgeLines,
      nodeMesh
    });
  }

  // Build connected architectural corridor graph
  for (let i = 0; i < ROOM_COUNT; i++) {
    links.push({ a: i, b: (i + 1) % ROOM_COUNT, rest: 2.3 + rand() * 0.6 });
    if (i % 2 === 0) {
      links.push({ a: i, b: (i + 3) % ROOM_COUNT, rest: 3.1 + rand() * 0.7 });
    }
  }

  // Corridor & sightline geometry
  const corridorPos = new Float32Array(links.length * 6);
  const corridorGeo = new THREE.BufferGeometry();
  corridorGeo.setAttribute("position", new THREE.BufferAttribute(corridorPos, 3));
  const corridorMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const corridorLines = new THREE.LineSegments(corridorGeo, corridorMat);
  planGroup.add(corridorLines);

  function applyPalette() {
    const pal = getActivePalette();
    scene.background = new THREE.Color(pal.bg);
    const fgCol = new THREE.Color(pal.fg);
    corridorMat.color.copy(fgCol);
    for (let i = 0; i < rooms.length; i++) {
      const accent = new THREE.Color(pal.accents[i % pal.accents.length]);
      rooms[i].edgeLines.material.color.copy(fgCol);
      rooms[i].fillMesh.material.color.copy(accent);
      rooms[i].nodeMesh.material.color.copy(accent);
    }
  }

  // === INTERACTION (Drag node to force renegotiation) ===
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let draggedIdx = -1;
  let pointerMoved = false;

  function updatePointer(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  renderer.domElement.addEventListener("pointerdown", (e) => {
    updatePointer(e);
    pointerMoved = false;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(roomHitMeshes, false);
    if (hits.length > 0) {
      draggedIdx = hits[0].object.userData.roomIndex;
    }
  });

  window.addEventListener("pointermove", (e) => {
    if (draggedIdx < 0) return;
    pointerMoved = true;
    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    const pt = new THREE.Vector3();
    raycaster.ray.intersectPlane(dragPlane, pt);
    rooms[draggedIdx].x = Math.max(-4.2, Math.min(4.2, pt.x));
    rooms[draggedIdx].y = Math.max(-4.2, Math.min(4.2, pt.y));
    rooms[draggedIdx].px = rooms[draggedIdx].x;
    rooms[draggedIdx].py = rooms[draggedIdx].y;
  });

  window.addEventListener("pointerup", () => {
    draggedIdx = -1;
  });

  window.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement || pointerMoved) return;
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
  });

  function handleResize() {
    const { width, height } = getTargetSize();
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  // === VERLET & COMPETING CONSTRAINTS ===
  let frameCount = 0;
  let elapsed = 0;
  let lastNow = performance.now();

  handleResize();
  applyPalette();

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastNow) / 1000) * (ANIMATION_SPEED / 30);
    lastNow = now;
    elapsed += dt;
    frameCount++;

    // Periodically tighten competing rules:
    // Mode 0: Strict perpendicular corridors
    // Mode 1: No two rooms may share a wall (stronger separation)
    // Mode 2: Compact courtyard clustering
    const ruleMode = Math.floor(elapsed / RULE_SWITCH_SEC) % 3;

    // Verlet integration
    for (let i = 0; i < rooms.length; i++) {
      if (i === draggedIdx) continue;
      const r = rooms[i];
      const vx = (r.x - r.px) * 0.9;
      const vy = (r.y - r.py) * 0.9;
      r.px = r.x;
      r.py = r.y;
      r.x += vx;
      r.y += vy;
      // Gentle centering force
      r.x *= 0.996;
      r.y *= 0.996;
    }

    // Spring + perpendicularity constraints
    for (let iter = 0; iter < 3; iter++) {
      for (let l = 0; l < links.length; l++) {
        const lk = links[l];
        const a = rooms[lk.a];
        const b = rooms[lk.b];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const targetRest = ruleMode === 2 ? lk.rest * 0.78 : lk.rest;
        const diff = ((dist - targetRest) / dist) * SPRING_STIFFNESS;

        if (lk.a !== draggedIdx) {
          a.x += dx * diff;
          a.y += dy * diff;
        }
        if (lk.b !== draggedIdx) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        }

        // Rule 0: pull corridors toward strictly horizontal or vertical alignment
        if (ruleMode === 0) {
          if (Math.abs(dx) > Math.abs(dy)) {
            const avgY = (a.y + b.y) * 0.5;
            if (lk.a !== draggedIdx) a.y += (avgY - a.y) * 0.05;
            if (lk.b !== draggedIdx) b.y += (avgY - b.y) * 0.05;
          } else {
            const avgX = (a.x + b.x) * 0.5;
            if (lk.a !== draggedIdx) a.x += (avgX - a.x) * 0.05;
            if (lk.b !== draggedIdx) b.x += (avgX - b.x) * 0.05;
          }
        }
      }

      // Room non-overlap & wall-margin separation
      const margin = ruleMode === 1 ? 0.55 : 0.16;
      for (let i = 0; i < rooms.length; i++) {
        for (let j = i + 1; j < rooms.length; j++) {
          const a = rooms[i];
          const b = rooms[j];
          const minX = (a.w + b.w) * 0.5 + margin;
          const minY = (a.h + b.h) * 0.5 + margin;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const ox = minX - Math.abs(dx);
          const oy = minY - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (ox < oy) {
              const push = (dx >= 0 ? 1 : -1) * ox * 0.25;
              if (i !== draggedIdx) a.x -= push;
              if (j !== draggedIdx) b.x += push;
            } else {
              const push = (dy >= 0 ? 1 : -1) * oy * 0.25;
              if (i !== draggedIdx) a.y -= push;
              if (j !== draggedIdx) b.y += push;
            }
          }
        }
      }
    }

    // Update room transforms with subtle area-preserving breathing
    for (let i = 0; i < rooms.length; i++) {
      const r = rooms[i];
      const aspectShift = 1.0 + 0.12 * Math.sin(elapsed * 0.9 + i * 1.1);
      const curW = r.w * aspectShift;
      const curH = r.baseArea / curW;
      r.fillMesh.position.set(r.x, r.y, r.z);
      r.fillMesh.scale.set(curW, curH, 1);
      r.edgeLines.position.set(r.x, r.y, r.z);
      r.edgeLines.scale.set(curW, curH, 1);
      r.nodeMesh.position.set(r.x, r.y, r.z + 0.14);
    }

    // Update corridor lines
    const posArr = corridorGeo.attributes.position.array;
    for (let l = 0; l < links.length; l++) {
      const a = rooms[links[l].a];
      const b = rooms[links[l].b];
      const idx = l * 6;
      posArr[idx] = a.x;
      posArr[idx + 1] = a.y;
      posArr[idx + 2] = a.z + 0.14;
      posArr[idx + 3] = b.x;
      posArr[idx + 4] = b.y;
      posArr[idx + 5] = b.z + 0.14;
    }
    corridorGeo.attributes.position.needsUpdate = true;

    planGroup.rotation.z = Math.sin(elapsed * 0.15) * 0.05;
    renderer.render(scene, camera);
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
    titleEl.textContent = "5-3 · Self-Balancing Force-Directed Blueprint";
    Object.assign(titleEl.style, {
      fontWeight: "600",
      fontSize: "13px",
      marginBottom: "6px",
      color: "#ffffff"
    });

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js spring-constraint architectural plan negotiating equilibrium.";
    Object.assign(promptEl.style, {
      fontSize: "11px",
      fontStyle: "italic",
      color: "rgba(255,255,255,0.75)",
      marginBottom: "8px"
    });

    const descEl = document.createElement("div");
    descEl.textContent = "A floating floorplan of connected rooms shifts and resizes like a living blueprint. Every few moments a new layout rule kicks in, pushing walls around until the whole drawing settles into a fresh balance. Drag any corner point to force the surrounding rooms to rearrange themselves.";
    Object.assign(descEl.style, {
      fontSize: "12px",
      color: "rgba(255,255,255,0.9)",
      marginBottom: "10px"
    });

    const meta = { lewittNote: "Sol LeWitt wrote fixed instructions once and never changed them. This floorplan argues with its own rules live, constantly resizing and shifting every room." };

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
