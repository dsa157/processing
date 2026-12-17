/**
 * 2-21. Kuro-Urushi Crackle-Glaze Monograms (black on black creative typography)
 * Fills oversized dark lacquer glyph shapes with a branching crackle-glaze
 * fracture network of pure black fissures and subtle bevel highlights.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.21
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
const DISPLAY_TEXT = "N";     // default: "N"
const INITIAL_CRACKS = 18;    // default: 18
const MAX_CRACKS = 220;       // default: 220
const CRACK_SPEED = 2.6;      // default: 2.6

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
let maskGfx;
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
  buildMonogram();
}

function buildMonogram() {
  maskGfx = createGraphics(floor(innerW), floor(innerH));
  maskGfx.pixelDensity(1);
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textStyle(BOLD);
  maskGfx.textSize(min(innerW, innerH) * 0.85);
  maskGfx.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.54);
  maskGfx.loadPixels();

  cracks = [];
  segments = [];
  for (let i = 0; i < INITIAL_CRACKS; i++) {
    for (let tries = 0; tries < 200; tries++) {
      const x = random(innerW);
      const y = random(innerH);
      if (insideGlyph(x, y)) {
        cracks.push({ x, y, angle: random(TWO_PI), active: true });
        break;
      }
    }
  }
}

function insideGlyph(x, y) {
  const ix = constrain(floor(x), 0, maskGfx.width - 1);
  const iy = constrain(floor(y), 0, maskGfx.height - 1);
  return maskGfx.pixels[(iy * maskGfx.width + ix) * 4] > 128;
}

function stepCracks() {
  for (let c of cracks) {
    if (!c.active) continue;
    const nx = c.x + cos(c.angle) * CRACK_SPEED;
    const ny = c.y + sin(c.angle) * CRACK_SPEED;
    if (!insideGlyph(nx, ny)) {
      c.active = false;
      continue;
    }
    segments.push({ x1: c.x, y1: c.y, x2: nx, y2: ny });
    c.x = nx;
    c.y = ny;
    c.angle += (noise(nx * 0.02, ny * 0.02) - 0.5) * 0.2;
    if (cracks.length < MAX_CRACKS && random() < 0.04) {
      cracks.push({ x: c.x, y: c.y, angle: c.angle + (random() > 0.5 ? 1 : -1) * random(0.6, 1.3), active: true });
    }
  }
}

function draw() {
  stepCracks();

  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let monoCol = color(pal[1]);
  let bevelCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    monoCol = color(255 - red(monoCol), 255 - green(monoCol), 255 - blue(monoCol));
    bevelCol = color(255 - red(bevelCol), 255 - green(bevelCol), 255 - blue(bevelCol));
  }
  background(bgCol);

  push();
  translate(PADDING, PADDING);

  fill(monoCol);
  noStroke();
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(min(innerW, innerH) * 0.85);
  text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.54);

  stroke(red(bevelCol), green(bevelCol), blue(bevelCol), 160);
  strokeWeight(1.3);
  for (let s of segments) line(s.x1 + 1, s.y1 + 1, s.x2 + 1, s.y2 + 1);

  stroke(bgCol);
  strokeWeight(1.4);
  for (let s of segments) line(s.x1, s.y1, s.x2, s.y2);
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch46_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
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
  buildMonogram();
}
