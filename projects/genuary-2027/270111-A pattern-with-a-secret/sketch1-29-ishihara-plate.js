/**
 * 1-29: Ishihara Dot Plate
 * Genuary 2029 - Day 11: A pattern with a hidden secret.
 *
 * Dynamic generative Ishihara-style pseudoisochromatic field filling the
 * entire padded rectangular canvas. Non-overlapping circles are deterministically
 * packed using a seeded PRNG and sampled against an offscreen typographic mask.
 * Foreground and background dots share similar brightness ranges while differing
 * subtly in hue confusion pairs (plus slight breathing luminance/radius wave
 * motion). Hovering or pressing adds a gentle optical reveal shimmer; clicking
 * the canvas cycles through all palettes.
 *
 * Version: 2026.12.29.15.30.00
 */

// --- Top-Level Parameters (with original defaults) ---
const SKETCH_ID = "sketch1-29-ishihara-plate"; // default: "sketch1-29-ishihara-plate"
const SEED = 11029; // default: 11029
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const MOBILE_WIDTH = 450; // default: 450 (exact 9:16 with 800 height)
const MOBILE_HEIGHT = 800; // default: 800
const MIN_CANVAS_DIM = 240; // default: 240
const PADDING = 0; // default: 40
const TEXT_PADDING = 20; // default: 20 (inner margin for text layout inside dot field)
const INVERT_BG = false; // default: false
const SAVE_FRAMES = false; // default: false
const RECORD_VIDEO = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const PALETTE_INDEX = 0; // default: 0
const SHOW_GRID = false; // default: false

// --- Ishihara Plate Parameters ---
const SECRET_LINES = ["COLOR", "BLIND", "PEOPLE", "SUCK"]; // default: ["ARE", "YOU", "COLOR", "BLIND?"]
const TARGET_DOT_COUNT = 12000; // default: 12000
const MIN_DOT_RADIUS = 1.9; // default: 1.9
const MAX_DOT_RADIUS = 4.5; // default: 4.5
const LARGE_DOT_BIAS = 2.0; // default: 2.0 (power curve favoring smaller fillers)
const DOT_GAP = 0.65; // default: 0.65 (minimum spacing between circles)
const MAX_PACK_ATTEMPTS = 95000; // default: 95000
const MASK_MAX_DIM = 512; // default: 512
const MASK_THRESHOLD = 110; // default: 110
const MASK_TEXT_HEIGHT_RATIO = 0.24; // default: 0.24 (fraction of mask height per line)
const MASK_TEXT_WIDTH_MARGIN = 0.95; // default: 0.95 (max fraction of mask width)
const MASK_LINE_SPACING = 1.02; // default: 1.02
const MASK_STROKE_RATIO = 0.032; // default: 0.032 (balanced weight for clean sans-serif)
const CHAOS_SPEED = 0.015; // default: 0.045 (global speed multiplier for roaming; higher = faster swirl across the canvas)
const CHAOS_EASE_SEC = 1.1; // default: 1.1 (seconds spent smoothly scattering outward from or settling back into the packed positions)
const ANIMATE_DURATION_SEC = 4.0; // default: 4.0 (total seconds of chaotic roaming per loop, including scatter in/out ease)
const REST_DURATION_SEC = 4.0; // default: 2.0 (seconds dots hold still in full Ishihara color before the B&W reveal)
const REVEAL_DURATION_SEC = 2.0; // default: 2.5 (seconds the hidden message stays revealed in B&W after the rest period)
const REVEAL_EASE_SEC = 0.45; // default: 0.45 (seconds to cross-fade between color and B&W at the start/end of reveal)
const REVEAL_FG_EXPAND = 0.16; // default: 0.16 (fraction to enlarge letter dots during B&W reveal so strokes look solid; 0.16 = +16%)
const CHAOS_MIN_FREQ = 0.25; // default: 0.65 (lowest per-dot oscillation rate multiplier; controls speed of the slowest roaming dots)
const CHAOS_MAX_FREQ = 0.55; // default: 1.85 (highest per-dot oscillation rate multiplier; widens spread between fast and slow dots for chaos)
const CYCLE_FRAMES = Math.max(
  1,
  Math.round((ANIMATE_DURATION_SEC + REST_DURATION_SEC + REVEAL_DURATION_SEC) * ANIMATION_SPEED)
); // computed seamless loop length (frames)
const MAX_FRAMES = CYCLE_FRAMES; // default: 900 (locked to 1 exact seamless cycle; set 0 for unlimited)
const AUTO_CYCLE_PALETTE = true; // default: true (advance to next palette after each completed cycle)
const GRID_DIVISIONS = 8; // default: 8
const SPATIAL_CELL_SIZE = 7; // default: 7
const TWO_PI_VAL = 6.2831853; // default: 2 * PI
const HEX_BASE = 16; // default: 16
const BYTE_MAX = 255; // default: 255

