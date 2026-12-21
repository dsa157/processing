/*
 * Sketch 1-28: Clock-Drift Accumulation Ledger
 * Genuary 01 2027 — "no AI could do this"
 * Real-time ink ledger tied to actual wall-clock seconds: each passing tick
 * lays down a trembled hand tally mark, faint wash bar, or resting ink blot.
 * Version: 2026.12.19.19.01.28
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202728;               // Default: 202728
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 3;             // Default: 3 (Sepia Sketchbook)
const SHOW_GRID = false;           // Default: false

const ROW_HEIGHT = 28;             // Default: 28
const MARK_SPACING = 11;           // Default: 11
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
let ledgerGfx;
let cursorX, cursorY;
let tickIndex = 0;
let lastSec = -1;

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetLedger();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bgHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    inkHex: INVERT_BG ? pal[0] : pal[pal.length - 1],
    accentHex: pal[1],
    washHex: pal[2],
  };
}

function resetLedger() {
  randomSeed(SEED + PALETTE_INDEX * 13);
  noiseSeed(SEED);
  const cols = getActiveColors();
  ledgerGfx = createGraphics(canvasW, canvasH);
  ledgerGfx.background(cols.bgHex);

  const gv = INVERT_BG ? 255 : 46;
  ledgerGfx.noStroke();
  for (let i = 0; i < 4200; i++) {
    ledgerGfx.fill(gv, random(3, 12));
    ledgerGfx.circle(random(canvasW), random(canvasH), random(0.6, 1.8));
  }

  // Ledger horizontal baselines
  ledgerGfx.stroke(cols.washHex);
  ledgerGfx.strokeWeight(0.6);
  ledgerGfx.drawingContext.globalAlpha = 0.22;
  for (let y = workY + ROW_HEIGHT; y < workY + workH; y += ROW_HEIGHT) {
    ledgerGfx.line(workX, y, workX + workW, y);
  }
  ledgerGfx.drawingContext.globalAlpha = 1;

  cursorX = workX + 16;
  cursorY = workY + ROW_HEIGHT;
  tickIndex = 0;
  lastSec = -1;

  // Pre-seed a few quiet historical marks so the page feels immediately alive
  for (let i = 0; i < 24; i++) {
    stampMark();
  }
}

function stampMark() {
  const cols = getActiveColors();
  const isFifth = (tickIndex % 5 === 4);
  const useAcc = (tickIndex % 15 === 0);
  const c = color(useAcc ? cols.accentHex : cols.inkHex);

  // Subtle wash bar behind occasional marks
  if (tickIndex % 7 === 0) {
    const wc = color(cols.washHex);
    ledgerGfx.noStroke();
    ledgerGfx.fill(red(wc), green(wc), blue(wc), 22);
    ledgerGfx.rect(cursorX - 4, cursorY - ROW_HEIGHT * 0.72, random(18, 46), ROW_HEIGHT * 0.65, 2);
  }

  ledgerGfx.stroke(red(c), green(c), blue(c), random(145, 225));
  ledgerGfx.strokeWeight(random(1.1, 2.2));
  if (isFifth) {
    // Classic diagonal tally cross
    ledgerGfx.line(cursorX - MARK_SPACING * 4.2, cursorY - 5, cursorX + 4, cursorY - ROW_HEIGHT * 0.68);
    cursorX += MARK_SPACING * 1.4;
  } else {
    ledgerGfx.line(
      cursorX + random(-1.5, 1.5),
      cursorY - ROW_HEIGHT * 0.68 + random(-2, 2),
      cursorX + random(-1.5, 1.5),
      cursorY - 4 + random(-1.5, 1.5)
    );
    cursorX += MARK_SPACING;
  }

  // Tiny hesitation blot
  if (random() < 0.16) {
    ledgerGfx.noStroke();
    ledgerGfx.fill(red(c), green(c), blue(c), 120);
    ledgerGfx.circle(cursorX - 4, cursorY - random(4, 14), random(2.5, 5.2));
  }

  if (cursorX > workX + workW - 28) {
    cursorX = workX + 16;
    cursorY += ROW_HEIGHT;
    if (cursorY > workY + workH - 12) {
      cursorY = workY + ROW_HEIGHT;
    }
  }
  tickIndex++;
}

function draw() {
  const s = second();
  if (s !== lastSec) {
    lastSec = s;
    stampMark();
  }

  image(ledgerGfx, 0, 0);

  // Subtle timestamp footer in quiet margin
  const cols = getActiveColors();
  push();
  fill(cols.inkHex);
  noStroke();
  drawingContext.globalAlpha = 0.45;
  textSize(10);
  textFont("monospace");
  text(nf(hour(), 2) + ":" + nf(minute(), 2) + ":" + nf(second(), 2) + "  ·  " + tickIndex + " marks", workX, canvasH - 14);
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
    saveCanvas("sketch1-28-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetLedger();
}
