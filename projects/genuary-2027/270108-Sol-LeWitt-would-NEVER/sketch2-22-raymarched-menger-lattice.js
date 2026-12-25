/**
 * Sketch 2-22: Raymarched Menger Modular Lattice
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js raymarched SDF architectural Menger sponge."
 * Navigation: Flies strictly through open large atriums, medium main holes, and small Level-1 sub-holes of the Menger lattice.
 *             Turns 90° CW, CCW, Up, or Down at open intersections with exact JS SDF collision verification.
 * Controls: ArrowLeft/A = CCW, ArrowRight/D = CW, ArrowUp/W = Up, ArrowDown/S = Down, Z = toggle zoom, H = toggle menu, click = cycle palette, drag = cut plane.
 * Version: 2026.12.24.16.23.00
 */
(() => {
  // === PARAMETERS ===
  const SEED = 20270822;            // Default: 20270822
  const MAX_WIDTH = 800;            // Default: 800
  const MAX_HEIGHT = 800;           // Default: 800
  const PADDING = 40;               // Default: 40
  const INVERT_BG = false;          // Default: false
  const MAX_FRAMES = 900;           // Default: 900
  const SAVE_FRAMES = false;        // Default: false
  const ANIMATION_SPEED = 30;       // Default: 30
  const RECORD_VIDEO = false;       // Default: false
  let PALETTE_INDEX = 0;            // Default: 0
  const SHOW_GRID = false;          // Default: false
  const GLIDE_SPEED_LARGE = 1.65;   // Default: 1.65 (speed in wide atriums / main holes)
  const GLIDE_SPEED_SMALL = 0.68;   // Default: 0.68 (slower, smoother glide inside snug small holes)
  const TURN_DURATION = 0.62;       // Default: 0.62 (seconds for smooth 90° pivot inside intersection)
  const MIN_TRAVEL_TIME_BEFORE_TURN = 2.0; // Default: 2.0 (min seconds traveling before next auto turn)
  const MAX_TRAVEL_TIME_BEFORE_TURN = 5.0; // Default: 5.0 (max seconds traveling before next auto turn)
  const AUTO_TURN_CHANCE = 0.78;    // Default: 0.78 (encourages actively exploring side/vertical holes)
  const ALLOW_VERTICAL_TURNS = true;// Default: true (allows 90° Up and Down turns)
  const MIN_HOLE_CLEARANCE = 0.055; // Default: 0.055 (allows large 0.5+, medium 0.333, and small Level-1 0.111 holes)
  const FOV_SCALE = 1.25;           // Default: 1.25 (baseline ray projection focal length)
  const ENABLE_ZOOM = true;         // Default: true (occasional smooth zoom in and out)
  const FOV_MIN = 0.85;             // Default: 0.85 (wide angle)
  const FOV_MAX = 2.05;             // Default: 2.05 (telephoto zoom in)
  const ZOOM_SPEED = 0.28;          // Default: 0.28 (zoom breathing rate)

  // === PALETTES (5 Adobe Kuler-inspired + Grayscale + Pure B&W) ===
  const PALETTES = [
    { name: "Plaster Daylight", bg: 0xECEAE4, colors: [0xF8F6F1, 0xC83E37, 0x1D5B9B, 0xE8B931, 0x262626] },
    { name: "Concrete Gallery", bg: 0xE4E8EC, colors: [0xF2F4F7, 0x2A9D8F, 0xE76F51, 0x264653, 0x1A1E24] },
    { name: "Warm Limestone",   bg: 0xEFE7DC, colors: [0xFAF6F0, 0xB5482A, 0x2C5F6E, 0xD9A036, 0x2B2118] },
    { name: "Nordic Vault",     bg: 0xE8EEF2, colors: [0xF7F9FB, 0x457B9D, 0xE63946, 0x1D3557, 0x1E252D] },
    { name: "Minimalist Ochre", bg: 0xEFECE3, colors: [0xFFFFFF, 0x9B2226, 0x0A9396, 0xEE9B00, 0x1C1C1C] },
    { name: "Archival Gray",    bg: 0xE0E0E0, colors: [0xF5F5F5, 0x8C8C8C, 0x595959, 0xBFBFBF, 0x141414] },
    { name: "Pure Monochrome",  bg: 0xFFFFFF, colors: [0xFFFFFF, 0x000000, 0xFFFFFF, 0x000000, 0x000000] },
  ];

  function createRNG(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = createRNG(SEED);
  const seedZ = rng() * 4.0;

  function getBg() {
    return INVERT_BG ? (0xFFFFFF - PALETTES[PALETTE_INDEX].bg) : PALETTES[PALETTE_INDEX].bg;
  }

  // === SETUP ===
  const container = document.getElementById("canvas-container") || document.body;
  if (container.id === "canvas-container") {
    const old = container.querySelector("canvas");
    if (old) container.removeChild(old);
  }
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);
  window.__CC_RENDERER = renderer;
  window.__CC_CANVAS = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function computeSize() {
    const mobile = document.body.dataset.mobileView === "true" ||
                   localStorage.getItem("cc_mobile_view") === "true";
    if (mobile) return { w: 480, h: 800 };
    const availW = Math.max(240, window.innerWidth - PADDING * 2);
    const availH = Math.max(240, window.innerHeight - PADDING * 2);
    const s = Math.min(MAX_WIDTH, MAX_HEIGHT, availW, availH);
    return { w: Math.round(s), h: Math.round(s) };
  }

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(800, 800) },
      uCut: { value: 0.0 },
      uFov: { value: FOV_SCALE },
      uCamPos: { value: new THREE.Vector3(0, 0, 0) },
      uCamFwd: { value: new THREE.Vector3(0, 0, 1) },
      uCamRight: { value: new THREE.Vector3(1, 0, 0) },
      uCamUp: { value: new THREE.Vector3(0, 1, 0) },
      uBg: { value: new THREE.Color() },
      uPlaster: { value: new THREE.Color() },
      uAccent: { value: new THREE.Color() },
      uAccent2: { value: new THREE.Color() },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec2 uRes;
      uniform float uCut;
      uniform float uFov;
      uniform vec3 uCamPos;
      uniform vec3 uCamFwd;
      uniform vec3 uCamRight;
      uniform vec3 uCamUp;
      uniform vec3 uBg;
      uniform vec3 uPlaster;
      uniform vec3 uAccent;
      uniform vec3 uAccent2;
      varying vec2 vUv;

      float sdBox(vec3 p, vec3 b) {
        vec3 q = abs(p) - b;
        return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
      }

      vec2 map(vec3 p) {
        // Infinite repeating orthogonal architectural sponge cell (period 3.0)
        // Open central tunnels pass through (3*i, 3*j, 3*k) along X, Y, and Z axes
        vec3 q = mod(p + 1.5, 3.0) - 1.5;
        float d = sdBox(q, vec3(1.0));
        float s = 1.0;
        float matId = 0.0;
        for (int m = 0; m < 3; m++) {
          vec3 a = mod(q * s, 2.0) - 1.0;
          s *= 3.0;
          vec3 r = abs(1.0 - 3.0 * abs(a));
          float da = max(r.x, r.y);
          float db = max(r.y, r.z);
          float dc = max(r.z, r.x);
          float c = (min(da, min(db, dc)) - 1.0) / s;
          if (c > d) {
            d = c;
            matId = float(m);
          }
        }
        // Optional forward cross-section cut plane controlled by drag
        if (uCut > 0.05) {
          float cutPlane = dot(p - uCamPos, uCamFwd) - uCut;
          d = max(d, -cutPlane);
        }
        return vec2(d, matId);
      }

      vec3 calcNormal(vec3 p) {
        vec2 e = vec2(0.0012, 0.0);
        return normalize(vec3(
          map(p + e.xyy).x - map(p - e.xyy).x,
          map(p + e.yxy).x - map(p - e.yxy).x,
          map(p + e.yyx).x - map(p - e.yyx).x
        ));
      }

      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
        vec3 ro = uCamPos;
        vec3 rd = normalize(uCamRight * uv.x + uCamUp * uv.y + uCamFwd * uFov);

        float t = 0.008;
        float matId = 0.0;
        bool hit = false;
        for (int i = 0; i < 96; i++) {
          vec2 res = map(ro + rd * t);
          if (res.x < 0.0012) {
            hit = true;
            matId = res.y;
            break;
          }
          t += res.x;
          if (t > 22.0) break;
        }

        vec3 col = uBg;
        if (hit) {
          vec3 pos = ro + rd * t;
          vec3 n = calcNormal(pos);
          vec3 lightDir = normalize(vec3(0.6, 0.8, -0.5));
          float diff = max(dot(n, lightDir), 0.0);
          float amb = 0.58 + 0.42 * n.y;
          float aoStep = mix(0.03, 0.08, smoothstep(0.25, 2.5, t));
          float ao = 1.0;
          for (int k = 1; k <= 3; k++) {
            float h = aoStep * float(k);
            ao -= (h - map(pos + n * h).x) * (0.42 / float(k));
          }
          ao = clamp(ao, 0.30, 1.0);

          vec3 baseCol = uPlaster;
          if (matId > 1.5 && abs(n.x) > 0.7) baseCol = mix(uPlaster, uAccent, 0.75);
          else if (matId > 1.5 && abs(n.y) > 0.7) baseCol = mix(uPlaster, uAccent2, 0.65);

          col = baseCol * (0.46 * amb + 0.54 * diff) * ao;
          float fog = smoothstep(3.0, 20.0, t);
          col = mix(col, uBg, fog);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  function resize() {
    const { w, h } = computeSize();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
    const dpr = renderer.getPixelRatio();
    mat.uniforms.uRes.value.set(w * dpr, h * dpr);
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  function applyPalette() {
    const bg = getBg();
    scene.background = new THREE.Color(bg);
    const p = PALETTES[PALETTE_INDEX];
    mat.uniforms.uBg.value.setHex(bg);
    mat.uniforms.uPlaster.value.setHex(INVERT_BG ? 0x242424 : p.colors[0]);
    mat.uniforms.uAccent.value.setHex(p.colors[1]);
    mat.uniforms.uAccent2.value.setHex(p.colors[2]);
  }
  applyPalette();

  // === INTERACTIVE CONTROLS ===
  // Drag horizontally adjusts forward cross-section cut; click cycles palette.
  // ArrowLeft/A/Q = queue 90° CCW, ArrowRight/D/E = queue 90° CW, ArrowUp/W = queue 90° Up, ArrowDown/S = queue 90° Down.
  // Z = toggle zoom, P = cycle palette, C = reset cut plane, H = toggle keyboard action menu.
  let isDragging = false, dragDist = 0;
  let queuedTurn = 0; // -1 = CCW, +1 = CW, +2 = Up, -2 = Down, 0 = auto
  let zoomEnabled = ENABLE_ZOOM;
  let menuVisible = false;

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.target !== renderer.domElement) return;
    isDragging = true; dragDist = 0;
  });
  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    dragDist += 2;
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    mat.uniforms.uCut.value = nx * 2.5;
  });
  window.addEventListener("pointerup", (e) => {
    if (isDragging && e.target === renderer.domElement && dragDist < 6) {
      PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
      applyPalette();
      updateMenuStatus();
    }
    isDragging = false;
  });

  // === KEYBOARD ACTION MENU (toggled with H) ===
  if (container.id === "canvas-container") {
    container.style.position = "relative";
  }
  const oldHint = document.getElementById("cc-action-hint");
  if (oldHint) oldHint.remove();
  const oldMenu = document.getElementById("cc-action-menu");
  if (oldMenu) oldMenu.remove();

  const hintBtn = document.createElement("button");
  hintBtn.id = "cc-action-hint";
  hintBtn.type = "button";
  hintBtn.textContent = "H · Keys";
  hintBtn.style.cssText = [
    "position:absolute",
    "top:12px",
    "right:12px",
    "z-index:20",
    "background:rgba(15,16,18,0.72)",
    "color:#e8eaed",
    "border:1px solid rgba(255,255,255,0.18)",
    "border-radius:6px",
    "padding:5px 9px",
    "font:11px/1 ui-monospace,SFMono-Regular,Menlo,monospace",
    "letter-spacing:0.04em",
    "cursor:pointer",
    "backdrop-filter:blur(6px)",
  ].join(";");

  const menuEl = document.createElement("div");
  menuEl.id = "cc-action-menu";
  menuEl.style.cssText = [
    "position:absolute",
    "top:44px",
    "right:12px",
    "z-index:21",
    "width:240px",
    "display:none",
    "flex-direction:column",
    "gap:6px",
    "background:rgba(15,16,18,0.86)",
    "color:#e8eaed",
    "border:1px solid rgba(255,255,255,0.18)",
    "border-radius:8px",
    "padding:10px 12px",
    "font:11px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace",
    "backdrop-filter:blur(10px)",
    "box-shadow:0 12px 30px rgba(0,0,0,0.45)",
  ].join(";");

  const menuTitle = document.createElement("div");
  menuTitle.textContent = "KEYBOARD ACTIONS (H to close)";
  menuTitle.style.cssText = "font-weight:600;font-size:10px;letter-spacing:0.08em;color:#f0b429;margin-bottom:2px;";
  menuEl.appendChild(menuTitle);

  const menuRows = [
    { key: "← / A / Q", label: "Turn 90° CCW", action: () => { queuedTurn = -1; } },
    { key: "→ / D / E", label: "Turn 90° CW", action: () => { queuedTurn = 1; } },
    { key: "↑ / W", label: "Turn 90° Up", action: () => { queuedTurn = 2; } },
    { key: "↓ / S", label: "Turn 90° Down", action: () => { queuedTurn = -2; } },
    { key: "Z", label: "Toggle Zoom", action: () => { zoomEnabled = !zoomEnabled; } },
    { key: "P / Click", label: "Cycle Palette", action: () => { PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length; applyPalette(); } },
    { key: "C", label: "Reset Cut Plane", action: () => { mat.uniforms.uCut.value = 0.0; } },
    { key: "H", label: "Toggle Menu", action: () => { toggleMenu(); } },
  ];

  menuRows.forEach((row) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.style.cssText = [
      "display:flex",
      "align-items:center",
      "justify-content:space-between",
      "gap:8px",
      "width:100%",
      "background:rgba(255,255,255,0.05)",
      "color:#e8eaed",
      "border:1px solid rgba(255,255,255,0.10)",
      "border-radius:5px",
      "padding:5px 8px",
      "font:inherit",
      "cursor:pointer",
      "text-align:left",
    ].join(";");
    const k = document.createElement("span");
    k.textContent = row.key;
    k.style.color = "#f0b429";
    const lbl = document.createElement("span");
    lbl.textContent = row.label;
    lbl.style.color = "#d6d9df";
    btn.appendChild(k);
    btn.appendChild(lbl);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      row.action();
      updateMenuStatus();
    });
    menuEl.appendChild(btn);
  });

  const statusLine = document.createElement("div");
  statusLine.style.cssText = "margin-top:4px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.12);font-size:10px;color:#9aa0a6;";
  menuEl.appendChild(statusLine);

  function updateMenuStatus() {
    const turnNames = { "-1": "CCW", "1": "CW", "2": "UP", "-2": "DOWN", "0": "Auto" };
    statusLine.textContent = "Zoom: " + (zoomEnabled ? "ON" : "OFF") +
      " | Turn: " + turnNames[String(queuedTurn)] +
      " | " + PALETTES[PALETTE_INDEX].name;
  }

  function toggleMenu(forceState) {
    menuVisible = typeof forceState === "boolean" ? forceState : !menuVisible;
    menuEl.style.display = menuVisible ? "flex" : "none";
    hintBtn.textContent = menuVisible ? "H · Close" : "H · Keys";
    updateMenuStatus();
  }

  hintBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleMenu();
  });
  menuEl.addEventListener("click", (e) => e.stopPropagation());
  menuEl.addEventListener("pointerdown", (e) => e.stopPropagation());
  hintBtn.addEventListener("pointerdown", (e) => e.stopPropagation());

  container.appendChild(hintBtn);
  container.appendChild(menuEl);
  updateMenuStatus();

  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A" || e.key === "q" || e.key === "Q") {
      queuedTurn = -1;
      updateMenuStatus();
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D" || e.key === "e" || e.key === "E") {
      queuedTurn = 1;
      updateMenuStatus();
    } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      queuedTurn = 2;
      updateMenuStatus();
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      queuedTurn = -2;
      updateMenuStatus();
    } else if (e.key === "h" || e.key === "H") {
      toggleMenu();
    } else if (e.key === "z" || e.key === "Z") {
      zoomEnabled = !zoomEnabled;
      updateMenuStatus();
    } else if (e.key === "p" || e.key === "P") {
      PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
      applyPalette();
      updateMenuStatus();
    } else if (e.key === "c" || e.key === "C") {
      mat.uniforms.uCut.value = 0.0;
      updateMenuStatus();
    }
  });

  // === EXACT MENGER SDF IN JS (matches GLSL map(p) identically) ===
  function glslMod(x, y) {
    return x - y * Math.floor(x / y);
  }

  function mengerDist(px, py, pz) {
    const qx = glslMod(px + 1.5, 3.0) - 1.5;
    const qy = glslMod(py + 1.5, 3.0) - 1.5;
    const qz = glslMod(pz + 1.5, 3.0) - 1.5;
    const bx = Math.abs(qx) - 1.0;
    const by = Math.abs(qy) - 1.0;
    const bz = Math.abs(qz) - 1.0;
    const ox = Math.max(bx, 0.0), oy = Math.max(by, 0.0), oz = Math.max(bz, 0.0);
    let d = Math.hypot(ox, oy, oz) + Math.min(Math.max(bx, by, bz), 0.0);

    let s = 1.0;
    for (let m = 0; m < 3; m++) {
      const ax = glslMod(qx * s, 2.0) - 1.0;
      const ay = glslMod(qy * s, 2.0) - 1.0;
      const az = glslMod(qz * s, 2.0) - 1.0;
      s *= 3.0;
      const rx = Math.abs(1.0 - 3.0 * Math.abs(ax));
      const ry = Math.abs(1.0 - 3.0 * Math.abs(ay));
      const rz = Math.abs(1.0 - 3.0 * Math.abs(az));
      const da = Math.max(rx, ry);
      const db = Math.max(ry, rz);
      const dc = Math.max(rz, rx);
      const c = (Math.min(da, db, dc) - 1.0) / s;
      if (c > d) d = c;
    }
    return d;
  }

  // Canonical open hole centerlines mod 3.0:
  // ±1.5 = large open atrium between cubes (clearance 0.5–0.707)
  //  0.0 = medium main Menger hole (clearance 0.333)
  // ±2/3 = small Level-1 Menger sub-hole (clearance 0.111)
  const CANONICAL_STOPS = [-1.5, -2.0 / 3.0, 0.0, 2.0 / 3.0, 1.5];

  function nextStopCoord(val, sign) {
    // Advance val along +1 or -1 to the next canonical hole centerline coordinate
    const eps = 1e-4;
    const cellBase = Math.floor((val + 1.5 + eps) / 3.0) * 3.0;
    const local = val - cellBase; // in [-1.5, 1.5)
    if (sign > 0) {
      for (let i = 0; i < CANONICAL_STOPS.length; i++) {
        if (CANONICAL_STOPS[i] > local + eps) return cellBase + CANONICAL_STOPS[i];
      }
      return cellBase + 3.0 + CANONICAL_STOPS[1];
    } else {
      for (let i = CANONICAL_STOPS.length - 1; i >= 0; i--) {
        if (CANONICAL_STOPS[i] < local - eps) return cellBase + CANONICAL_STOPS[i];
      }
      return cellBase - 3.0 + CANONICAL_STOPS[3];
    }
  }

  function nextNodeInDir(pos, dir) {
    const out = pos.clone();
    if (Math.abs(dir.x) > 0.5) out.x = nextStopCoord(pos.x, Math.sign(dir.x));
    else if (Math.abs(dir.y) > 0.5) out.y = nextStopCoord(pos.y, Math.sign(dir.y));
    else out.z = nextStopCoord(pos.z, Math.sign(dir.z));
    return out;
  }

  function isSegmentClear(a, b) {
    const samples = 10;
    for (let i = 0; i <= samples; i++) {
      const f = i / samples;
      const x = a.x + (b.x - a.x) * f;
      const y = a.y + (b.y - a.y) * f;
      const z = a.z + (b.z - a.z) * f;
      if (mengerDist(x, y, z) < MIN_HOLE_CLEARANCE) return false;
    }
    return true;
  }

  // === MULTI-SCALE HOLE NAVIGATION CAMERA STATE (CW / CCW / UP / DOWN) ===
  function snapAxis(v) {
    const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z);
    if (ax >= ay && ax >= az) return new THREE.Vector3(Math.sign(v.x) || 1, 0, 0);
    if (ay >= ax && ay >= az) return new THREE.Vector3(0, Math.sign(v.y) || 1, 0);
    return new THREE.Vector3(0, 0, Math.sign(v.z) || 1);
  }

  function basisToQuat(right, up, fwd) {
    const m = new THREE.Matrix4().makeBasis(right, up, fwd.clone().negate());
    return new THREE.Quaternion().setFromRotationMatrix(m);
  }

  function computeTurnBasis(dir, fwd, up, right) {
    const newFwd = fwd.clone();
    const newUp = up.clone();
    if (dir === 1) {          // CW (turn right)
      newFwd.copy(right);
    } else if (dir === -1) {  // CCW (turn left)
      newFwd.copy(right).negate();
    } else if (dir === 2) {   // UP (pitch up)
      newFwd.copy(up);
      newUp.copy(fwd).negate();
    } else if (dir === -2) {  // DOWN (pitch down)
      newFwd.copy(up).negate();
      newUp.copy(fwd);
    }
    const nextFwd = snapAxis(newFwd);
    const nextUp = snapAxis(newUp);
    const nextRight = snapAxis(new THREE.Vector3().crossVectors(nextFwd, nextUp));
    return { fwd: nextFwd, up: nextUp, right: nextRight };
  }

  let curFwd = new THREE.Vector3(0, 0, 1);
  let curUp = new THREE.Vector3(0, 1, 0);
  let curRight = new THREE.Vector3().crossVectors(curFwd, curUp).normalize();

  // Start inside an open intersection at the main medium hole
  let fromNode = new THREE.Vector3(0, 0, Math.round(seedZ) * 3.0);
  let toNode = nextNodeInDir(fromNode, curFwd);
  let segmentLen = fromNode.distanceTo(toNode);
  let navState = "travel"; // "travel" | "turn"
  let travelDist = 0;
  let turnElapsed = 0;
  const startQuat = new THREE.Quaternion();
  const endQuat = new THREE.Quaternion();
  const curQuat = new THREE.Quaternion();
  const tmpBasisX = new THREE.Vector3();
  const tmpBasisY = new THREE.Vector3();
  const tmpBasisZ = new THREE.Vector3();
  const camPos = fromNode.clone();

  function beginTurn(dir) {
    const next = computeTurnBasis(dir, curFwd, curUp, curRight);
    startQuat.copy(basisToQuat(curRight, curUp, curFwd));
    endQuat.copy(basisToQuat(next.right, next.up, next.fwd));
    curFwd.copy(next.fwd);
    curUp.copy(next.up);
    curRight.copy(next.right);
    navState = "turn";
    turnElapsed = 0;
  }

  function updateCamUniforms(pos, right, up, fwd) {
    mat.uniforms.uCamPos.value.copy(pos);
    mat.uniforms.uCamRight.value.copy(right);
    mat.uniforms.uCamUp.value.copy(up);
    mat.uniforms.uCamFwd.value.copy(fwd);
  }
  updateCamUniforms(camPos, curRight, curUp, curFwd);

  // Count how many coordinates of p are aligned to off-center small sub-holes (±2/3 mod 3)
  function smallAlignCount(p) {
    const qx = Math.abs(glslMod(p.x + 1.5, 3.0) - 1.5);
    const qy = Math.abs(glslMod(p.y + 1.5, 3.0) - 1.5);
    const qz = Math.abs(glslMod(p.z + 1.5, 3.0) - 1.5);
    let count = 0;
    if (Math.abs(qx - 2.0 / 3.0) < 0.08) count++;
    if (Math.abs(qy - 2.0 / 3.0) < 0.08) count++;
    if (Math.abs(qz - 2.0 / 3.0) < 0.08) count++;
    return count;
  }

  let stepsTaken = 0;
  let wantSmallHoles = true; // Alternates between diving into small Level-1 holes & emerging to wide atriums

  function rollNextTurnDelay() {
    const lo = Math.min(MIN_TRAVEL_TIME_BEFORE_TURN, MAX_TRAVEL_TIME_BEFORE_TURN);
    const hi = Math.max(MIN_TRAVEL_TIME_BEFORE_TURN, MAX_TRAVEL_TIME_BEFORE_TURN);
    return lo + rng() * (hi - lo);
  }
  let travelTimeSinceTurn = 0;
  let nextTurnDelay = rollNextTurnDelay();

  function scoreMove(target, dir, isTurn) {
    const mid = fromNode.clone().lerp(target, 0.5);
    const midClear = mengerDist(mid.x, mid.y, mid.z);
    const align = smallAlignCount(target);
    let weight = 1.0;

    if (wantSmallHoles) {
      // Strongly prefer moving off the center axis toward (±2/3, ±2/3) small Level-1 holes!
      if (midClear < 0.22) weight += 10.0;        // Directly entering/traversing a small Level-1 sub-hole
      else if (align >= 2) weight += 5.5;         // Aligned to dive into a corner small hole on the next step
      else if (align === 1) weight += 2.5;        // Stepping laterally off center (x=0 or y=0 -> ±2/3)
      if (isTurn) weight += 1.2;
    } else {
      // Explore large atriums and medium cross-tunnels for dramatic scale contrast
      if (midClear > 0.42) weight += 6.0;
      else if (midClear > 0.24) weight += 3.0;
      if (isTurn) weight += 1.5;
    }
    return weight * (0.65 + 0.7 * rng());
  }

  function chooseNextMove() {
    stepsTaken++;
    // Flip exploration goal every 6-10 steps so camera dives into small holes, then opens back out
    if (stepsTaken % 8 === 0) {
      wantSmallHoles = !wantSmallHoles;
    }

    const straightTarget = nextNodeInDir(fromNode, curFwd);
    const straightOpen = isSegmentClear(fromNode, straightTarget);

    if (queuedTurn !== 0) {
      const candidate = computeTurnBasis(queuedTurn, curFwd, curUp, curRight);
      const target = nextNodeInDir(fromNode, candidate.fwd);
      if (isSegmentClear(fromNode, target)) {
        const chosen = queuedTurn;
        queuedTurn = 0;
        travelTimeSinceTurn = 0;
        nextTurnDelay = rollNextTurnDelay();
        updateMenuStatus();
        return { turnDir: chosen, target: target };
      }
      // Keep queuedTurn until the next open side/vertical hole arrives
    }

    // Gather all open candidates (straight + CW, CCW, and optionally Up / Down)
    const candidates = [];
    if (straightOpen) {
      candidates.push({ turnDir: 0, target: straightTarget, score: scoreMove(straightTarget, curFwd, false) });
    }
    const dirs = ALLOW_VERTICAL_TURNS ? [-1, 1, -2, 2] : [-1, 1];
    for (let i = 0; i < dirs.length; i++) {
      const d = dirs[i];
      const cand = computeTurnBasis(d, curFwd, curUp, curRight);
      const tgt = nextNodeInDir(fromNode, cand.fwd);
      if (isSegmentClear(fromNode, tgt)) {
        candidates.push({ turnDir: d, target: tgt, score: scoreMove(tgt, cand.fwd, true) });
      }
    }

    // Respect minimum travel time range before triggering an automatic turn
    // (manual queued turns and blocked straight-ahead paths still turn immediately)
    const canAutoTurn = travelTimeSinceTurn >= nextTurnDelay;

    if (candidates.length > 0) {
      if (!canAutoTurn && straightOpen) {
        return { turnDir: 0, target: straightTarget };
      }
      // Pick highest-scoring weighted move (forces active excursions into small holes + varied turns)
      let best = candidates[0];
      for (let i = 1; i < candidates.length; i++) {
        if (candidates[i].score > best.score) best = candidates[i];
      }
      // Occasionally force a turn instead of straight if turns exist
      if (best.turnDir === 0 && candidates.length > 1 && rng() < AUTO_TURN_CHANCE) {
        const turnsOnly = candidates.filter((c) => c.turnDir !== 0);
        best = turnsOnly[Math.floor(rng() * turnsOnly.length)];
      }
      if (best.turnDir !== 0) {
        travelTimeSinceTurn = 0;
        nextTurnDelay = rollNextTurnDelay();
      }
      return best;
    }

    // Dead-end safety fallback: pivot CW
    const backFwd = curFwd.clone().negate();
    return { turnDir: 1, target: nextNodeInDir(fromNode, backFwd) };
  }

  // === ANIMATION ===
  let frameCount = 0;
  let simTime = 0;
  let lastNow = performance.now();
  let curFov = FOV_SCALE;

  function animate(now) {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) return;
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastNow) * 0.001);
    lastNow = now;
    simTime += dt;
    frameCount++;

    // Scale speed smoothly to local hole clearance so small sub-holes feel unhurried & dramatic
    const clearance = Math.max(0.08, mengerDist(camPos.x, camPos.y, camPos.z));
    const tSpeed = Math.min(1, Math.max(0, (clearance - 0.11) / (0.45 - 0.11)));
    const curSpeed = GLIDE_SPEED_SMALL + (GLIDE_SPEED_LARGE - GLIDE_SPEED_SMALL) * tSpeed;

    // Occasional smooth zoom in / out (telephoto <-> wide angle)
    if (zoomEnabled) {
      const waveA = Math.sin(simTime * ZOOM_SPEED);
      const waveB = Math.sin(simTime * ZOOM_SPEED * 0.43 + 1.4);
      const zoomMix = 0.5 + 0.5 * Math.tanh((waveA * 0.65 + waveB * 0.55) * 1.6);
      const targetFov = FOV_MIN + (FOV_MAX - FOV_MIN) * zoomMix;
      curFov += (targetFov - curFov) * Math.min(1, dt * 3.0);
    } else {
      curFov = FOV_SCALE;
    }
    mat.uniforms.uFov.value = curFov;

    if (navState === "travel") {
      travelDist += dt * curSpeed;
      travelTimeSinceTurn += dt;
      if (travelDist >= segmentLen) {
        travelDist = 0;
        fromNode.copy(toNode);
        camPos.copy(fromNode);

        const move = chooseNextMove();
        if (move.turnDir !== 0) {
          toNode.copy(move.target);
          segmentLen = fromNode.distanceTo(toNode);
          beginTurn(move.turnDir);
        } else {
          toNode.copy(move.target);
          segmentLen = fromNode.distanceTo(toNode);
        }
      } else {
        camPos.copy(fromNode).addScaledVector(curFwd, travelDist);
      }
      updateCamUniforms(camPos, curRight, curUp, curFwd);
    } else {
      turnElapsed += dt;
      const rawT = Math.min(1, turnElapsed / TURN_DURATION);
      const easeT = rawT * rawT * (3 - 2 * rawT); // smoothstep
      curQuat.copy(startQuat).slerp(endQuat, easeT);
      const m = new THREE.Matrix4().makeRotationFromQuaternion(curQuat);
      m.extractBasis(tmpBasisX, tmpBasisY, tmpBasisZ);
      updateCamUniforms(fromNode, tmpBasisX, tmpBasisY, tmpBasisZ.negate());

      if (rawT >= 1) {
        navState = "travel";
        travelDist = 0;
        toNode.copy(nextNodeInDir(fromNode, curFwd));
        segmentLen = fromNode.distanceTo(toNode);
      }
    }

    mat.uniforms.uTime.value = simTime;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  // === INFO OVERLAY (toggled with I) ===
  if (container.id === "canvas-container") {
    container.style.position = "relative";
  }
  const oldInfoBtn = document.getElementById("cc-info-btn");
  if (oldInfoBtn) oldInfoBtn.remove();
  const oldInfoOverlay = document.getElementById("cc-info-overlay");
  if (oldInfoOverlay) oldInfoOverlay.remove();

  const infoBtn = document.createElement("button");
  infoBtn.id = "cc-info-btn";
  infoBtn.type = "button";
  infoBtn.textContent = "I · Info";
  infoBtn.style.cssText = [
    "position:absolute",
    "top:12px",
    "left:12px",
    "z-index:20",
    "background:rgba(15,16,18,0.72)",
    "color:#e8eaed",
    "border:1px solid rgba(255,255,255,0.18)",
    "border-radius:6px",
    "padding:5px 9px",
    "font:11px/1 ui-monospace,SFMono-Regular,Menlo,monospace",
    "letter-spacing:0.04em",
    "cursor:pointer",
    "backdrop-filter:blur(6px)",
  ].join(";");

  const infoOverlay = document.createElement("div");
  infoOverlay.id = "cc-info-overlay";
  infoOverlay.style.cssText = [
    "position:absolute",
    "top:44px",
    "left:12px",
    "z-index:21",
    "max-width:340px",
    "display:none",
    "flex-direction:column",
    "gap:8px",
    "background:rgba(15,16,18,0.88)",
    "color:#e8eaed",
    "border:1px solid rgba(255,255,255,0.18)",
    "border-radius:8px",
    "padding:12px 14px",
    "font:11px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace",
    "backdrop-filter:blur(10px)",
    "box-shadow:0 12px 30px rgba(0,0,0,0.45)",
  ].join(";");

  const infoTitle = document.createElement("div");
  infoTitle.textContent = "2-22 · Raymarched Menger Modular Lattice";
  infoTitle.style.cssText = "font-weight:600;font-size:12px;letter-spacing:0.03em;color:#f0b429;";
  infoOverlay.appendChild(infoTitle);

  const infoPrompt = document.createElement("div");
  infoPrompt.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js raymarched SDF architectural Menger sponge.";
  infoPrompt.style.cssText = "font-size:10px;color:#b8bec8;font-style:italic;";
  infoOverlay.appendChild(infoPrompt);

  const infoDesc = document.createElement("div");
  infoDesc.textContent = "The camera glides straight through an endless sunlit white sculpture filled with repeating square openings and occasional pops of primary color inside the cutouts. Soft daylight and crisp shadows give the carved hallways a calm, gallery-like feel. Drag your pointer to slide a clean slice through the structure.";
  infoDesc.style.cssText = "font-size:11px;color:#e8eaed;";
  infoOverlay.appendChild(infoDesc);

  const meta = {
    lewittNote: "LeWitt built finite white grids out of wood and metal. Before 2007, he couldn't carve an endless sunlit 3D maze that you can slice open live.",
  };
  const lewittEl = document.createElement("div");
  lewittEl.style.cssText = "font-size:10.5px;color:#d6dce6;background:rgba(240,180,41,0.08);border-left:2px solid #f0b429;padding:6px 8px;border-radius:0 4px 4px 0;";
  const lewittLabel = document.createElement("span");
  lewittLabel.textContent = "Why Sol LeWitt couldn't yet: ";
  lewittLabel.style.cssText = "color:#f0b429;font-weight:600;";
  lewittEl.appendChild(lewittLabel);
  lewittEl.appendChild(document.createTextNode(meta.lewittNote));
  infoOverlay.appendChild(lewittEl);

  const infoFooter = document.createElement("div");
  infoFooter.textContent = "Press I to close · Click canvas to cycle palette";
  infoFooter.style.cssText = "font-size:10px;color:#8e96a4;border-top:1px solid rgba(255,255,255,0.12);padding-top:6px;margin-top:2px;";
  infoOverlay.appendChild(infoFooter);

  let infoOpen = false;
  function toggleInfo() {
    infoOpen = !infoOpen;
    infoOverlay.style.display = infoOpen ? "flex" : "none";
  }

  infoBtn.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  infoBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleInfo(); });
  infoOverlay.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  infoOverlay.addEventListener("click", (e) => { e.stopPropagation(); });

  window.addEventListener("keydown", (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "i" || e.key === "I") {
      e.preventDefault();
      toggleInfo();
    }
  });

  container.appendChild(infoBtn);
  container.appendChild(infoOverlay);
})();
