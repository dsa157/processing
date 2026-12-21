/*
 * Sketch 1-3: Sputtering Nib & Blotter Paper
 * Genuary 01 2027 — "no AI could do this"
 * Interactive capillary ink-reservoir dip pen that pools when slow, railroads
 * and splatters when fast, and stamps soft blotter-paper mirror ghosts.
 * Move mouse to draw (or let the gentle ghost hand sketch when idle).
 * Version: 2026.12.19.19.01.03
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202703;               // Default: 202703
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 0;             // Default: 0 (Warm Letterpress)
const SHOW_GRID = false;           // Default: false

const RESERVOIR_MAX = 1.0;         // Default: 1.0
const INK_DRAIN = 0.008;           // Default: 0.008
const INK_REFILL_RATE = 0.003;     // Default: 0.003
const RAILROAD_SPEED = 18;         // Default: 18 (px/frame threshold)
const SPLATTER_SPEED = 24;         // Default: 24
const BLOTTER_INTERVAL = 180;      // Default: 180 (frames)
const NIB_MIN_WEIGHT = 0.7;        // Default: 0.7
const NIB_MAX_WEIGHT = 5.6;        // Default: 5.6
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
let sheetGfx, blotterGfx;
let px, py, prevPx, prevPy;
let reservoir = RESERVOIR_MAX;
let idleAngle = 0;

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetSheet();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bgHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    inkHex: INVERT_BG ? pal[0] : pal[pal.length - 1],
    accentHex: pal[1],
    secondaryHex: pal[2],
  };
}

function resetSheet() {
  randomSeed(SEED + PALETTE_INDEX * 17);
  noiseSeed(SEED);
  const cols = getActiveColors();
  sheetGfx = createGraphics(canvasW, canvasH);
  sheetGfx.background(cols.bgHex);

  // Absorbent paper fibers
  sheetGfx.noStroke();
  const fv = INVERT_BG ? 255 : 50;
  for (let i = 0; i < 4500; i++) {
    sheetGfx.fill(fv, random(4, 15));
    sheetGfx.circle(random(canvasW), random(canvasH), random(0.6, 2.0));
  }

  blotterGfx = createGraphics(canvasW, canvasH);
  blotterGfx.clear();

  px = canvasW * 0.5;
  py = canvasH * 0.5;
  prevPx = px;
  prevPy = py;
  reservoir = RESERVOIR_MAX;
}

function draw() {
  const cols = getActiveColors();
  prevPx = px;
  prevPy = py;

  // Follow user mouse when inside canvas; otherwise gentle autonomous figure-8 drift
  const userActive = mouseX > workX && mouseX < workX + workW && mouseY > workY && mouseY < workY + workH && (abs(movedX) > 0.2 || abs(movedY) > 0.2);
  if (userActive) {
    px = lerp(px, mouseX, 0.42);
    py = lerp(py, mouseY, 0.42);
  } else {
    idleAngle += 0.045;
    const tx = workX + workW * 0.5 + sin(idleAngle) * workW * 0.34 + sin(idleAngle * 2.7) * 42;
    const ty = workY + workH * 0.5 + sin(idleAngle * 1.5) * workH * 0.28 + cos(idleAngle * 3.1) * 30;
    px = lerp(px, tx, 0.28);
    py = lerp(py, ty, 0.28);
  }

  const spd = dist(px, py, prevPx, prevPy);
  const w = constrain(map(spd, 0, 28, NIB_MAX_WEIGHT, NIB_MIN_WEIGHT), NIB_MIN_WEIGHT, NIB_MAX_WEIGHT);

  // Reservoir depletion and occasional dip refill
  if (spd > 1.2) {
    reservoir = max(0.08, reservoir - INK_DRAIN * (spd * 0.09));
  } else {
    reservoir = min(RESERVOIR_MAX, reservoir + INK_REFILL_RATE);
  }
  if (reservoir < 0.14 && random() < 0.04) {
    reservoir = RESERVOIR_MAX;
    // Fresh dip blot
    const inkC = color(cols.inkHex);
    sheetGfx.noStroke();
    sheetGfx.fill(red(inkC), green(inkC), blue(inkC), 140);
    sheetGfx.circle(px, py, random(6, 13));
  }

  const inkC = color(random() < 0.12 ? cols.accentHex : cols.inkHex);
  const inkAlpha = map(reservoir, 0.08, 1.0, 90, 235);

  if (spd > RAILROAD_SPEED) {
    // Dry-nib railroading split
    const ang = atan2(py - prevPy, px - prevPx) + HALF_PI;
    const off = random(1.4, 2.8);
    sheetGfx.stroke(red(inkC), green(inkC), blue(inkC), inkAlpha * 0.72);
    sheetGfx.strokeWeight(NIB_MIN_WEIGHT);
    sheetGfx.line(prevPx + cos(ang) * off, prevPy + sin(ang) * off, px + cos(ang) * off, py + sin(ang) * off);
    sheetGfx.line(prevPx - cos(ang) * off, prevPy - sin(ang) * off, px - cos(ang) * off, py - sin(ang) * off);
  } else {
    // Rich continuous capillary stroke
    sheetGfx.stroke(red(inkC), green(inkC), blue(inkC), inkAlpha);
    sheetGfx.strokeWeight(w * (0.6 + reservoir * 0.55));
    sheetGfx.line(prevPx, prevPy, px, py);
  }

  // Slow pause pooling
  if (spd < 1.8 && random() < 0.25) {
    sheetGfx.noStroke();
    sheetGfx.fill(red(inkC), green(inkC), blue(inkC), 24);
    sheetGfx.circle(px + random(-1, 1), py + random(-1, 1), random(5, 14) * reservoir);
  }

  // Involuntary splatter flecks on quick flicks
  if (spd > SPLATTER_SPEED || (spd > 10 && random() < 0.16)) {
    sheetGfx.noStroke();
    sheetGfx.fill(red(inkC), green(inkC), blue(inkC), random(120, 220));
    const count = floor(random(1, 5));
    for (let s = 0; s < count; s++) {
      const sa = random(TWO_PI);
      const sd = random(4, 28);
      sheetGfx.circle(px + cos(sa) * sd, py + sin(sa) * sd, random(0.8, 3.8));
    }
  }

  // Periodic blotter-paper mirror lift
  if (frameCount > 0 && frameCount % BLOTTER_INTERVAL === 0) {
    blotterGfx.push();
    blotterGfx.clear();
    blotterGfx.translate(canvasW, 0);
    blotterGfx.scale(-1, 1);
    blotterGfx.tint(255, 42);
    blotterGfx.image(sheetGfx, 0, 0);
    blotterGfx.pop();
    sheetGfx.image(blotterGfx, 0, 0);
  }

  image(sheetGfx, 0, 0);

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
    saveCanvas("sketch1-3-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetSheet();
}
