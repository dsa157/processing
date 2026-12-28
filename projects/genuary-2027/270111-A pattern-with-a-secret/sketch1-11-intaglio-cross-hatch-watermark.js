/**
 * 1-11: Intaglio Cross-Hatch Watermark
 * Genuary 2027 - Day 11: A pattern with a hidden secret.
 * Version: 2026.12.28.14.45.00
 *
 * Botanical/scientific plate engraving in an asymmetric off-axis composition.
 * Parallel 45° and -45° burin hatch lines with drypoint chatter and tapered
 * endpoints encode an invisible watermark bitmap through localized cross-hatch
 * density. A virtual raking light sweeps across the grooves so the hidden
 * emblem glints briefly before receding into tonal shading.
 *
 * Zero Perlin/Simplex noise, zero Voronoi, zero L-systems.
 * Deterministic PRNG via mulberry32 seeded from SEED.
 */

// --- Core Template Parameters ---
const SEED = 11011; // default: 11011
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const RECORD_VIDEO = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
let PALETTE_INDEX = 0; // default: 0
const SHOW_GRID = false; // default: false

// --- Sketch-Specific Parameters ---
const HATCH_SPACING = 6.5; // default: 6.5
const CROSS_HATCH_SPACING = 5.5; // default: 5.5
const SEGMENT_LENGTH = 9; // default: 9
const DRYPOINT_CHATTER = 0.85; // default: 0.85
const BASE_STROKE_WEIGHT = 0.72; // default: 0.72
const WATERMARK_STROKE_BOOST = 0.92; // default: 0.92
const RAKING_WEIGHT_BOOST = 1.15; // default: 1.15
const RAKING_BAND_WIDTH = 130; // default: 130
const RAKING_SPEED = 0.0085; // default: 0.0085
const ENGRAVE_INTRO_FRAMES = 140; // default: 140
const PAPER_SPECKLE_COUNT = 2400; // default: 2400
const PAPER_FIBER_COUNT = 160; // default: 160
const PLATE_BEVEL_INSET = 10; // default: 10
const MOBILE_W = 480; // default: 480
const MOBILE_H = 800; // default: 800
const MASK_THRESHOLD = 128; // default: 128
const GRID_STEP = 40; // default: 40
const SUB_HATCH_ALPHA_RATIO = 0.58; // default: 0.58
const BASE_HATCH_ALPHA = 175; // default: 175
const WATERMARK_ALPHA_BOOST = 65; // default: 65
const FRAME_RATE_CAPTURE = 30; // default: 30

// 7 Hex Color Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
const PALETTES = [
  // 0: Antique Copperplate (Kuler-inspired)
  { name: "Antique Copperplate", bg: "#F4EFE2", ink: "#241E1A", accent: "#7C4D32", muted: "#C9BCA4", highlight: "#FFF9EB" },
  // 1: Prussian Engraving (Kuler-inspired)
  { name: "Prussian Engraving", bg: "#EEF1EE", ink: "#1B2C38", accent: "#4A6C7D", muted: "#BAC6CA", highlight: "#F9FCFC" },
  // 2: Herbarium Sepia (Kuler-inspired)
  { name: "Herbarium Sepia", bg: "#F2E9D8", ink: "#33261B", accent: "#6B5B3E", muted: "#C8B89B", highlight: "#FAF4E6" },
  // 3: Crimson Proof (Kuler-inspired)
  { name: "Crimson Proof", bg: "#F5ECEA", ink: "#2E1518", accent: "#8C2F39", muted: "#CEB2B0", highlight: "#FFF5F3" },
  // 4: Verdigris Folio (Kuler-inspired)
  { name: "Verdigris Folio", bg: "#ECEFE9", ink: "#1E2B24", accent: "#3E6B59", muted: "#B7C4BC", highlight: "#F7FAF5" },
  // 5: Grayscale
  { name: "Grayscale", bg: "#E8E8E8", ink: "#1F1F1F", accent: "#5A5A5A", muted: "#BDBDBD", highlight: "#FFFFFF" },
  // 6: Pure Black & White
  { name: "Pure Black & White", bg: "#FFFFFF", ink: "#000000", accent: "#000000", muted: "#000000", highlight: "#FFFFFF" }
];

