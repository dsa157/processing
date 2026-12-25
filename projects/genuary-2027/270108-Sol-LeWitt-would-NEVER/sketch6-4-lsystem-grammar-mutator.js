/*
 * 6-4. Recursive L-System Grammar Mutator
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D orthogonal L-system rewriting its own production rules."
 * Version: 2026.12.25.12.05.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 6042027; // Default: 6042027
  const MAX_WIDTH = 800; // Default: 800
  const MAX_HEIGHT = 800; // Default: 800
  const PADDING = 40; // Default: 40
  const INVERT_BG = false; // Default: false
  const MAX_FRAMES = 900; // Default: 900
  const SAVE_FRAMES = false; // Default: false
  const ANIMATION_SPEED = 30; // Default: 30
  const RECORD_VIDEO = false; // Default: false
  let PALETTE_INDEX = 0; // Default: 0

  const MAX_SEGMENTS = 180; // Default: 180
  const MUTATE_INTERVAL = 110; // Default: 110
  const STRUT_RADIUS = 0.065; // Default: 0.065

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
    // 0: LeWitt Studio (Adobe Kuler)
    { bg: "#F4F2ED", fg: "#1C1C1C", colors: ["#1C1C1C", "#D62828", "#1D4E89", "#E6B422", "#6C757D"] },
    // 1: Architectural Warm (Adobe Kuler)
    { bg: "#EFEAE2", fg: "#2B2623", colors: ["#2B2623", "#C85A32", "#3D5A80", "#98C1D9", "#E0A458"] },
    // 2: Gallery Mint (Adobe Kuler)
    { bg: "#F1F5F2", fg: "#1B2A22", colors: ["#1B2A22", "#2A9D8F", "#E76F51", "#264653", "#E9C46A"] },
    // 3: Concrete Cobalt (Adobe Kuler)
    { bg: "#E8ECEF", fg: "#14213D", colors: ["#14213D", "#FCA311", "#457B9D", "#E63946", "#6C757D"] },
    // 4: Zen Paper (Adobe Kuler)
    { bg: "#F5F1E9", fg: "#22201E", colors: ["#22201E", "#9E2A2B", "#335C67", "#E09F3E", "#540B0E"] },
    // 5: Grayscale
    { bg: "#F0F0F0", fg: "#1A1A1A", colors: ["#1A1A1A", "#444444", "#6E6E6E", "#999999", "#BDBDBD"] },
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
  const camera = new THREE.PerspectiveCamera(40, initSize.w / initSize.h, 0.1, 100);
  camera.position.set(8, 6.5, 11);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.65);
  dirLight.position.set(8, 12, 10);
  scene.add(dirLight);

  // Subtle studio horizon plane
  const floorGeo = new THREE.PlaneGeometry(40, 40);
  const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0.0 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.8;
  scene.add(floor);

  // === L-SYSTEM ENGINE ===
  let ruleTokens = ["F", "+", "F", "^", "F", "-", "F", "&", "F"];
  const SYMBOLS = ["+", "-", "^", "&", "F"];

  function expandLSystem() {
    let str = "F";
    for (let iter = 0; iter < 3; iter++) {
      let next = "";
      for (let i = 0; i < str.length; i++) {
        if (str[i] === "F") {
          next += ruleTokens.join("");
        } else {
          next += str[i];
        }
        if (next.length > 600) break;
      }
      str = next;
    }
    return str;
  }

  function compileSegments(str) {
    const segs = [];
    const pos = new THREE.Vector3(0, 0, 0);
    const dir = new THREE.Vector3(0, 1, 0);
    const up = new THREE.Vector3(0, 0, 1);
    const right = new THREE.Vector3(1, 0, 0);
    const stack = [];
    const stepLen = 0.75;

    for (let i = 0; i < str.length && segs.length < MAX_SEGMENTS; i++) {
      const ch = str[i];
      if (ch === "F") {
        const start = pos.clone();
        pos.addScaledVector(dir, stepLen);
        segs.push({ a: start, b: pos.clone(), depth: stack.length });
      } else if (ch === "+") {
        dir.applyAxisAngle(up, Math.PI / 2).round();
        right.applyAxisAngle(up, Math.PI / 2).round();
      } else if (ch === "-") {
        dir.applyAxisAngle(up, -Math.PI / 2).round();
        right.applyAxisAngle(up, -Math.PI / 2).round();
      } else if (ch === "^") {
        dir.applyAxisAngle(right, Math.PI / 2).round();
        up.applyAxisAngle(right, Math.PI / 2).round();
      } else if (ch === "&") {
        dir.applyAxisAngle(right, -Math.PI / 2).round();
        up.applyAxisAngle(right, -Math.PI / 2).round();
      } else if (ch === "[") {
        stack.push({ p: pos.clone(), d: dir.clone(), u: up.clone(), r: right.clone() });
      } else if (ch === "]" && stack.length > 0) {
        const st = stack.pop();
        pos.copy(st.p);
        dir.copy(st.d);
        up.copy(st.u);
        right.copy(st.r);
      }
    }

    // Center & normalize bounding box
    const box = new THREE.Box3();
    for (let i = 0; i < segs.length; i++) {
      box.expandByPoint(segs[i].a);
      box.expandByPoint(segs[i].b);
    }
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 1);
    const scale = 5.6 / maxDim;

    for (let i = 0; i < segs.length; i++) {
      segs[i].a.sub(center).multiplyScalar(scale);
      segs[i].b.sub(center).multiplyScalar(scale);
    }
    while (segs.length < MAX_SEGMENTS) {
      segs.push({ a: new THREE.Vector3(), b: new THREE.Vector3(0, 0.001, 0), depth: 0 });
    }
    return segs;
  }

  let currentSegs = compileSegments(expandLSystem());
  let targetSegs = currentSegs.map((s) => ({ a: s.a.clone(), b: s.b.clone(), depth: s.depth }));

  const strutGeo = new THREE.BoxGeometry(STRUT_RADIUS * 2, 1, STRUT_RADIUS * 2);
  const strutMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 });
  const strutMesh = new THREE.InstancedMesh(strutGeo, strutMat, MAX_SEGMENTS);
  scene.add(strutMesh);

  const rootGroup = new THREE.Group();
  rootGroup.add(strutMesh);
  scene.add(rootGroup);

  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const dirTmp = new THREE.Vector3();
  const midTmp = new THREE.Vector3();
  const colTmp = new THREE.Color();

  function applyPalette() {
    const pal = getPalette();
    scene.background = new THREE.Color(pal.bg);
    floorMat.color.set(pal.bg).offsetHSL(0, 0, INVERT_BG ? 0.05 : -0.03);
    for (let i = 0; i < MAX_SEGMENTS; i++) {
      colTmp.set(pal.colors[i % pal.colors.length]);
      strutMesh.setColorAt(i, colTmp);
    }
    if (strutMesh.instanceColor) strutMesh.instanceColor.needsUpdate = true;
  }
  applyPalette();

  function mutateRule() {
    const idx = Math.floor(rng() * ruleTokens.length);
    const op = rng();
    if (op < 0.4) {
      ruleTokens[idx] = SYMBOLS[Math.floor(rng() * SYMBOLS.length)];
    } else if (op < 0.7 && ruleTokens.length < 13) {
      ruleTokens.splice(idx, 0, "[", "+", "F", "]");
    } else if (ruleTokens.length > 6) {
      const i2 = (idx + 1) % ruleTokens.length;
      const tmp = ruleTokens[idx];
      ruleTokens[idx] = ruleTokens[i2];
      ruleTokens[i2] = tmp;
    }
    targetSegs = compileSegments(expandLSystem());
  }

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    mutateRule();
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

    if (frame > 0 && frame % MUTATE_INTERVAL === 0) {
      mutateRule();
    }

    for (let i = 0; i < MAX_SEGMENTS; i++) {
      const c = currentSegs[i];
      const tgt = targetSegs[i];
      c.a.lerp(tgt.a, 0.08);
      c.b.lerp(tgt.b, 0.08);

      dirTmp.subVectors(c.b, c.a);
      const len = dirTmp.length();
      midTmp.addVectors(c.a, c.b).multiplyScalar(0.5);

      dummy.position.copy(midTmp);
      if (len > 0.002) {
        dummy.quaternion.setFromUnitVectors(upVec, dirTmp.normalize());
        dummy.scale.set(1, len, 1);
      } else {
        dummy.scale.set(0.001, 0.001, 0.001);
      }
      dummy.updateMatrix();
      strutMesh.setMatrixAt(i, dummy.matrix);
    }
    strutMesh.instanceMatrix.needsUpdate = true;

    rootGroup.rotation.y = (frame / ANIMATION_SPEED) * 0.28;
    rootGroup.rotation.x = Math.sin((frame / ANIMATION_SPEED) * 0.15) * 0.12;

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

    const INFO_TITLE = "6-4. Recursive L-System Grammar Mutator";
    const INFO_PROMPT = "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 3D orthogonal L-system rewriting its own production rules.";
    const INFO_DESC = "A minimalist 3D frame structure grows in clean right angles against an open horizon. After each round of growth, it swaps part of its own building pattern and smoothly bends into the new shape. Click anywhere to jump straight into a fresh change.";
    const INFO_LEWITT = "Sol LeWitt’s written rules were decided completely in advance and never changed. Here, the growing 3D structure rewrites its own building instructions after every round.";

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
