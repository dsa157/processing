/**
 * Sketch 1-23: Fourier Epicycle Point-Deposition Fountain
 * Genuary 2027 - Day 4: Pointillism
 * Version: 2026.12.23.11.18.00
 * Purpose: Extracts high-gradient contour points from image.png, decomposes them via a 110-term Discrete Fourier Transform (DFT) epicycle chain, and sprays stipple bursts from the rotor tip (no continuous lines drawn).
 * Controls: Click canvas to cycle 7 palettes & restart epicycle fountain; Press 'I' to invert ground; Press 'G' to toggle epicycle rotor circles.
 *
 * Contents:
 * 1. Configuration & Color Palettes
 * 2. State, Contour Path & DFT Decomposition
 * 3. Epicycle Rotor Evaluation & Airbrush Stipple Spray
 * 4. Event Handlers
 */

// === 1. Configuration & Color Palettes ===
const SEED = 10423; // default: 10423
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const MOBILE_WIDTH = 480; // default: 480
const MOBILE_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
let INVERT_BG = false; // default: false
let SHOW_GRID = false; // default: false
let PALETTE_INDEX = 0; // default: 0
let USE_IMAGE_COLORS = true; // default: true
const BG_COLOR_INDEX = 0; // default: 0
const IMAGE_FILE = "image.png"; // default: "image.png"
const ZOOM_IMAGE = 1.0; // default: 1.0 (1.0 = fit, >1.0 = zoom/crop to fill frame)

const PATH_SAMPLES = 520; // default: 520
const EPICYCLE_TERMS = 110; // default: 110
const SUBSTEPS_PER_FRAME = 14; // default: 14
const SPRAY_DOTS_PER_STEP = 18; // default: 18
const SPRAY_SPREAD_PX = 14.0; // default: 14.0
const BUF_RES = 180; // default: 180