let paperBuffer = null;
let maskBuffer = null;
let hatchSegments = [];
let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let plateX = 0;
let plateY = 0;
let plateW = 0;
let plateH = 0;

function mulberry32(a) {
  let state = a >>> 0;
  return function () {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getCanvasSize() {
  const isMobile = localStorage.getItem("cc_mobile_view") === "true";
  if (isMobile) {
    return { w: MOBILE_W, h: MOBILE_H };
  }
  const w = Math.min(windowWidth, MAX_WIDTH);
  const h = Math.min(windowHeight, MAX_HEIGHT);
  return { w: Math.max(240, w), h: Math.max(240, h) };
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX];
  if (INVERT_BG) {
    return {
      bg: pal.ink,
      ink: pal.bg,
      accent: pal.muted,
      muted: pal.accent,
      highlight: pal.highlight
    };
  }
  return pal;
}

function hexToRgbArray(hexStr) {
  const clean = hexStr.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function buildWatermarkMask() {
  maskBuffer = createGraphics(width, height);
  maskBuffer.pixelDensity(1);
  maskBuffer.background(0);
  maskBuffer.fill(255);
  maskBuffer.noStroke();

  // Asymmetric off-axis botanical compass / keyhole seal
  const cx = plateX + plateW * 0.44;
  const cy = plateY + plateH * 0.47;
  const rad = Math.min(plateW, plateH) * 0.27;

  maskBuffer.push();
  maskBuffer.translate(cx, cy);
  maskBuffer.rotate(-0.18);

  // Outer botanical medallion lobes (8 petals)
  const petalCount = 8;
  for (let i = 0; i < petalCount; i++) {
    maskBuffer.push();
    maskBuffer.rotate((TWO_PI * i) / petalCount);
    maskBuffer.ellipse(0, -rad * 0.62, rad * 0.34, rad * 0.92);
    maskBuffer.pop();
  }

  // Hollow ring carved out
  maskBuffer.fill(0);
  maskBuffer.ellipse(0, 0, rad * 0.96, rad * 0.96);

  // Inner sharp compass star + keyhole core
  maskBuffer.fill(255);
  maskBuffer.beginShape();
  const points = 8;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rad * 0.46 : rad * 0.16;
    const ang = (PI * i) / points;
    maskBuffer.vertex(cos(ang) * r, sin(ang) * r);
  }
  maskBuffer.endShape(CLOSE);

  // Off-axis hairline crescent satellite
  maskBuffer.pop();
  maskBuffer.fill(255);
  const satX = plateX + plateW * 0.72;
  const satY = plateY + plateH * 0.28;
  const satR = Math.min(plateW, plateH) * 0.085;
  maskBuffer.ellipse(satX, satY, satR * 2, satR * 2);
  maskBuffer.fill(0);
  maskBuffer.ellipse(satX + satR * 0.38, satY - satR * 0.24, satR * 1.65, satR * 1.65);

  maskBuffer.loadPixels();
}

function isInsideWatermark(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= width || iy >= height) return false;
  const idx = (iy * width + ix) * 4;
  return maskBuffer.pixels[idx] > MASK_THRESHOLD;
}

function buildPaperBuffer() {
  const rng = mulberry32(SEED + 99);
  const active = getActiveColors();
  paperBuffer = createGraphics(width, height);
  paperBuffer.pixelDensity(1);
  paperBuffer.background(active.bg);

  // Subtle cotton fibers
  const mutedRgb = hexToRgbArray(active.muted);
  paperBuffer.strokeWeight(0.8);
  for (let i = 0; i < PAPER_FIBER_COUNT; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const len = 8 + rng() * 24;
    const ang = rng() * TWO_PI;
    paperBuffer.stroke(mutedRgb[0], mutedRgb[1], mutedRgb[2], 32 + rng() * 34);
    paperBuffer.line(x, y, x + cos(ang) * len, y + sin(ang) * len);
  }

  // Fine mineral speckling
  const inkRgb = hexToRgbArray(active.ink);
  paperBuffer.noStroke();
  for (let i = 0; i < PAPER_SPECKLE_COUNT; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const sz = 0.6 + rng() * 1.4;
    const dark = rng() > 0.4;
    if (dark) {
      paperBuffer.fill(inkRgb[0], inkRgb[1], inkRgb[2], 12 + rng() * 18);
    } else {
      paperBuffer.fill(255, 255, 255, 20 + rng() * 25);
    }
    paperBuffer.rect(x, y, sz, sz);
  }

  // Engraved plate bevel margin
  paperBuffer.noFill();
  paperBuffer.stroke(mutedRgb[0], mutedRgb[1], mutedRgb[2], 150);
  paperBuffer.strokeWeight(1.2);
  paperBuffer.rect(plateX - PLATE_BEVEL_INSET, plateY - PLATE_BEVEL_INSET, plateW + PLATE_BEVEL_INSET * 2, plateH + PLATE_BEVEL_INSET * 2);
  paperBuffer.stroke(inkRgb[0], inkRgb[1], inkRgb[2], 95);
  paperBuffer.strokeWeight(0.75);
  paperBuffer.rect(plateX, plateY, plateW, plateH);
}

