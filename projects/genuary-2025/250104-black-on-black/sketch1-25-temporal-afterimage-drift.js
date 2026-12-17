/**
 * 1-25. Temporal Afterimage Drift (black on black)
 * 5x5 grid of soft-edged dark geometric monoliths, each with independent
 * random drift behavior, leaving ultra-slowly decaying ghost trails at the
 * edge of perception. Click anywhere in the canvas to re-seed, cycle
 * palettes, and redraw.
 * Version: 2026.12.17.14.31.30
 */

// --- Global Parameters ---
const SEED = 20250104;        // default: 20250104
const MAX_WIDTH = 800;        // default: 800
const MAX_HEIGHT = 800;       // default: 800
const PADDING = 40;           // default: 40
const INVERT_BG = false;      // default: false
const MAX_FRAMES = 900;       // default: 900
const SAVE_FRAMES = false;    // default: false
const ANIMATION_SPEED = 30;   // default: 30
const PALETTE_INDEX = 0;      // default: 0
const SHOW_GRID = false;      // default: false

// Sketch-specific parameters
const GRID_COLS = 5;          // default: 5
const GRID_ROWS = 5;          // default: 5
const CELL_GAP = 8;           // default: 8
const DRIFT_SPEED = 0.014;    // default: 0.014
const FADE_ALPHA = 8;         // default: 8
const FORM_SCALE = 0.30;      // default: 0.30
const FORM_ALPHA = 36;        // default: 36
const RIM_ALPHA = 56;         // default: 56

// 7 Dark Neutral Grayscale Hex Palettes (pure black background, dark to mid-dark grays):
// 0: Deep Void Gray
// 1: Charcoal Matte
// 2: Graphite Mist
// 3: Obsidian Veil
// 4: Soot & Ash
// 5: Smoked Gray
// 6: Pure Black & Mid-Dark Gray
const PALETTES = [
  ["#000000", "#101010", "#1E1E1E", "#2E2E2E", "#424242"],
  ["#000000", "#141414", "#222222", "#343434", "#484848"],
  ["#000000", "#181818", "#282828", "#3A3A3A", "#4E4E4E"],
  ["#000000", "#121212", "#202020", "#323232", "#464646"],
  ["#000000", "#161616", "#262626", "#383838", "#505050"],
  ["#000000", "#1A1A1A", "#2C2C2C", "#3E3E3E", "#545454"],
  ["#000000", "#141414", "#282828", "#3E3E3E", "#5C5C5C"]
];

let canvasW, canvasH, innerW, innerH;
let initialized = false;
let cells = [];
let redrawCount = 0;
let activePaletteIndex = PALETTE_INDEX;

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  innerW = canvasW - PADDING * 2;
  innerH = canvasH - PADDING * 2;
  frameRate(ANIMATION_SPEED);
  initCells();
}

function initCells() {
  cells = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      cells.push({
        row: r,
        col: c,
        mode: floor(random(3)),
        phaseX: random(TWO_PI),
        phaseY: random(TWO_PI),
        phaseRot: random(TWO_PI),
        freqX: random(0.6, 1.9),
        freqY: random(0.6, 1.9),
        speedMult: random(0.55, 1.65) * (random() > 0.5 ? 1 : -1),
        rotSpeed: random(-0.9, 0.9),
        scaleMult: random(0.75, 1.25),
        aspect: random(0.75, 1.45),
        cornerR: random(4, 18),
        noiseOffX: random(1000),
        noiseOffY: random(1000),
        toneIdx: floor(random(2, 5))
      });
    }
  }
}

function invertIfEnabled(col) {
  if (!INVERT_BG) return col;
  return color(255 - red(col), 255 - green(col), 255 - blue(col));
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bgCol = invertIfEnabled(color(pal[0]));
  const rimCol = invertIfEnabled(color(pal[4]));

  if (!initialized) {
    background(bgCol);
    initialized = true;
  } else {
    noStroke();
    fill(red(bgCol), green(bgCol), blue(bgCol), FADE_ALPHA);
    rect(0, 0, canvasW, canvasH);
  }

  const totalGapW = CELL_GAP * (GRID_COLS - 1);
  const totalGapH = CELL_GAP * (GRID_ROWS - 1);
  const cellW = (innerW - totalGapW) / GRID_COLS;
  const cellH = (innerH - totalGapH) / GRID_ROWS;
  const baseT = frameCount * DRIFT_SPEED;

  push();
  translate(PADDING, PADDING);

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    const x0 = cell.col * (cellW + CELL_GAP);
    const y0 = cell.row * (cellH + CELL_GAP);
    const t = baseT * cell.speedMult;

    let offsetX = 0;
    let offsetY = 0;
    if (cell.mode === 0) {
      // Lissajous harmonic drift
      offsetX = sin(t * cell.freqX + cell.phaseX) * (cellW * 0.28);
      offsetY = cos(t * cell.freqY + cell.phaseY) * (cellH * 0.28);
    } else if (cell.mode === 1) {
      // Perlin noise wander
      offsetX = (noise(cell.noiseOffX + abs(t) * 0.5) - 0.5) * (cellW * 0.65);
      offsetY = (noise(cell.noiseOffY + abs(t) * 0.5) - 0.5) * (cellH * 0.65);
    } else {
      // Figure-eight orbital drift
      offsetX = sin(t * cell.freqX + cell.phaseX) * (cellW * 0.26);
      offsetY = sin(2 * t * cell.freqY + cell.phaseY) * (cellH * 0.24);
    }

    const cx = x0 + cellW * 0.5 + offsetX;
    const cy = y0 + cellH * 0.5 + offsetY;
    const size = min(cellW, cellH) * FORM_SCALE * cell.scaleMult;
    const formCol = invertIfEnabled(color(pal[cell.toneIdx]));

    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.rect(x0, y0, cellW, cellH);
    drawingContext.clip();

    push();
    translate(cx, cy);
    rotate(cell.phaseRot + t * cell.rotSpeed);
    rectMode(CENTER);

    noStroke();
    fill(red(formCol), green(formCol), blue(formCol), FORM_ALPHA);
    rect(0, 0, size, size * cell.aspect, cell.cornerR);

    noFill();
    stroke(red(rimCol), green(rimCol), blue(rimCol), RIM_ALPHA);
    strokeWeight(1.1);
    rect(0, 0, size, size * cell.aspect, cell.cornerR);
    pop();

    drawingContext.restore();

    if (SHOW_GRID) {
      noFill();
      stroke(red(rimCol), green(rimCol), blue(rimCol), 60);
      strokeWeight(0.8);
      rect(x0, y0, cellW, cellH);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch25_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= canvasW && mouseY >= 0 && mouseY <= canvasH) {
    redrawCount++;
    randomSeed(SEED + redrawCount * 97);
    noiseSeed(SEED + redrawCount * 97);
    initCells();
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
    initialized = false;
  }
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  innerW = canvasW - PADDING * 2;
  innerH = canvasH - PADDING * 2;
  initialized = false;
}
