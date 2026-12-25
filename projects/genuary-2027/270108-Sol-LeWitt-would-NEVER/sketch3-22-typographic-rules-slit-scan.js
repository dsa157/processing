/**
 * Sketch 3-22: Typographic Rules Dissolved by Slit-Scan
 * Prompt: "Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js swiss grid poster melting smoothly via slit-scan shader."
 * Version: 2026.12.24.15.45.00
 */
(() => {
  // === Parameters (with original suggested defaults) ===
  const SEED = 32227; // default: 32227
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
    // 1. Classic Swiss Red / Black / Cream
    { bg: "#F4F1EA", fg: "#161618", colors: ["#E03124", "#1F5EA8", "#F2C12E", "#161618"] },
    // 2. Zurich Cobalt
    { bg: "#EEF2F5", fg: "#141C24", colors: ["#005B96", "#D93B2B", "#E8B923", "#141C24"] },
    // 3. Modernist Terracotta
    { bg: "#F3ECE2", fg: "#231E1A", colors: ["#C8553D", "#264653", "#E9C46A", "#231E1A"] },
    // 4. Constructivist Forest
    { bg: "#F0F2ED", fg: "#19221C", colors: ["#D62828", "#2A9D8F", "#F4A261", "#19221C"] },
    // 5. Inverted Velvet Poster
    { bg: "#121318", fg: "#F4F1EA", colors: ["#FF4D6D", "#4CC9F0", "#FFD166", "#F4F1EA"] },
    // 6. Grayscale
    { bg: "#EAEAEA", fg: "#141414", colors: ["#333333", "#666666", "#999999", "#141414"] },
    // 7. Pure Black & White
    { bg: "#FFFFFF", fg: "#000000", colors: ["#000000", "#000000", "#FFFFFF", "#000000"] }
  ];

  function getActiveColors() {
    const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
    return { bg: INVERT_BG ? pal.fg : pal.bg, fg: INVERT_BG ? pal.bg : pal.fg, colors: pal.colors };
  }

  // Generate high-contrast Swiss International Style poster on offscreen canvas
  const posterCanvas = document.createElement("canvas");
  posterCanvas.width = 512;
  posterCanvas.height = 512;
  const ctx = posterCanvas.getContext("2d");
  const posterTex = new THREE.CanvasTexture(posterCanvas);

  function drawPoster() {
    const active = getActiveColors();
    ctx.fillStyle = active.bg;
    ctx.fillRect(0, 0, 512, 512);

    const cols = 4;
    const rows = 4;
    const cell = 512 / cols;
    let num = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cell;
        const y = r * cell;
        const mode = (r * 3 + c * 5 + Math.floor(rng() * 3)) % 4;
        if (mode === 0) {
          ctx.fillStyle = active.colors[0];
          ctx.fillRect(x + 8, y + 8, cell - 16, cell - 16);
        } else if (mode === 1) {
          ctx.fillStyle = active.colors[1];
          ctx.beginPath();
          ctx.arc(x + cell * 0.5, y + cell * 0.5, cell * 0.36, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === 2) {
          ctx.strokeStyle = active.colors[3];
          ctx.lineWidth = 5;
          for (let d = -cell; d < cell; d += 18) {
            ctx.beginPath();
            ctx.moveTo(x + Math.max(0, d), y + Math.max(0, -d));
            ctx.lineTo(x + Math.min(cell, cell + d), y + Math.min(cell, cell - d));
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = active.colors[2];
          ctx.fillRect(x + 8, y + cell * 0.42, cell - 16, cell * 0.48);
        }

        // Crisp numbered Swiss grid labels
        ctx.fillStyle = mode === 0 || mode === 1 ? active.bg : active.fg;
        ctx.font = "bold 28px Helvetica, Arial, sans-serif";
        ctx.fillText(String(num).padStart(2, "0"), x + 16, y + 38);
        num++;

        if (SHOW_GRID) {
          ctx.strokeStyle = active.fg;
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, cell, cell);
        }
      }
    }
    posterTex.needsUpdate = true;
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
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    tPoster: { value: posterTex },
    uTime: { value: 0 },
    uScanX: { value: 0.5 },
    uLineCol: { value: new THREE.Color("#E03124") }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tPoster;
      uniform float uTime;
      uniform float uScanX;
      uniform vec3 uLineCol;
      varying vec2 vUv;

      void main() {
        vec2 uv = vUv;
        if (uv.x < uScanX) {
          // Left of scanline: razor-sharp Swiss grid truth
          gl_FragColor = texture2D(tPoster, uv);
        } else {
          // Right of scanline: slit-scan stretched velvet ribbons
          float d = uv.x - uScanX;
          float wave = sin(uv.y * 14.0 - uTime * 2.2 + d * 8.0) * 0.045;
          float driftY = uv.y + wave * smoothstep(0.0, 0.25, d);
          vec2 sampleUv = vec2(uScanX - 0.005 * sin(uTime * 1.4 + d * 12.0), clamp(driftY, 0.0, 1.0));
          vec3 base = texture2D(tPoster, sampleUv).rgb;
          // Subtle chromatic shimmer along stretched bands
          vec3 shift = vec3(
            texture2D(tPoster, sampleUv + vec2(0.0, 0.006 * d)).r,
            base.g,
            texture2D(tPoster, sampleUv - vec2(0.0, 0.006 * d)).b
          );
          float sheen = 0.92 + 0.08 * sin(d * 32.0 - uTime * 3.0);
          gl_FragColor = vec4(shift * sheen, 1.0);
        }
        // Scanline rule
        if (abs(uv.x - uScanX) < 0.004) {
          gl_FragColor = vec4(uLineCol, 1.0);
        }
      }
    `
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  function applyPalette() {
    drawPoster();
    const active = getActiveColors();
    uniforms.uLineCol.value.set(active.colors[0]);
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
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("mobileviewchange", resize);

  let pointerActive = false;
  let scanTarget = 0.5;
  window.addEventListener("pointermove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    scanTarget = Math.max(0.06, Math.min(0.94, (e.clientX - rect.left) / Math.max(1, rect.width)));
    pointerActive = true;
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
  function animate() {
    if (SAVE_FRAMES && frameCount >= MAX_FRAMES) {
      if (mediaRecorder && mediaRecorder.state === "recording") mediaRecorder.stop();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();
    uniforms.uTime.value = t;
    const autoScan = 0.5 + 0.36 * Math.sin(t * 0.52);
    const tgt = pointerActive ? scanTarget : autoScan;
    uniforms.uScanX.value += (tgt - uniforms.uScanX.value) * Math.min(1, dt * 6);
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
    titleEl.textContent = "3-22 · Typographic Rules Dissolved by Slit-Scan";
    titleEl.style.cssText = "font-weight:700;font-size:13px;margin-bottom:6px;color:#ffffff;";

    const promptEl = document.createElement("div");
    promptEl.textContent = "Prompt: Genuary 2027 Day 8: Sol LeWitt would NEVER — Three.js swiss grid poster melting smoothly via slit-scan shader.";
    promptEl.style.cssText = "font-size:11px;font-style:italic;color:rgba(215,220,232,0.85);margin-bottom:8px;";

    const descEl = document.createElement("div");
    descEl.textContent = "A neat grid of numbered squares and straight diagonal lines is divided by a moving vertical bar. On the left, everything stays sharp and still; on the right, the shapes smear into flowing, wavy ribbons of color. Move your mouse or finger across the screen to slide the dividing bar.";
    descEl.style.cssText = "font-size:11.5px;color:rgba(235,237,242,0.9);margin-bottom:10px;";

    const meta = { lewittNote: "Sol LeWitt wanted his grids and numbers to stay sharp and easy to read. He would never let a moving wave melt his tidy layout into wavy, trippy ribbons." };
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
