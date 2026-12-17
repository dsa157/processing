/**
 * 1-11. Kuro-Urushi Lacquer Crackle (black on black)
 * Recursive stress-tensor fracture network over aged black lacquerware
 * with hairline fissures and faint edge bevel highlights.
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
const INITIAL_CRACKS = 16;    // default: 16
const MAX_CRACKS = 260;       // default: 260
const CRACK_SPEED = 2.5;      // default: 2.5
const BRANCH_PROB = 0.035;    // default: 0.035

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
let cracks = [];
let segments = [];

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

  for (let i = 0; i < INITIAL_CRACKS; i++) {
    cracks.push({
      x: random(innerW * 0.15, innerW * 0.85),
      y: random(innerH * 0.15, innerH * 0.85),
      angle: random(TWO_PI),
      active: true
    });
  }
}

function stepCracks() {
  for (let c of cracks) {
    if (!c.active) continue;
    const nx = c.x + cos(c.angle) * CRACK_SPEED;
    const ny = c.y + sin(c.angle) * CRACK_SPEED;

    if (nx < 0 || nx > innerW || ny < 0 || ny > innerH) {
      c.active = false;
      continue;
    }

    segments.push({ x1: c.x, y1: c.y, x2: nx, y2: ny });
    c.x = nx;
    c.y = ny;
    c.angle += (noise(nx * 0.02, ny * 0.02) - 0.5) * 0.18;

    if (cracks.length < MAX_CRACKS && random() < BRANCH_PROB) {
      cracks.push({
        x: c.x,
        y: c.y,
        angle: c.angle + (random() > 0.5 ? 1 : -1) * random(0.6, 1.4),
        active: true
      });
    }
  }
}

function draw() {
  stepCracks();

  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let fissureCol = color(pal[1]);
  let bevelCol = color(pal[3]);

  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    fissureCol = color(255 - red(fissureCol), 255 - green(fissureCol), 255 - blue(fissureCol));
    bevelCol = color(255 - red(bevelCol), 255 - green(bevelCol), 255 - blue(bevelCol));
  }
  background(bgCol);

  const pulse = 0.65 + 0.35 * sin(frameCount * 0.03);

  push();
  translate(PADDING, PADDING);

  // Subtle bevel highlight
  stroke(red(bevelCol), green(bevelCol), blue(bevelCol), 160 * pulse);
  strokeWeight(1.4);
  for (let s of segments) {
    line(s.x1 + 1, s.y1 + 1, s.x2 + 1, s.y2 + 1);
  }

  // Deep hairline fissure
  stroke(fissureCol);
  strokeWeight(1.3);
  for (let s of segments) {
    line(s.x1, s.y1, s.x2, s.y2);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch11_frame_" + nf(frameCount, 4), "png");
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
