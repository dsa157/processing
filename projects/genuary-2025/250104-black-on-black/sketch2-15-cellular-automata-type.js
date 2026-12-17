/**
 * 2-15. Cellular Automata Eroded Letters (black on black creative typography)
 * Initializes a continuous-state cellular automaton with display letterforms
 * and lets birth/decay rules slowly erode and regenerate the glyphs.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.15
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
const DISPLAY_TEXT = "INK";   // default: "INK"
const CA_GRID = 90;           // default: 90
const DECAY_RATE = 0.035;     // default: 0.035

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
let state, nextState;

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
  seedFromText();
}

function seedFromText() {
  const g = createGraphics(CA_GRID, CA_GRID);
  g.pixelDensity(1);
  g.background(0);
  g.fill(255);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textSize(CA_GRID * 0.44);
  g.text(DISPLAY_TEXT, CA_GRID * 0.5, CA_GRID * 0.5);
  g.loadPixels();

  const total = CA_GRID * CA_GRID;
  state = new Float32Array(total);
  nextState = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    state[i] = g.pixels[i * 4] > 128 ? random(0.6, 1.0) : 0;
  }
}

function stepCA() {
  for (let y = 0; y < CA_GRID; y++) {
    for (let x = 0; x < CA_GRID; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = (x + dx + CA_GRID) % CA_GRID;
          const ny = (y + dy + CA_GRID) % CA_GRID;
          sum += state[ny * CA_GRID + nx];
        }
      }
      const avg = sum / 8.0;
      const idx = y * CA_GRID + x;
      const cur = state[idx];
      if (avg >= 0.24 && avg <= 0.44) {
        nextState[idx] = min(1.0, cur + 0.22);
      } else {
        nextState[idx] = max(0.0, cur - DECAY_RATE);
      }
    }
  }
  [state, nextState] = [nextState, state];
}

function draw() {
  stepCA();

  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  background(bgCol);

  const cw = innerW / CA_GRID;
  const ch = innerH / CA_GRID;

  push();
  translate(PADDING, PADDING);

  for (let y = 0; y < CA_GRID; y++) {
    for (let x = 0; x < CA_GRID; x++) {
      const v = state[y * CA_GRID + x];
      if (v <= 0.01 && !SHOW_GRID) continue;
      let col = lerpColor(color(pal[0]), color(pal[4]), v);
      if (INVERT_BG) col = color(255 - red(col), 255 - green(col), 255 - blue(col));
      if (SHOW_GRID) {
        stroke(INVERT_BG ? 220 : 25);
        strokeWeight(0.5);
      } else {
        noStroke();
      }
      fill(col);
      rect(x * cw, y * ch, cw + 0.4, ch + 0.4);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch40_frame_" + nf(frameCount, 4), "png");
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
}