function generateDiagonalLines(spacing, angleSign, secondaryOnly, rng) {
  const segs = [];
  const diagSpan = plateW + plateH;

  for (let d = -plateH; d <= diagSpan; d += spacing) {
    // Line equation: y = plateY + slope*(x - plateX) + d
    const stepX = SEGMENT_LENGTH * 0.7071;
    let prevX = null;
    let prevY = null;
    let inRun = false;

    for (let lx = 0; lx <= plateW; lx += stepX) {
      const px = plateX + lx;
      const py = angleSign > 0 ? plateY + lx + d : plateY + plateH - lx - d;

      if (px < plateX + 2 || px > plateX + plateW - 2 || py < plateY + 2 || py > plateY + plateH - 2) {
        inRun = false;
        prevX = null;
        prevY = null;
        continue;
      }

      const masked = isInsideWatermark(px, py);
      if (secondaryOnly && !masked) {
        inRun = false;
        prevX = null;
        prevY = null;
        continue;
      }

      const nx = angleSign > 0 ? -0.7071 : 0.7071;
      const ny = 0.7071;
      const jitter = (rng() - 0.5) * 2 * DRYPOINT_CHATTER;
      const jx = px + nx * jitter;
      const jy = py + ny * jitter;

      if (prevX !== null && inRun) {
        // Taper weight near edges
        const edgeDist = Math.min(
          px - plateX,
          plateX + plateW - px,
          py - plateY,
          plateY + plateH - py
        );
        const edgeTaper = Math.min(1, edgeDist / 26);
        segs.push({
          x1: prevX,
          y1: prevY,
          x2: jx,
          y2: jy,
          mx: (prevX + jx) * 0.5,
          my: (prevY + jy) * 0.5,
          masked: masked,
          secondary: secondaryOnly,
          taper: edgeTaper,
          order: (px - plateX + (py - plateY) * 0.35) / (plateW + plateH * 0.35)
        });
      }

      prevX = jx;
      prevY = jy;
      inRun = true;
    }
  }
  return segs;
}

function initScene() {
  plateX = PADDING;
  plateY = PADDING;
  plateW = width - PADDING * 2;
  plateH = height - PADDING * 2;

  const rng = mulberry32(SEED);
  buildWatermarkMask();
  buildPaperBuffer();

  const primary = generateDiagonalLines(HATCH_SPACING, 1, false, rng);
  const cross = generateDiagonalLines(CROSS_HATCH_SPACING, -1, true, rng);
  const subtleBgCross = generateDiagonalLines(HATCH_SPACING * 2.1, -1, false, rng);

  // Mark sparse background cross-hatch
  for (let i = 0; i < subtleBgCross.length; i++) {
    subtleBgCross[i].subtleBg = true;
  }

  hatchSegments = primary.concat(subtleBgCross, cross);
}

function startVideoRecordingIfEnabled() {
  if (!RECORD_VIDEO || isRecording) return;
  try {
    const canvasEl = document.querySelector("canvas");
    if (!canvasEl || typeof canvasEl.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      return;
    }
    const stream = canvasEl.captureStream(FRAME_RATE_CAPTURE);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    mediaRecorder = new MediaRecorder(stream, { mimeType: mime });
    recordedChunks = [];
    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sketch1-11-intaglio-watermark.webm";
      a.click();
      URL.revokeObjectURL(url);
    };
    mediaRecorder.start();
    isRecording = true;
  } catch (err) {
    // Gracefully skip if recording is unsupported
  }
}