const PALETTES = [
  // 0: Spectral Prism Ink (Adobe Kuler inspired)
  ["#10131A", "#F4EFE6", "#FF6B6B", "#4ECDC4", "#FFE66D"],
  // 1: Leonardo Chalk & Bistre (Adobe Kuler inspired)
  ["#F5EFE2", "#221C18", "#A64B32", "#4B6E75", "#C8963E"],
  // 2: Harmonic Blueprint Gold (Adobe Kuler inspired)
  ["#0D1B2A", "#E0E1DD", "#F4A261", "#48CAE4", "#E76F51"],
  // 3: Rose Madder & Indigo Study (Adobe Kuler inspired)
  ["#FAF6F0", "#1E2233", "#D1495B", "#30638E", "#EDAE49"],
  // 4: Nocturne Fireflies (Adobe Kuler inspired)
  ["#131515", "#FFFAFB", "#7DE2D1", "#339989", "#F3A712"],
  // 5: Harmonic Plate Grayscale
  ["#111111", "#F2F2F2", "#BDBDBD", "#888888", "#555555"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// === 2. State, Contour Path & DFT Decomposition ===
let srcImg;
let sprayLayer;
let imgPixels = null;
let bw = BUF_RES, bh = BUF_RES;
let epicycles = [];
let fourierTime = 0;
let drawRect = { x: 0, y: 0, w: 0, h: 0 };

function getCanvasSize() {
  const isMobile = document.body.classList.contains("mobile-view");
  return isMobile ? [MOBILE_WIDTH, MOBILE_HEIGHT] : [min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT)];
}

function setup() {
  const [cw, ch] = getCanvasSize();
  const cnv = createCanvas(cw, ch);
  const container = document.getElementById("canvas-container");
  if (container) cnv.parent(container);
  pixelDensity(min(window.devicePixelRatio || 1, 2));
  frameRate(ANIMATION_SPEED);
  loadImage(IMAGE_FILE, (img) => {
    srcImg = img;
    initEpicycles();
  });
}

function initEpicycles() {
  randomSeed(SEED);
  noiseSeed(SEED);
  fourierTime = 0;

  const availW = width - PADDING * 2;
  const availH = height - PADDING * 2;
  const imgW = (srcImg && srcImg.width > 0) ? srcImg.width : 800;
  const imgH = (srcImg && srcImg.height > 0) ? srcImg.height : 1000;
  const zoom = max(0.1, ZOOM_IMAGE);
  const effScale = min(availW / imgW, availH / imgH) * zoom;
  const w = min(availW, imgW * effScale);
  const h = min(availH, imgH * effScale);
  const cropW = w / effScale;
  const cropH = h / effScale;
  const cropX = (imgW - cropW) * 0.5;
  const cropY = (imgH - cropH) * 0.5;
  drawRect = { x: (width - w) * 0.5, y: (height - h) * 0.5, w, h };

  if (sprayLayer) sprayLayer.remove();
  sprayLayer = createGraphics(width, height);
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  sprayLayer.background(INVERT_BG ? pal[1] : pal[BG_COLOR_INDEX]);

  epicycles = [];
  if (!srcImg || srcImg.width === 0) return;

  bw = BUF_RES;
  bh = max(16, floor(BUF_RES * (drawRect.h / drawRect.w)));
  const pg = createGraphics(bw, bh);
  pg.pixelDensity(1);
  pg.image(srcImg, 0, 0, bw, bh, cropX, cropY, cropW, cropH);
  pg.loadPixels();
  imgPixels = new Uint8Array(pg.pixels);

  // Extract high-contrast edge anchor points and order into nearest-neighbor closed tour
  const rawPts = [];
  let tries = 0;
  while (rawPts.length < PATH_SAMPLES && tries < PATH_SAMPLES * 40) {
    tries++;
    const ix = floor(random(1, bw - 1));
    const iy = floor(random(1, bh - 1));
    const idx = (iy * bw + ix) * 4;
    const lumC = (0.299 * imgPixels[idx] + 0.587 * imgPixels[idx + 1] + 0.114 * imgPixels[idx + 2]) / 255;
    const lumR = (0.299 * imgPixels[idx + 4] + 0.587 * imgPixels[idx + 5] + 0.114 * imgPixels[idx + 6]) / 255;
    const lumD = (0.299 * imgPixels[idx + bw * 4] + 0.587 * imgPixels[idx + bw * 4 + 1] + 0.114 * imgPixels[idx + bw * 4 + 2]) / 255;
    const edge = abs(lumC - lumR) + abs(lumC - lumD);
    if (random() < edge * 3.2 + (1.0 - lumC) * 0.25) {
      rawPts.push({
        x: drawRect.x + (ix / bw) * drawRect.w - width * 0.5,
        y: drawRect.y + (iy / bh) * drawRect.h - height * 0.5,
        used: false
      });
    }
  }
  pg.remove();

  if (rawPts.length < 16) return;
  const ordered = [rawPts[0]];
  rawPts[0].used = true;
  for (let step = 1; step < rawPts.length; step++) {
    const prev = ordered[ordered.length - 1];
    let best = -1, bestD = 1e12;
    for (let j = 0; j < rawPts.length; j++) {
      if (rawPts[j].used) continue;
      const dx = rawPts[j].x - prev.x;
      const dy = rawPts[j].y - prev.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = j; }
    }
    if (best >= 0) {
      rawPts[best].used = true;
      ordered.push(rawPts[best]);
    }
  }

  // Discrete Fourier Transform on complex signal z_n = x_n + i y_n
  const N = ordered.length;
  const coeffs = [];
  for (let k = -floor(N / 2); k < ceil(N / 2); k++) {
    let re = 0, im = 0;
    for (let n = 0; n < N; n++) {
      const phi = (TWO_PI * k * n) / N;
      const c = cos(phi);
      const s = sin(phi);
      re += ordered[n].x * c + ordered[n].y * s;
      im += ordered[n].y * c - ordered[n].x * s;
    }
    re /= N;
    im /= N;
    coeffs.push({ freq: k, amp: sqrt(re * re + im * im), phase: atan2(im, re) });
  }
  coeffs.sort((a, b) => b.amp - a.amp);
  epicycles = coeffs.slice(0, min(EPICYCLE_TERMS, coeffs.length));
}

