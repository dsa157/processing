/**
 * 2-14. Truchet Mosaic Masked Typography (black on black creative typography)
 * Tiles the canvas with Truchet arcs where tiles inside the display glyph mask
 * use thicker mid-dark strokes and beveled inner lines over pure black.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.14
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
const DISPLAY_TEXT = "NOIR";  // default: "NOIR"
const TILE_GRID = 20;         // default: 20
const PULSE_SPEED = 0.025;    // default: 0.025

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
let tiles = [];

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

  const g = createGraphics(TILE_GRID, TILE_GRID);
  g.pixelDensity(1);
  g.background(0);
  g.fill(255);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textSize(TILE_GRID * 0.36);
  g.text(DISPLAY_TEXT, TILE_GRID * 0.5, TILE_GRID * 0.5);
  g.loadPixels();

  for (let r = 0; r < TILE_GRID; r++) {
    for (let c = 0; c < TILE_GRID; c++) {
      tiles.push({
        r, c,
        inGlyph: g.pixels[(r * TILE_GRID + c) * 4] > 120,
        orient: floor(random(2)),
        phase: random(TWO_PI)
      });
    }
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let extCol = color(pal[1]);
  let intCol = color(pal[3]);
  let rimCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    extCol = color(255 - red(extCol), 255 - green(extCol), 255 - blue(extCol));
    intCol = color(255 - red(intCol), 255 - green(intCol), 255 - blue(intCol));
    rimCol = color(255 - red(rimCol), 255 - green(rimCol), 255 - blue(rimCol));
  }
  background(bgCol);

  const cw = innerW / TILE_GRID;
  const ch = innerH / TILE_GRID;
  const t = frameCount * PULSE_SPEED;

  push();
  translate(PADDING, PADDING);

  for (let tile of tiles) {
    const x = tile.c * cw;
    const y = tile.r * ch;
    push();
    translate(x + cw * 0.5, y + ch * 0.5);
    rotate(tile.orient * HALF_PI);

    if (SHOW_GRID) {
      noFill();
      stroke(extCol);
      strokeWeight(0.5);
      rect(-cw * 0.5, -ch * 0.5, cw, ch);
    }

    noFill();
    if (tile.inGlyph) {
      stroke(intCol);
      strokeWeight(cw * 0.36);
      arc(-cw * 0.5, -ch * 0.5, cw, ch, 0, HALF_PI);
      arc(cw * 0.5, ch * 0.5, cw, ch, PI, PI + HALF_PI);

      stroke(red(rimCol), green(rimCol), blue(rimCol), 140 + 80 * sin(t + tile.phase));
      strokeWeight(1.2);
      arc(-cw * 0.5, -ch * 0.5, cw, ch, 0, HALF_PI);
      arc(cw * 0.5, ch * 0.5, cw, ch, PI, PI + HALF_PI);
    } else {
      stroke(extCol);
      strokeWeight(1.2);
      arc(-cw * 0.5, -ch * 0.5, cw, ch, 0, HALF_PI);
      arc(cw * 0.5, ch * 0.5, cw, ch, PI, PI + HALF_PI);
    }
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch39_frame_" + nf(frameCount, 4), "png");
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
