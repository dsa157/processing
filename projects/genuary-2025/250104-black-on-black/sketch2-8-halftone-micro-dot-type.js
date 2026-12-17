/**
 * 2-8. Halftone Micro-Dot Typographic Relief (black on black creative typography)
 * Samples a blurred display glyph field and renders it as a halftone grid
 * of dark grayscale circles over pure black.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.15.10.30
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
const DISPLAY_TEXT = "BLACK";  // default: "TYPE"
const FONT_FAMILY = "Arial Black"; // default: "Arial Black"
const DOT_SPACING = 8;       // default: 10
const PULSE_SPEED = 0.045;    // default: 0.045
const WAVE_AMP = 0.72;        // default: 0.72
const CONTOUR_FREQ = 14.0;    // default: 14.0
const LETTER_PHASE_STEP = 0.9;// default: 0.9
const HALFTONE_MARGIN = 20;   // default: 20
const MIN_PULSE = 0.45;       // default: 0.45
const MIN_DOT_SIZE = 1.6;     // default: 1.6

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
  buildMask();
}

function buildMask() {
  maskGfx = createGraphics(floor(innerW), floor(innerH));
  maskGfx.pixelDensity(1);
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.stroke(255);
  maskGfx.strokeWeight(HALFTONE_MARGIN);
  maskGfx.strokeJoin(ROUND);
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textFont(FONT_FAMILY);
  maskGfx.textStyle(BOLD);
  fittedTextSize = min(innerW, innerH) * 0.34;
  maskGfx.textSize(fittedTextSize);
  while (maskGfx.textWidth(DISPLAY_TEXT) > innerW * 0.9 && fittedTextSize > 12) {
    fittedTextSize *= 0.92;
    maskGfx.textSize(fittedTextSize);
  }
  maskGfx.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  maskGfx.filter(BLUR, 10);
  maskGfx.loadPixels();

  letterCenters = [];
  const totalW = maskGfx.textWidth(DISPLAY_TEXT);
  const startX = innerW * 0.5 - totalW * 0.5;
  for (let i = 0; i < DISPLAY_TEXT.length; i++) {
    const prefixW = maskGfx.textWidth(DISPLAY_TEXT.substring(0, i));
    const charW = maskGfx.textWidth(DISPLAY_TEXT[i]);
    letterCenters.push({
      cx: startX + prefixW + charW * 0.5,
      cy: innerH * 0.5,
      phase: i * LETTER_PHASE_STEP
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let dotCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    dotCol = color(255 - red(dotCol), 255 - green(dotCol), 255 - blue(dotCol));
  }
  background(bgCol);

  const t = frameCount * PULSE_SPEED;

  push();
  translate(PADDING, PADDING);

  for (let y = DOT_SPACING * 0.5; y < innerH; y += DOT_SPACING) {
    for (let x = DOT_SPACING * 0.5; x < innerW; x += DOT_SPACING) {
      const ix = constrain(floor(x), 0, maskGfx.width - 1);
      const iy = constrain(floor(y), 0, maskGfx.height - 1);
      const val = maskGfx.pixels[(iy * maskGfx.width + ix) * 4] / 255.0;

      let minD = Infinity;
      let nearestPhase = 0;
      for (let i = 0; i < letterCenters.length; i++) {
        const lc = letterCenters[i];
        const d = sqrt((x - lc.cx) ** 2 + (y - lc.cy) ** 2);
        if (d < minD) {
          minD = d;
          nearestPhase = lc.phase;
        }
      }

      const ripple = 0.5 + 0.5 * sin((1.0 - val) * CONTOUR_FREQ - t * 2.2 + nearestPhase);
      const wave = max(MIN_PULSE, (1 - WAVE_AMP) + WAVE_AMP * ripple);
      const r = val > 0.04 ? max(MIN_DOT_SIZE, val * DOT_SPACING * 0.95 * wave) : 0;

      if (SHOW_GRID) {
        noFill();
        stroke(INVERT_BG ? 220 : 28);
        strokeWeight(0.5);
        rect(x - DOT_SPACING * 0.5, y - DOT_SPACING * 0.5, DOT_SPACING, DOT_SPACING);
      }

      if (r > 0) {
        let c = lerpColor(color(pal[2]), dotCol, constrain(val * wave, 0, 1));
        if (INVERT_BG) c = color(255 - red(c), 255 - green(c), 255 - blue(c));
        noStroke();
        fill(c);
        ellipse(x, y, r, r);
      }
    }
  }

  // Static pure black text layer on top of the halftone pattern
  fill(bgCol);
  noStroke();
  textAlign(CENTER, CENTER);
  textFont(FONT_FAMILY);
  textStyle(BOLD);
  textSize(fittedTextSize);
  text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch33_frame_" + nf(frameCount, 4), "png");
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
  buildMask();
}