// 7 Palettes: 5 Adobe Kuler-inspired Ishihara confusion palettes, 1 Grayscale, 1 Pure B&W
// Structure: { name, bg, fgDots: [hex...], bgDots: [hex...] }
const PALETTES = [
  {
    // 0: Kuler - Classic Ishihara (Sage/Olive vs Coral/Terracotta)
    name: "Classic Ishihara",
    bg: "#F6F3EC",
    fgDots: ["#E86A4A", "#F28B50", "#D95338", "#F4A261"],
    bgDots: ["#7D9B76", "#95B08C", "#6A8663", "#B5C49E"],
  },
  {
    // 1: Kuler - Protan Plate (Teal/Mint vs Dusty Rose/Amber)
    name: "Protan Plate",
    bg: "#F3F4F0",
    fgDots: ["#D97272", "#E49178", "#C85A60", "#EBA88E"],
    bgDots: ["#5E9187", "#7AA89D", "#4D7C73", "#98BFA9"],
  },
  {
    // 3: Kuler - Botanical Ochre (Moss/Chartreuse vs Rust/Brick)
    name: "Botanical Ochre",
    bg: "#1B1E1A",
    fgDots: ["#C95C3A", "#DD7448", "#B5482E", "#E8925A"],
    bgDots: ["#6F8254", "#849866", "#5C6D44", "#9EB07F"],
  },
  {
    // 4: Kuler - Retro Print (Slate Blue vs Vermilion)
    name: "Retro Print",
    bg: "#F4EFE6",
    fgDots: ["#E04F3E", "#EE6F52", "#C93B2B", "#F49072"],
    bgDots: ["#627D82", "#7C979C", "#4F686D", "#9DB2B5"],
  },
];

// --- Runtime State ---
let activePaletteIndex = PALETTE_INDEX;
let dots = [];
let maskCanvas = null;
let maskPixels = null;
let maskW = MASK_MAX_DIM;
let maskH = MASK_MAX_DIM;
let innerW = 720;
let innerH = 720;
let originX = PADDING;
let originY = PADDING;
let revealMix = 0;
let cycleStartFrame = 1;
let lastCycleIndex = 0;
let mediaRecorder = null;
let recordedChunks = [];

function createRng(seedVal) {
  let state = seedVal >>> 0;
  return function nextRand() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgbTuple(hex) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), HEX_BASE),
    parseInt(clean.slice(2, 4), HEX_BASE),
    parseInt(clean.slice(4, 6), HEX_BASE),
  ];
}

function readMobilePreference() {
  try {
    return (
      typeof window !== "undefined" &&
      window.localStorage &&
      window.localStorage.getItem("cc_mobile_view") === "true"
    );
  } catch (err) {
    return false;
  }
}

