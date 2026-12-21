/*
 * Sketch 1-25: Slit-Scan Tea Steam Palimpsest
 * Genuary 01 2027 — "no AI could do this"
 * Slow horizontal slit-scan ink accumulator capturing drifting steam wisps
 * in diluted sepia wash over warm fibrous newsprint.
 * Version: 2026.12.19.19.01.25
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202725;               // Default: 202725
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 3;             // Default: 3 (Sepia Sketchbook)
const SHOW_GRID = false;           // Default: false

const SLIT_WIDTH = 3;              // Default: 3
const WISP_COUNT = 5;              // Default: 5
const GRID_CELLS = 6;              // Default: 6

// 7 Color Palettes:
// 0: Warm Letterpress (Adobe Kuler-inspired)
// 1: Terracotta Studio (Adobe Kuler-inspired)
// 2: Botanical Cyanotype (Adobe Kuler-inspired)
// 3: Sepia Sketchbook (Adobe Kuler-inspired)
// 4: Risograph Dusk (Adobe Kuler-inspired)
// 5: Grayscale Rag
// 6: Pure Black & White
const PALETTES = [
  ["#F4EFE6", "#D95D39", "#2E5266", "#E2A03F", "#3A2E2A"],
  ["#F7F1E8", "#C85A32", "#6E7F5E", "#D9A441", "#2B211E"],
  ["#F2EFE9", "#1E3F5A", "#4A7C8C", "#A8C5C8", "#232B32"],
  ["#F3ECDE", "#8C5E3C", "#B88B65", "#5C4033", "#2A1F1A"],
  ["#F5EFE4", "#D1495B", "#00798C", "#EDAE49", "#2F2A38"],
  ["#F2F2F0", "#C8C8C4", "#8C8C88", "#50504E", "#1E1E1D"],
  ["#FFFFFF", "#FFFFFF", "#000000", "#000000", "#000000"],
];

let canvasW, canvasH, workX, workY, workW, workH;
let scanGfx;
let scanX = 0;

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetPaper();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bgHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    inkHex: INVERT_BG ? pal[0] : pal[pal.length - 1],
    steamHex: pal[1],
    warmHex: pal[2],
  };
}

function resetPaper() {
  randomSeed(SEED);
  noiseSeed(SEED);
  const cols = getActiveColors();
  scanGfx = createGraphics(canvasW, canvasH);
  scanGfx.background(cols.bgHex);

  const gv = INVERT_BG ? 255 : 44;
  scanGfx.noStroke();
  for (let i = 0; i < 4200; i++) {
    scanGfx.fill(gv, random(3, 12));
    scanGfx.circle(random(canvasW), random(canvasH), random(0.6, 1.8));
  }
  scanX = workX;
}

function draw() {
  const cols = getActiveColors();
  const steamC = color(cols.steamHex);
  const warmC = color(cols.warmHex);
  const t = frameCount * 0.028;

  // Softly fade the strip ahead of the slit head to create a living palimpsest
  const bgC = color(cols.bgHex);
  scanGfx.noStroke();
  scanGfx.fill(red(bgC), green(bgC), blue(bgC), 52);
  scanGfx.rect(scanX, workY, SLIT_WIDTH * 4, workH);

  // Sample drifting steam silhouettes into current vertical slit
  for (let y = workY + 8; y < workY + workH - 8; y += 3) {
    const ny = (y - workY) / workH;
    let density = 0;
    for (let w = 0; w < WISP_COUNT; w++) {
      const center = 0.25 + (w / WISP_COUNT) * 0.5 + sin(t * 0.7 + ny * 5.2 + w * 1.4) * 0.14;
      const distW = abs(ny - center);
      density += max(0, 1 - distW * 9.5);
    }
    density *= noise(ny * 4.5, t * 0.65);
    if (density > 0.08) {
      const cc = (density > 0.55) ? steamC : warmC;
      scanGfx.fill(red(cc), green(cc), blue(cc), min(140, density * 95));
      scanGfx.circle(scanX + random(-1, 1), y, SLIT_WIDTH + density * 6);
    }
  }

  scanX += SLIT_WIDTH;
  if (scanX >= workX + workW) scanX = workX;

  image(scanGfx, 0, 0);

  // Subtle moving scanline indicator
  push();
  stroke(cols.inkHex);
  strokeWeight(0.8);
  drawingContext.globalAlpha = 0.25;
  line(scanX, workY, scanX, workY + workH);
  pop();

  if (SHOW_GRID) {
    push();
    stroke(cols.inkHex);
    strokeWeight(0.5);
    drawingContext.globalAlpha = 0.2;
    for (let i = 0; i <= GRID_CELLS; i++) {
      const gx = workX + (workW / GRID_CELLS) * i;
      const gy = workY + (workH / GRID_CELLS) * i;
      line(gx, workY, gx, workY + workH);
      line(workX, gy, workX + workW, gy);
    }
    pop();
  }

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-25-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetPaper();
}
