/*
 * Sketch 1-7: Wobbly Harmonograph with Loose Screw
 * Genuary 01 2027 — "no AI could do this"
 * Damped dual-pendulum harmonograph with subtle fulcrum drift and variable
 * fountain-pen ink pooling at velocity troughs on warm cotton paper.
 * Version: 2026.12.19.19.01.07
 */

// --- Parameters (with original suggested defaults) ---
const SEED = 202707;               // Default: 202707
const MAX_WIDTH = 800;             // Default: 800
const MAX_HEIGHT = 800;            // Default: 800
const PADDING = 40;                // Default: 40
const INVERT_BG = false;           // Default: false
const MAX_FRAMES = 900;            // Default: 900
const SAVE_FRAMES = false;         // Default: false
const ANIMATION_SPEED = 30;        // Default: 30
let PALETTE_INDEX = 2;             // Default: 2 (Botanical Cyanotype)
const SHOW_GRID = false;           // Default: false

const STEPS_PER_FRAME = 10;        // Default: 10
const DT = 0.025;                  // Default: 0.025
const DAMPING = 0.0018;            // Default: 0.0018
const SCREW_DRIFT_AMP = 14;        // Default: 14
const SCREW_DRIFT_FREQ = 0.011;    // Default: 0.011
const MAX_TIME = 115;              // Default: 115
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
let paperGfx;
let t = 0;
let prevX = null, prevY = null;
let f1, f2, f3, f4, p1, p2, p3, p4;

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  createCanvas(canvasW, canvasH);
  workX = PADDING;
  workY = PADDING;
  workW = canvasW - PADDING * 2;
  workH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  resetMachine();
}

function getActiveColors() {
  const pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bgHex: INVERT_BG ? pal[pal.length - 1] : pal[0],
    inkHex: INVERT_BG ? pal[0] : pal[pal.length - 1],
    accentHex: pal[1],
  };
}

function resetMachine() {
  randomSeed(SEED + PALETTE_INDEX * 13);
  noiseSeed(SEED);
  const cols = getActiveColors();
  paperGfx = createGraphics(canvasW, canvasH);
  paperGfx.background(cols.bgHex);

  const gv = INVERT_BG ? 255 : 48;
  paperGfx.noStroke();
  for (let i = 0; i < 4200; i++) {
    paperGfx.fill(gv, random(3, 12));
    paperGfx.circle(random(canvasW), random(canvasH), random(0.6, 1.8));
  }

  f1 = 2.01 + random(-0.04, 0.04);
  f2 = 3.00 + random(-0.05, 0.05);
  f3 = 2.02 + random(-0.04, 0.04);
  f4 = 1.99 + random(-0.04, 0.04);
  p1 = random(TWO_PI);
  p2 = random(TWO_PI);
  p3 = random(TWO_PI);
  p4 = random(TWO_PI);
  t = 0;
  prevX = null;
  prevY = null;
}

function samplePen(timeVal) {
  const amp = min(workW, workH) * 0.24;
  const decay = exp(-DAMPING * timeVal * 8);
  const driftX = sin(timeVal * SCREW_DRIFT_FREQ * 30) * SCREW_DRIFT_AMP;
  const driftY = cos(timeVal * SCREW_DRIFT_FREQ * 21) * SCREW_DRIFT_AMP;
  const x = canvasW * 0.5 + driftX + amp * decay * (sin(f1 * timeVal + p1) + 0.72 * sin(f2 * timeVal + p2));
  const y = canvasH * 0.5 + driftY + amp * decay * (sin(f3 * timeVal + p3) + 0.68 * sin(f4 * timeVal + p4));
  return { x, y };
}

function draw() {
  const cols = getActiveColors();
  const cMain = color(cols.inkHex);
  const cAcc = color(cols.accentHex);

  for (let i = 0; i < STEPS_PER_FRAME; i++) {
    t += DT;
    const pt = samplePen(t);
    if (prevX !== null) {
      const spd = dist(pt.x, pt.y, prevX, prevY);
      const wt = constrain(map(spd, 0.5, 9.0, 2.5, 0.55), 0.55, 2.5);
      const useAcc = (sin(t * 0.45) > 0.65);
      const cc = useAcc ? cAcc : cMain;
      paperGfx.stroke(red(cc), green(cc), blue(cc), map(spd, 0.5, 9.0, 185, 95));
      paperGfx.strokeWeight(wt);
      paperGfx.line(prevX, prevY, pt.x, pt.y);
      // Ink pooling at turning troughs
      if (spd < 1.15 && random() < 0.25) {
        paperGfx.noStroke();
        paperGfx.fill(red(cc), green(cc), blue(cc), 42);
        paperGfx.circle(pt.x, pt.y, random(2.5, 5.2));
      }
    }
    prevX = pt.x;
    prevY = pt.y;
  }

  if (t > MAX_TIME) {
    // Begin a fresh slightly offset second pass
    t = 0;
    p1 += 0.27;
    p3 -= 0.19;
    prevX = null;
    prevY = null;
    // Soft paper veil to keep it airy
    const bgC = color(cols.bgHex);
    paperGfx.noStroke();
    paperGfx.fill(red(bgC), green(bgC), blue(bgC), 140);
    paperGfx.rect(0, 0, canvasW, canvasH);
  }

  image(paperGfx, 0, 0);

  // Subtle moving pen nib marker
  if (prevX !== null) {
    push();
    fill(cols.inkHex);
    noStroke();
    circle(prevX, prevY, 4);
    pop();
  }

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
    saveCanvas("sketch1-7-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  resetMachine();
}