function computeCanvasSize(forceMobile) {
  const isMobile =
    typeof forceMobile === "boolean" ? forceMobile : readMobilePreference();
  if (isMobile) {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  const w = Math.max(MIN_CANVAS_DIM, Math.min(MAX_WIDTH, windowWidth));
  const h = Math.max(MIN_CANVAS_DIM, Math.min(MAX_HEIGHT, windowHeight));
  return { w: Math.floor(w), h: Math.floor(h) };
}

function buildMask() {
  innerW = Math.max(100, width - PADDING * 2);
  innerH = Math.max(100, height - PADDING * 2);
  const aspect = innerW / innerH;
  if (aspect >= 1) {
    maskW = MASK_MAX_DIM;
    maskH = Math.max(128, Math.round(MASK_MAX_DIM / aspect));
  } else {
    maskH = MASK_MAX_DIM;
    maskW = Math.max(128, Math.round(MASK_MAX_DIM * aspect));
  }

  if (maskCanvas) {
    maskCanvas.remove();
  }
  maskCanvas = createGraphics(maskW, maskH);
  maskCanvas.pixelDensity(1);
  maskCanvas.background(0);
  maskCanvas.fill(BYTE_MAX);
  maskCanvas.stroke(BYTE_MAX);
  maskCanvas.strokeJoin(ROUND);
  maskCanvas.textAlign(CENTER, CENTER);
  maskCanvas.textStyle(BOLD);
  maskCanvas.textFont("sans-serif");

  // Compute each line's font size individually within TEXT_PADDING so words stay
  // inset cleanly even when canvas PADDING is 0.
  const ctx = maskCanvas.drawingContext;
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineJoin = "round";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const padX = (TEXT_PADDING / innerW) * maskW;
  const padY = (TEXT_PADDING / innerH) * maskH;
  const availW = Math.max(32, maskW - padX * 2);
  const availH = Math.max(32, maskH - padY * 2);
  const slotH = availH / SECRET_LINES.length;
  const maxW = availW;
  for (let i = 0; i < SECRET_LINES.length; i++) {
    let fSize = slotH * (MASK_TEXT_HEIGHT_RATIO * SECRET_LINES.length / MASK_LINE_SPACING);
    ctx.font = "900 " + fSize + 'px "Helvetica Neue", Arial, sans-serif';
    const lw = ctx.measureText(SECRET_LINES[i]).width;
    if (lw > maxW && lw > 0) {
      fSize *= maxW / lw;
      ctx.font = "900 " + fSize + 'px "Helvetica Neue", Arial, sans-serif';
    }
    ctx.lineWidth = fSize * MASK_STROKE_RATIO;
    const cy = maskH * 0.5 + (i - (SECRET_LINES.length - 1) * 0.5) * slotH;
    ctx.fillText(SECRET_LINES[i], maskW * 0.5, cy);
    ctx.strokeText(SECRET_LINES[i], maskW * 0.5, cy);
  }
  maskCanvas.loadPixels();
  maskPixels = maskCanvas.pixels;
}

function sampleMask(u, v) {
  if (!maskPixels) return false;
  const px = Math.floor(u * maskW);
  const py = Math.floor(v * maskH);
  if (px < 0 || px >= maskW || py < 0 || py >= maskH) return false;
  const idx = (py * maskW + px) * 4;
  return maskPixels[idx] > MASK_THRESHOLD;
}

function packDots() {
  dots = [];
  innerW = Math.max(100, width - PADDING * 2);
  innerH = Math.max(100, height - PADDING * 2);
  originX = PADDING;
  originY = PADDING;

  const rng = createRng(SEED);
  const cols = Math.ceil(innerW / SPATIAL_CELL_SIZE) + 2;
  const rows = Math.ceil(innerH / SPATIAL_CELL_SIZE) + 2;
  const buckets = Array.from({ length: cols * rows }, () => []);

  function cellIndexX(val) {
    return Math.floor(val / SPATIAL_CELL_SIZE) + 1;
  }
  function cellIndexY(val) {
    return Math.floor(val / SPATIAL_CELL_SIZE) + 1;
  }

  for (let attempt = 0; attempt < MAX_PACK_ATTEMPTS && dots.length < TARGET_DOT_COUNT; attempt++) {
    const rad =
      MIN_DOT_RADIUS + Math.pow(rng(), LARGE_DOT_BIAS) * (MAX_DOT_RADIUS - MIN_DOT_RADIUS);
    const usableW = innerW - (rad + DOT_GAP) * 2;
    const usableH = innerH - (rad + DOT_GAP) * 2;
    if (usableW <= 0 || usableH <= 0) continue;

    const dx = rad + DOT_GAP + rng() * usableW;
    const dy = rad + DOT_GAP + rng() * usableH;

    const gx = cellIndexX(dx);
    const gy = cellIndexY(dy);
    let overlaps = false;

    for (let oy = -1; oy <= 1 && !overlaps; oy++) {
      for (let ox = -1; ox <= 1 && !overlaps; ox++) {
        const cx = gx + ox;
        const cy = gy + oy;
        if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) continue;
        const list = buckets[cy * cols + cx];
        for (let k = 0; k < list.length; k++) {
          const other = dots[list[k]];
          const ddx = dx - other.dx;
          const ddy = dy - other.dy;
          const minDist = rad + other.r + DOT_GAP;
          if (ddx * ddx + ddy * ddy < minDist * minDist) {
            overlaps = true;
            break;
          }
        }
      }
    }

    if (overlaps) continue;

    const u = dx / innerW;
    const v = dy / innerH;
    const isFg = sampleMask(u, v);
    const dotIdx = dots.length;
    dots.push({
      dx,
      dy,
      r: rad,
      isFg,
      toneIdx: Math.floor(rng() * 4),
      phaseX: rng() * TWO_PI_VAL,
      phaseY: rng() * TWO_PI_VAL,
      freqX: CHAOS_MIN_FREQ + rng() * (CHAOS_MAX_FREQ - CHAOS_MIN_FREQ),
      freqY: CHAOS_MIN_FREQ + rng() * (CHAOS_MAX_FREQ - CHAOS_MIN_FREQ),
    });
    if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
      buckets[gy * cols + gx].push(dotIdx);
    }
  }
}

