/**
 * 1-22. Magnetic Field Iron Filings (black on black)
 * Virtual magnetic dipoles aligning thousands of short dark filaments
 * along local field vectors over a matte obsidian ground.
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

// Sketch-specific parameters
const FILAMENT_COUNT = 2600;  // default: 2600
const POLE_COUNT = 5;         // default: 5
const FILAMENT_LEN = 11;      // default: 11
const ORBIT_SPEED = 0.012;    // default: 0.012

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
let activePaletteIndex = PALETTE_INDEX;
let poles = [];
let filings = [];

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

  for (let i = 0; i < POLE_COUNT; i++) {
    poles.push({
      bx: random(0.2, 0.8),
      by: random(0.2, 0.8),
      charge: i % 2 === 0 ? 1 : -1,
      phase: random(TWO_PI)
    });
  }

  for (let i = 0; i < FILAMENT_COUNT; i++) {
    filings.push({ u: random(1), v: random(1) });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let lowCol = color(pal[1]);
  let highCol = color(pal[4]);

  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    lowCol = color(255 - red(lowCol), 255 - green(lowCol), 255 - blue(lowCol));
    highCol = color(255 - red(highCol), 255 - green(highCol), 255 - blue(highCol));
  }
  background(bgCol);

  const t = frameCount * ORBIT_SPEED;
  const activePoles = poles.map((p) => ({
    x: (p.bx + cos(t + p.phase) * 0.08) * innerW,
    y: (p.by + sin(t + p.phase) * 0.08) * innerH,
    charge: p.charge
  }));

  push();
  translate(PADDING, PADDING);

  for (let f of filings) {
    const x = f.u * innerW;
    const y = f.v * innerH;
    let fx = 0;
    let fy = 0;
    for (let p of activePoles) {
      const dx = x - p.x;
      const dy = y - p.y;
      const d2 = dx * dx + dy * dy + 220;
      const inv = p.charge / (d2 * sqrt(d2));
      fx += dx * inv;
      fy += dy * inv;
    }
    const mag = sqrt(fx * fx + fy * fy) || 1;
    const ux = fx / mag;
    const uy = fy / mag;
    const strength = constrain(mag * 4500, 0, 1);

    stroke(lerpColor(lowCol, highCol, strength));
    strokeWeight(1.2);
    line(
      x - ux * FILAMENT_LEN * 0.5,
      y - uy * FILAMENT_LEN * 0.5,
      x + ux * FILAMENT_LEN * 0.5,
      y + uy * FILAMENT_LEN * 0.5
    );
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch22_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= canvasW && mouseY >= 0 && mouseY <= canvasH) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
  }
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
  innerW = canvasW - PADDING * 2;
  innerH = canvasH - PADDING * 2;
}