function setup() {
  const size = getCanvasSize();
  createCanvas(size.w, size.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  initScene();
  startVideoRecordingIfEnabled();

  window.addEventListener("mobileviewchange", () => {
    const next = getCanvasSize();
    resizeCanvas(next.w, next.h);
    initScene();
  });
}

function drawOptionalGrid(active) {
  if (!SHOW_GRID) return;
  const mutedRgb = hexToRgbArray(active.muted);
  stroke(mutedRgb[0], mutedRgb[1], mutedRgb[2], 70);
  strokeWeight(0.5);
  for (let x = plateX; x <= plateX + plateW; x += GRID_STEP) {
    line(x, plateY, x, plateY + plateH);
  }
  for (let y = plateY; y <= plateY + plateH; y += GRID_STEP) {
    line(plateX, y, plateX + plateW, y);
  }
}

function draw() {
  const active = getActiveColors();
  const inkRgb = hexToRgbArray(active.ink);
  const accentRgb = hexToRgbArray(active.accent);
  const hiRgb = hexToRgbArray(active.highlight);

  image(paperBuffer, 0, 0);
  drawOptionalGrid(active);

  const revealProgress = Math.min(1, frameCount / ENGRAVE_INTRO_FRAMES);
  // Sweeping virtual raking light position
  const sweepPhase = (frameCount * RAKING_SPEED) % 1.6;
  const sweepPos = plateX - RAKING_BAND_WIDTH + sweepPhase * (plateW + RAKING_BAND_WIDTH * 2);

  // Subtle raking light paper sheen
  noStroke();
  const sheenSteps = 8;
  for (let s = 0; s < sheenSteps; s++) {
    const frac = s / sheenSteps;
    const bandW = RAKING_BAND_WIDTH * (1.2 - frac * 0.85);
    const alpha = (1 - Math.abs(frac - 0.5) * 2) * 14;
    fill(hiRgb[0], hiRgb[1], hiRgb[2], alpha);
    rect(sweepPos - bandW * 0.5, plateY, bandW, plateH);
  }

  for (let i = 0; i < hatchSegments.length; i++) {
    const seg = hatchSegments[i];
    if (seg.order > revealProgress) continue;

    // Distance to sweeping raking light (diagonal tilt)
    const lightDist = Math.abs(seg.mx + (seg.my - height * 0.5) * 0.25 - sweepPos);
    const glint = Math.max(0, 1 - lightDist / RAKING_BAND_WIDTH);
    const glintCurve = glint * glint;

    let w = BASE_STROKE_WEIGHT * seg.taper;
    let alpha = BASE_HATCH_ALPHA;

    if (seg.subtleBg) {
      alpha = BASE_HATCH_ALPHA * SUB_HATCH_ALPHA_RATIO;
      w *= 0.8;
    }

    if (seg.masked) {
      w += WATERMARK_STROKE_BOOST * seg.taper + glintCurve * RAKING_WEIGHT_BOOST;
      alpha = Math.min(255, BASE_HATCH_ALPHA + WATERMARK_ALPHA_BOOST + glintCurve * 40);
      stroke(accentRgb[0], accentRgb[1], accentRgb[2], alpha);
    } else {
      w += glintCurve * 0.22;
      stroke(inkRgb[0], inkRgb[1], inkRgb[2], alpha * (0.85 + glintCurve * 0.15));
    }

    strokeWeight(Math.max(0.25, w));
    line(seg.x1, seg.y1, seg.x2, seg.y2);
  }

  // Minimal plate index mark in margin (off-axis botanical plate aesthetic)
  fill(inkRgb[0], inkRgb[1], inkRgb[2], 140);
  noStroke();
  textFont("monospace");
  textSize(9);
  textAlign(RIGHT, TOP);
  text("PL. XI  •  " + active.name.toUpperCase(), plateX + plateW, plateY + plateH + 14);

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-11-" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      if (isRecording && mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
      }
      noLoop();
    }
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  buildPaperBuffer();
}

function windowResized() {
  const next = getCanvasSize();
  resizeCanvas(next.w, next.h);
  initScene();
}