// === 3. Epicycle Rotor Evaluation & Airbrush Stipple Spray ===
function draw() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  if (!sprayLayer) {
    background(INVERT_BG ? pal[1] : pal[BG_COLOR_INDEX]);
    return;
  }
  const isLightBg = brightness(color(INVERT_BG ? pal[1] : pal[BG_COLOR_INDEX])) > 55;

  let rotorCircles = [];
  let tipX = width * 0.5;
  let tipY = height * 0.5;

  if (epicycles.length > 0 && imgPixels) {
    const dt = TWO_PI / (PATH_SAMPLES * 2.2);
    sprayLayer.noStroke();

    for (let s = 0; s < SUBSTEPS_PER_FRAME; s++) {
      fourierTime += dt;
      let x = width * 0.5;
      let y = height * 0.5;
      if (s === SUBSTEPS_PER_FRAME - 1) rotorCircles = [];

      for (let i = 0; i < epicycles.length; i++) {
        const ep = epicycles[i];
        const prevX = x;
        const prevY = y;
        const ang = ep.freq * fourierTime + ep.phase;
        x += ep.amp * cos(ang);
        y += ep.amp * sin(ang);
        if (s === SUBSTEPS_PER_FRAME - 1 && i < 24) {
          rotorCircles.push({ cx: prevX, cy: prevY, r: ep.amp, tx: x, ty: y });
        }
      }
      tipX = x;
      tipY = y;

      // Airbrush stipple fountain around rotor tip gated by underlying image.png pixels
      const spreadScale = SPRAY_SPREAD_PX * (1.0 + 1.8 * sin(fourierTime * 0.35) * sin(fourierTime * 0.35));
      for (let k = 0; k < SPRAY_DOTS_PER_STEP; k++) {
        const a = random(TWO_PI);
        const rad = randomGaussian() * spreadScale;
        const sx = tipX + cos(a) * rad;
        const sy = tipY + sin(a) * rad;
        const u = (sx - drawRect.x) / drawRect.w;
        const v = (sy - drawRect.y) / drawRect.h;
        if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;

        const ix = floor(u * bw);
        const iy = floor(v * bh);
        const idx = (iy * bw + ix) * 4;
        const r = imgPixels[idx];
        const g = imgPixels[idx + 1];
        const b = imgPixels[idx + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const signal = isLightBg ? (1.0 - lum) : lum;

        if (random() < pow(signal, 1.3)) {
          let cIdx = 1;
          if (r - b > 36) cIdx = 2;
          else if (b - r > 18 || g > r + 10) cIdx = 3;
          else if (signal > 0.72) cIdx = 1;
          else cIdx = 4;

          let hex = pal[cIdx];
          if (INVERT_BG && cIdx === 1) hex = pal[0];
          const col = USE_IMAGE_COLORS ? color(r, g, b) : color(hex);
          col.setAlpha(175);
          sprayLayer.fill(col);
          sprayLayer.circle(sx, sy, random(0.9, 2.7) * (0.5 + 0.7 * signal));
        }
      }
    }
  }

  image(sprayLayer, 0, 0);

  // Subtle live rotor tip dot (epicycle circles shown only when SHOW_GRID is true)
  noStroke();
  fill(pal[2]);
  circle(tipX, tipY, 4.5);

  if (SHOW_GRID) {
    noFill();
    stroke(pal[3]);
    strokeWeight(0.6);
    rect(drawRect.x, drawRect.y, drawRect.w, drawRect.h);
    for (let i = 0; i < rotorCircles.length; i++) {
      const rc = rotorCircles[i];
      circle(rc.cx, rc.cy, rc.r * 2);
      circle(rc.tx, rc.ty, 2.5);
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

// === 4. Event Handlers ===
function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  if (USE_IMAGE_COLORS) {
    USE_IMAGE_COLORS = false;
    PALETTE_INDEX = 0;
  } else if (PALETTE_INDEX + 1 >= PALETTES.length) {
    USE_IMAGE_COLORS = true;
    PALETTE_INDEX = 0;
  } else {
    PALETTE_INDEX = PALETTE_INDEX + 1;
  }
  initEpicycles();
}

function keyPressed() {
  if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    initEpicycles();
  }
  if (key === "g" || key === "G") SHOW_GRID = !SHOW_GRID;
}

function windowResized() {
  const [cw, ch] = getCanvasSize();
  resizeCanvas(cw, ch);
  initEpicycles();
}
