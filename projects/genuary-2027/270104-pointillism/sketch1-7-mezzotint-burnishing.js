/**
 * Sketch 1-7: Mezzotint Rocker Burnishing (Subtractive Carve)
 * Genuary 2027 - Day 4: Pointillism
 * Version: 2026.12.23.11.18.00
 * Purpose: 17th-century copperplate mezzotint starting from a roughened 95,000-pit dark burr bed and subtractively burnishing light pits from image.png highlights.
 * Controls: Click canvas to cycle 7 palettes & re-rock copperplate; Press 'I' to invert plate polarity; Press 'G' to toggle rocker grid.
 *
 * Contents:
 * 1. Configuration & Color Palettes
 * 2. State & Preload
 * 3. Copperplate Burr Roughening
 * 4. Subtractive Burnishing Palimpsest & Events
 */

// === 1. Configuration & Color Palettes ===
const SEED = 10407; // default: 10407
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

const INITIAL_BURR_PITS = 85000; // default: 85000
const BURNISH_PER_FRAME = 320; // default: 320
const BUF_RES = 220; // default: 220
const MIN_SCRAPE_DOT = 0.9; // default: 0.9
const MAX_SCRAPE_DOT = 3.4; // default: 3.4

const PALETTES = [
  // 0: Rembrandt Copper & Warm Rag (Adobe Kuler inspired)
  ["#121011", "#F4EFE6", "#D9B88F", "#8C5A3C", "#3A2E2B"],
  // 1: Prussian Intaglio (Adobe Kuler inspired)
  ["#0D1824", "#F2F4F3", "#A9C6D9", "#4A7C9B", "#1F364D"],
  // 2: Sepia Bistre Plate (Adobe Kuler inspired)
  ["#1A1412", "#FAF3E8", "#E6C79C", "#9E6B4B", "#473127"],
  // 3: Verdigris Etching (Adobe Kuler inspired)
  ["#101A19", "#F1F5F2", "#A3C9B8", "#4E8774", "#223D36"],
  // 4: Sanguine Chalk & Charcoal (Adobe Kuler inspired)
  ["#171314", "#F9F3EE", "#E29578", "#9E3B2B", "#402624"],
  // 5: Silver Mezzotint Grayscale
  ["#101010", "#F5F5F5", "#C4C4C4", "#7D7D7D", "#3B3B3B"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

// === 2. State & Preload ===
let srcImg;
let plateLayer;
let lumBuf, rgbBuf;
let bw = BUF_RES, bh = BUF_RES;
let drawRect = { x: 0, y: 0, w: 0, h: 0 };

// === 3. Copperplate Burr Roughening ===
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
    initMezzotint();
  });
}

function initMezzotint() {
  randomSeed(SEED);
  noiseSeed(SEED);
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

  bw = BUF_RES;
  bh = max(16, floor(BUF_RES * (drawRect.h / drawRect.w)));
  lumBuf = new Float32Array(bw * bh);
  rgbBuf = new Uint8Array(bw * bh * 3);

  if (srcImg && srcImg.width > 0) {
    const pg = createGraphics(bw, bh);
    pg.pixelDensity(1);
    pg.image(srcImg, 0, 0, bw, bh, cropX, cropY, cropW, cropH);
    pg.loadPixels();
    for (let i = 0; i < bw * bh; i++) {
      rgbBuf[i * 3] = pg.pixels[i * 4];
      rgbBuf[i * 3 + 1] = pg.pixels[i * 4 + 1];
      rgbBuf[i * 3 + 2] = pg.pixels[i * 4 + 2];
      lumBuf[i] = (0.299 * pg.pixels[i * 4] + 0.587 * pg.pixels[i * 4 + 1] + 0.114 * pg.pixels[i * 4 + 2]) / 255;
    }
    pg.remove();
  }

  if (plateLayer) plateLayer.remove();
  plateLayer = createGraphics(width, height);
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  const paperCol = pal[1];
  const darkInk = pal[BG_COLOR_INDEX];

  plateLayer.background(INVERT_BG ? darkInk : paperCol);
  // Plate bevel border
  plateLayer.noStroke();
  plateLayer.fill(INVERT_BG ? paperCol : darkInk);
  plateLayer.rect(drawRect.x, drawRect.y, drawRect.w, drawRect.h);

  // Criss-crossing rocker burr pits roughening the bed
  const burrA = color(pal[4]);
  burrA.setAlpha(155);
  plateLayer.fill(burrA);
  for (let i = 0; i < INITIAL_BURR_PITS; i++) {
    const px = drawRect.x + random(drawRect.w);
    const py = drawRect.y + random(drawRect.h);
    plateLayer.rect(px, py, random(0.8, 1.9), random(0.8, 1.9));
  }
}

// === 4. Subtractive Burnishing Palimpsest & Events ===
function draw() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  if (!plateLayer) {
    background(INVERT_BG ? pal[BG_COLOR_INDEX] : pal[1]);
    return;
  }

  plateLayer.noStroke();
  let placed = 0;
  let attempts = 0;
  while (placed < BURNISH_PER_FRAME && attempts < BURNISH_PER_FRAME * 8) {
    attempts++;
    const u = random();
    const v = random();
    const ix = floor(u * bw);
    const iy = floor(v * bh);
    const lum = lumBuf[iy * bw + ix];

    // Asymmetric chiaroscuro vignette keeps ~65% of periphery in deep burr shadow
    const dx = u - 0.46;
    const dy = v - 0.42;
    const vig = constrain(1.18 - sqrt(dx * dx + dy * dy) * 1.15, 0.15, 1.0);
    const effLum = lum * vig;

    if (random() < pow(effLum, 1.65)) {
      placed++;
      const px = drawRect.x + u * drawRect.w;
      const py = drawRect.y + v * drawRect.h;

      const cIdx = effLum > 0.72 ? 1 : (effLum > 0.44 ? 2 : 3);
      let hex = pal[cIdx];
      if (INVERT_BG && cIdx === 1) hex = pal[0];
      const rIdx = (iy * bw + ix) * 3;
      const scrapeCol = USE_IMAGE_COLORS ? color(rgbBuf[rIdx], rgbBuf[rIdx + 1], rgbBuf[rIdx + 2]) : color(hex);
      scrapeCol.setAlpha(lerp(45, 195, effLum));
      plateLayer.fill(scrapeCol);

      const d = lerp(MIN_SCRAPE_DOT, MAX_SCRAPE_DOT, effLum);
      plateLayer.circle(px, py, d);
    }
  }

  image(plateLayer, 0, 0);

  if (SHOW_GRID) {
    stroke(180, 75);
    strokeWeight(0.75);
    noFill();
    rect(drawRect.x, drawRect.y, drawRect.w, drawRect.h);
    // Diagonal rocker angle guides
    for (let k = 0; k <= 8; k++) {
      const y0 = drawRect.y + (drawRect.h * k) / 8;
      line(drawRect.x, y0, drawRect.x + drawRect.w, drawRect.y + ((k + 2) % 9) * (drawRect.h / 8));
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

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
  initMezzotint();
}

function keyPressed() {
  if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    initMezzotint();
  }
  if (key === "g" || key === "G") SHOW_GRID = !SHOW_GRID;
}

function windowResized() {
  const [cw, ch] = getCanvasSize();
  resizeCanvas(cw, ch);
  initMezzotint();
}
