/*
 * 6-3. Constraint Wildcard: 1-Bit Self-Mutating Wireworld
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 1-bit self-rewiring logic circuit grid."
 * Version: 2026.12.25.12.05.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 6032027; // Default: 6032027
  const MAX_WIDTH = 800; // Default: 800
  const MAX_HEIGHT = 800; // Default: 800
  const PADDING = 40; // Default: 40
  const INVERT_BG = false; // Default: false
  const MAX_FRAMES = 900; // Default: 900
  const SAVE_FRAMES = false; // Default: false
  const ANIMATION_SPEED = 30; // Default: 30
  const RECORD_VIDEO = false; // Default: false
  let PALETTE_INDEX = 6; // Default: 6 (Pure B&W for 1-bit wildcard)
  const SHOW_GRID = false; // Default: false

  const GRID_N = 48; // Default: 48
  const TICK_INTERVAL = 4; // Default: 4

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

  // === PALETTES (Strict 1-bit rendering uses bg & fg only) ===
  const PALETTES = [
    // 0: Noir Red (Adobe Kuler)
    { bg: "#0A0A0A", fg: "#FF2A2A", colors: ["#FF2A2A", "#FFFFFF", "#FF2A2A", "#FFFFFF", "#FF2A2A"] },
    // 1: Cobalt Blueprint (Adobe Kuler)
    { bg: "#071426", fg: "#F4F8FF", colors: ["#F4F8FF", "#F4F8FF", "#F4F8FF", "#F4F8FF", "#F4F8FF"] },
    // 2: Phosphor Terminal (Adobe Kuler)
    { bg: "#051109", fg: "#3BFF7A", colors: ["#3BFF7A", "#3BFF7A", "#3BFF7A", "#3BFF7A", "#3BFF7A"] },
    // 3: Amber Logic (Adobe Kuler)
    { bg: "#140D04", fg: "#FFB000", colors: ["#FFB000", "#FFB000", "#FFB000", "#FFB000", "#FFB000"] },
    // 4: Paper Ink (Adobe Kuler)
    { bg: "#F6F4EE", fg: "#121212", colors: ["#121212", "#121212", "#121212", "#121212", "#121212"] },
    // 5: Grayscale
    { bg: "#111111", fg: "#EEEEEE", colors: ["#EEEEEE", "#EEEEEE", "#EEEEEE", "#EEEEEE", "#EEEEEE"] },
    // 6: Pure B&W
    { bg: "#000000", fg: "#FFFFFF", colors: ["#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"] }
  ];

  function getPalette() {
    const p = PALETTES[PALETTE_INDEX % PALETTES.length];
    return {
      bg: INVERT_BG ? p.fg : p.bg,
      fg: INVERT_BG ? p.bg : p.fg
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
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: SAVE_FRAMES || RECORD_VIDEO });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(initSize.w, initSize.h);
  container.appendChild(renderer.domElement);

  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // Wireworld states: 0 = empty, 1 = conductor, 2 = electron head, 3 = electron tail
  let cells = new Uint8Array(GRID_N * GRID_N);
  let nextCells = new Uint8Array(GRID_N * GRID_N);

  // Build orthogonal circuit traces
  for (let y = 4; y < GRID_N - 4; y += 6) {
    for (let x = 4; x < GRID_N - 4; x++) {
      if (rng() < 0.88) cells[y * GRID_N + x] = 1;
    }
  }
  for (let x = 4; x < GRID_N - 4; x += 6) {
    for (let y = 4; y < GRID_N - 4; y++) {
      if (rng() < 0.88) cells[y * GRID_N + x] = 1;
    }
  }
  // Seed initial pulses
  for (let i = 0; i < 18; i++) {
    const x = 4 + Math.floor(rng() * (GRID_N - 8));
    const y = 4 + Math.floor(rng() * 6) * 6;
    if (cells[y * GRID_N + x] === 1) cells[y * GRID_N + x] = 2;
  }

  const dataArr = new Uint8Array(GRID_N * GRID_N * 4);
  const dataTex = new THREE.DataTexture(dataArr, GRID_N, GRID_N, THREE.RGBAFormat);
  dataTex.magFilter = THREE.NearestFilter;
  dataTex.minFilter = THREE.NearestFilter;

  function syncTexture() {
    for (let i = 0; i < GRID_N * GRID_N; i++) {
      const s = cells[i];
      dataArr[i * 4 + 0] = s === 2 ? 255 : 0; // head
      dataArr[i * 4 + 1] = s === 1 || s === 3 ? 255 : 0; // wire
      dataArr[i * 4 + 2] = s === 3 ? 255 : 0; // tail
      dataArr[i * 4 + 3] = 255;
    }
    dataTex.needsUpdate = true;
  }
  syncTexture();

  const uniforms = {
    uGrid: { value: dataTex },
    uGridSize: { value: GRID_N },
    uBg: { value: new THREE.Color() },
    uFg: { value: new THREE.Color() },
    uShowGrid: { value: SHOW_GRID ? 1.0 : 0.0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uGrid;
      uniform float uGridSize;
      uniform vec3 uBg;
      uniform vec3 uFg;
      uniform float uShowGrid;

      void main() {
        vec2 cellPos = vUv * uGridSize;
        vec2 cellF = fract(cellPos);
        vec4 s = texture2D(uGrid, (floor(cellPos) + 0.5) / uGridSize);

        float isHead = step(0.5, s.r);
        float isWire = step(0.5, s.g);
        float isTail = step(0.5, s.b);

        // Strict 1-bit crisp orthogonal geometry (zero gray, zero curves)
        float wireCore = step(0.28, cellF.x) * step(cellF.x, 0.72) * step(0.28, cellF.y) * step(cellF.y, 0.72);
        float headBlock = step(0.08, cellF.x) * step(cellF.x, 0.92) * step(0.08, cellF.y) * step(cellF.y, 0.92);
        float tailFrame = step(0.18, cellF.x) * step(cellF.x, 0.82) * step(0.18, cellF.y) * step(cellF.y, 0.82) * (1.0 - wireCore);

        float bit = 0.0;
        if (isHead > 0.5) {
          bit = headBlock;
        } else if (isTail > 0.5) {
          bit = tailFrame;
        } else if (isWire > 0.5) {
          bit = wireCore;
        }

        if (uShowGrid > 0.5) {
          float gLine = step(0.95, cellF.x) + step(0.95, cellF.y);
          bit = max(bit, step(0.5, gLine));
        }

        vec3 col = mix(uBg, uFg, step(0.5, bit));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  scene.add(quad);

  function applyPalette() {
    const pal = getPalette();
    uniforms.uBg.value.set(pal.bg);
    uniforms.uFg.value.set(pal.fg);
  }
  applyPalette();

  function stepWireworld() {
    let headCount = 0;
    for (let y = 1; y < GRID_N - 1; y++) {
      for (let x = 1; x < GRID_N - 1; x++) {
        const idx = y * GRID_N + x;
        const s = cells[idx];
        if (s === 0) {
          // Bridge gap if 2 orthogonal heads collide adjacent to empty cell
          let adjHeads = 0;
          if (cells[idx - 1] === 2) adjHeads++;
          if (cells[idx + 1] === 2) adjHeads++;
          if (cells[idx - GRID_N] === 2) adjHeads++;
          if (cells[idx + GRID_N] === 2) adjHeads++;
          nextCells[idx] = adjHeads >= 2 ? 1 : 0;
        } else if (s === 2) {
          nextCells[idx] = 3;
        } else if (s === 3) {
          nextCells[idx] = 1;
        } else {
          // Conductor: count orthogonal + diagonal heads
          let heads = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              if (cells[(y + dy) * GRID_N + (x + dx)] === 2) heads++;
            }
          }
          if (heads === 1 || heads === 2) {
            nextCells[idx] = 2;
            headCount++;
          } else if (heads >= 3) {
            // Collision rewrites topology: sever wire!
            nextCells[idx] = 0;
          } else {
            nextCells[idx] = 1;
          }
        }
      }
    }
    const tmp = cells;
    cells = nextCells;
    nextCells = tmp;

    // Keep pulses alive if all annihilated
    if (headCount < 4) {
      for (let k = 0; k < 6; k++) {
        const rx = 2 + Math.floor(rng() * (GRID_N - 4));
        const ry = 2 + Math.floor(rng() * (GRID_N - 4));
        if (cells[ry * GRID_N + rx] === 1) cells[ry * GRID_N + rx] = 2;
      }
    }
    syncTexture();
  }

  renderer.domElement.addEventListener("click", (event) => {
    if (event.target !== renderer.domElement) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const gx = Math.floor(((event.clientX - rect.left) / rect.width) * GRID_N);
    const gy = Math.floor((1 - (event.clientY - rect.top) / rect.height) * GRID_N);
    // Drop pulse on nearest trace
    for (let r = 0; r <= 4; r++) {
      let found = false;
      for (let dy = -r; dy <= r && !found; dy++) {
        for (let dx = -r; dx <= r && !found; dx++) {
          const nx = Math.max(1, Math.min(GRID_N - 2, gx + dx));
          const ny = Math.max(1, Math.min(GRID_N - 2, gy + dy));
          if (cells[ny * GRID_N + nx] === 1) {
            cells[ny * GRID_N + nx] = 2;
            found = true;
          }
        }
      }
      if (found) break;
    }
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    applyPalette();
    syncTexture();
  });

  function handleResize() {
    const { w, h } = getCanvasSize();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mobileviewchange", handleResize);

  let frame = 0;
  function animate() {
    if (SAVE_FRAMES && frame >= MAX_FRAMES) return;
    requestAnimationFrame(animate);

    if (frame % TICK_INTERVAL === 0) {
      stepWireworld();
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

    const INFO_TITLE = "6-3. Constraint Wildcard: 1-Bit Self-Mutating Wireworld";
    const INFO_PROMPT = "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js 1-bit self-rewiring logic circuit grid.";
    const INFO_DESC = "Pure black-and-white lines form a sharp right-angle grid with zero gray and zero curves. Bright sparks race along the paths, and whenever two sparks collide at a corner they connect or cut the line, constantly reshaping the maze. Click anywhere to drop a new spark onto the nearest path.";
    const INFO_LEWITT = "Sol LeWitt’s written rules never changed once the lines were on the wall. Here, sparks traveling along the lines collide and rewrite their own paths and instructions as they go.";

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