function startVideoRecordingIfEnabled() {
  if (!RECORD_VIDEO) return;
  try {
    const canvasEl = document.querySelector("canvas");
    if (!canvasEl || typeof canvasEl.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      return;
    }
    const stream = canvasEl.captureStream(ANIMATION_SPEED);
    mediaRecorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    recordedChunks = [];
    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = SKETCH_ID + ".webm";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    };
    mediaRecorder.start();
  } catch (err) {
    mediaRecorder = null;
  }
}

function setup() {
  const dims = computeCanvasSize();
  createCanvas(dims.w, dims.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_RESET_CYCLE = () => {
    cycleStartFrame = frameCount;
    lastCycleIndex = 0;
  };

  buildMask();
  packDots();
  startVideoRecordingIfEnabled();

  window.addEventListener("mobileviewchange", (ev) => {
    const isMobile = ev && ev.detail ? Boolean(ev.detail.mobile) : false;
    const next = computeCanvasSize(isMobile);
    resizeCanvas(next.w, next.h);
    buildMask();
    packDots();
  });
}

function draw() {
  const elapsedFrames = Math.max(0, frameCount - cycleStartFrame);
  const cycleIndex = Math.floor(elapsedFrames / CYCLE_FRAMES);
  if (AUTO_CYCLE_PALETTE && cycleIndex > lastCycleIndex) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
    lastCycleIndex = cycleIndex;
  }
  const cyclePos = elapsedFrames % CYCLE_FRAMES;

  const pal = PALETTES[activePaletteIndex];
  const rawBg = hexToRgbTuple(pal.bg);
  const bgCol = INVERT_BG
    ? [BYTE_MAX - rawBg[0], BYTE_MAX - rawBg[1], BYTE_MAX - rawBg[2]]
    : rawBg;

  // 3-phase cycle: Chaos -> Rest (Ishihara color) -> Reveal (B&W)
  const animFrames = Math.max(1, ANIMATE_DURATION_SEC * ANIMATION_SPEED);
  const restFrames = Math.max(0, REST_DURATION_SEC * ANIMATION_SPEED);
  const revealFrames = Math.max(0, REVEAL_DURATION_SEC * ANIMATION_SPEED);
  const cycleFrames = animFrames + restFrames + revealFrames;
  const chaosEaseFrames = Math.max(1, Math.min(CHAOS_EASE_SEC * ANIMATION_SPEED, animFrames * 0.5));
  const revealEaseFrames = Math.max(1, Math.min(REVEAL_EASE_SEC * ANIMATION_SPEED, revealFrames * 0.5 || 1));

  let chaosFactor = 0;
  let targetReveal = 0;

  if (cyclePos < animFrames) {
    const rampIn = Math.min(1, cyclePos / chaosEaseFrames);
    const rampOut = Math.min(1, (animFrames - cyclePos) / chaosEaseFrames);
    const rawChaos = Math.min(rampIn, rampOut);
    chaosFactor = rawChaos * rawChaos * (3 - 2 * rawChaos);
  } else if (cyclePos >= animFrames + restFrames && revealFrames > 0) {
    const rp = cyclePos - (animFrames + restFrames);
    const fadeIn = Math.min(1, rp / revealEaseFrames);
    const fadeOut = Math.min(1, (revealFrames - rp) / revealEaseFrames);
    const rawRev = Math.min(fadeIn, fadeOut);
    targetReveal = rawRev * rawRev * (3 - 2 * rawRev);
  }

  revealMix = targetReveal;
  const isPureBW = activePaletteIndex === 6;

  // Cross-fade background toward pure white (or black if INVERT_BG) during reveal
  const bwBg = INVERT_BG ? 0 : BYTE_MAX;
  const bwFg = INVERT_BG ? BYTE_MAX : 0;
  background(
    lerp(bgCol[0], bwBg, revealMix),
    lerp(bgCol[1], bwBg, revealMix),
    lerp(bgCol[2], bwBg, revealMix)
  );

  // Use cyclePos so every loop replays the exact same trajectory seamlessly
  const t = cyclePos * CHAOS_SPEED;
  const halfW = innerW * 0.5;
  const halfH = innerH * 0.5;
  noStroke();

  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    const restX = originX + d.dx;
    const restY = originY + d.dy;

    let drawX = restX;
    let drawY = restY;
    if (chaosFactor > 0.001) {
      const cx = originX + halfW + Math.sin(t * d.freqX + d.phaseX) * halfW;
      const cy = originY + halfH + Math.cos(t * d.freqY + d.phaseY) * halfH;
      drawX = lerp(restX, cx, chaosFactor);
      drawY = lerp(restY, cy, chaosFactor);
    }

    const hexList = d.isFg ? pal.fgDots : pal.bgDots;
    const rgb = hexToRgbTuple(hexList[d.toneIdx % hexList.length]);

    let rVal = rgb[0];
    let gVal = rgb[1];
    let bVal = rgb[2];

    if (INVERT_BG && !isPureBW) {
      rVal = BYTE_MAX - rVal;
      gVal = BYTE_MAX - gVal;
      bVal = BYTE_MAX - bVal;
    }

    const useBW = isPureBW || revealMix > 0.01;
    if (isPureBW) {
      noStroke();
      fill(d.isFg ? bwFg : bwBg);
    } else if (useBW) {
      const targetDot = d.isFg ? bwFg : bwBg;
      noStroke();
      fill(
        lerp(rVal, targetDot, revealMix),
        lerp(gVal, targetDot, revealMix),
        lerp(bVal, targetDot, revealMix)
      );
    } else {
      noStroke();
      fill(rVal, gVal, bVal);
    }

    const revealScale = d.isFg ? 1 + revealMix * REVEAL_FG_EXPAND : 1 - revealMix * 0.12;
    const rDraw = d.r * revealScale;
    circle(drawX, drawY, rDraw * 2);
  }

  if (SHOW_GRID) {
    stroke(120, 90);
    strokeWeight(1);
    noFill();
    rect(originX, originY, innerW, innerH);
    const stepX = innerW / GRID_DIVISIONS;
    const stepY = innerH / GRID_DIVISIONS;
    for (let g = 1; g < GRID_DIVISIONS; g++) {
      line(originX + g * stepX, originY, originX + g * stepX, originY + innerH);
      line(originX, originY + g * stepY, originX + innerW, originY + g * stepY);
    }
  }

  if (typeof window.__CC_ON_FRAME === "function") {
    window.__CC_ON_FRAME();
  }

  if (SAVE_FRAMES) {
    saveCanvas(SKETCH_ID + "-" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      }
      noLoop();
    }
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
}
