/**
 * 2-10. Magnetic Iron-Filing Type Alignment (black on black creative typography)
 * Uses blurred glyph distance gradients to align thousands of dark grayscale
 * filaments along letter edges over a pure black ground.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.15.17.30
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
const DISPLAY_TEXT = "BLACK";  // default: "NOIR"
const FILAMENT_COUNT = 5000;  // default: 2600
const FILAMENT_LEN = 11;      // default: 11
const JITTER_SPEED = 0.04;    // default: 0.04
const FLOW_SPEED = 0.0018;    // default: 0.0018
const SWEEP_SPEED = 0.028;    // default: 0.028
const SWING_AMP = 0.42;       // default: 0.42
const FADE_ALPHA = 28;        // default: 28
const TEXT_OVERLAY_SCALE = 0.86; // default: 0.86
const FILAMENT_ALPHA = 110;   // default: 110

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
let filings = [];
let initialized = false;
let fittedTextSize = 100;
let letterCenters = [];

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
  buildField();
}

function buildField() {
  maskGfx = createGraphics(floor(innerW), floor(innerH));
  maskGfx.pixelDensity(1);
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textStyle(BOLD);
  let sz = min(innerW, innerH) * 0.34;
  maskGfx.textSize(sz);
  while (maskGfx.textWidth(DISPLAY_TEXT) > innerW * 0.88 && sz > 12) {
    sz *= 0.92;
    maskGfx.textSize(sz);
  }
  fittedTextSize = sz;
  maskGfx.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  maskGfx.filter(BLUR, 8);
  maskGfx.loadPixels();

  letterCenters = [];
  const totalW = maskGfx.textWidth(DISPLAY_TEXT);
  const startX = innerW * 0.5 - totalW * 0.5;
  for (let i = 0; i < DISPLAY_TEXT.length; i++) {
    const prefixW = maskGfx.textWidth(DISPLAY_TEXT.substring(0, i));
    const charW = maskGfx.textWidth(DISPLAY_TEXT[i]);
    letterCenters.push({
      ch: DISPLAY_TEXT[i],
      cx: startX + prefixW + charW * 0.5,
      cy: innerH * 0.5
    });
  }

  filings = [];
  for (let i = 0; i < FILAMENT_COUNT; i++) {
    filings.push({ u: random(1), v: random(1), phase: random(TWO_PI) });
  }
}

function sampleField(x, y) {
  const ix = constrain(floor(x), 0, maskGfx.width - 1);
  const iy = constrain(floor(y), 0, maskGfx.height - 1);
  return maskGfx.pixels[(iy * maskGfx.width + ix) * 4] / 255.0;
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
  if (!initialized) {
    background(bgCol);
    initialized = true;
  } else {
    noStroke();
    fill(red(bgCol), green(bgCol), blue(bgCol), FADE_ALPHA);
    rect(0, 0, canvasW, canvasH);
  }

  const t = frameCount * JITTER_SPEED;
  const sweepT = frameCount * SWEEP_SPEED;
  const poleX = innerW * (0.5 + 0.42 * sin(sweepT));
  const poleY = innerH * (0.5 + 0.25 * cos(sweepT * 0.7));

  push();
  translate(PADDING, PADDING);

  for (let f of filings) {
    const x = f.u * innerW;
    const y = f.v * innerH;
    const gx = sampleField(x + 2, y) - sampleField(x - 2, y);
    const gy = sampleField(x, y + 2) - sampleField(x, y - 2);
    const mag = sqrt(gx * gx + gy * gy);

    const pdx = poleX - x;
    const pdy = poleY - y;
    const pDist = sqrt(pdx * pdx + pdy * pdy) + 1;
    const poleInfluence = exp(-pDist / (innerW * 0.22));
    const poleAngle = atan2(pdy, pdx);

    const baseAngle = mag > 0.01 ? atan2(gx, -gy) : noise(f.u * 4, f.v * 4, t * 0.35) * TWO_PI;
    const angle = baseAngle + sin(t + f.phase) * SWING_AMP + sin(poleAngle - baseAngle) * poleInfluence * 0.85;

    // Gentle drift along field lines
    f.u += cos(angle) * FLOW_SPEED * (0.4 + mag * 3.0);
    f.v += sin(angle) * FLOW_SPEED * (0.4 + mag * 3.0);
    if (f.u < 0 || f.u > 1 || f.v < 0 || f.v > 1) {
      f.u = random(1);
      f.v = random(1);
    }

    const strength = constrain(mag * 4.5 + sampleField(x, y) * 0.35 + poleInfluence * 0.45, 0, 1);
    const len = FILAMENT_LEN * (0.75 + 0.6 * strength);
    const filCol = lerpColor(lowCol, highCol, strength);
    stroke(red(filCol), green(filCol), blue(filCol), FILAMENT_ALPHA);
    strokeWeight(1.1 + strength * 0.6);
    const dx = cos(angle) * len * 0.5;
    const dy = sin(angle) * len * 0.5;
    line(x - dx, y - dy, x + dx, y + dy);
  }

  // Smaller pure black text layer centered atop each animated letter
  fill(bgCol);
  noStroke();
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(fittedTextSize * TEXT_OVERLAY_SCALE);
  for (let i = 0; i < letterCenters.length; i++) {
    const lc = letterCenters[i];
    text(lc.ch, lc.cx, lc.cy);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch35_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= canvasW && mouseY >= 0 && mouseY <= canvasH) {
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
  buildField();
  initialized = false;
}
