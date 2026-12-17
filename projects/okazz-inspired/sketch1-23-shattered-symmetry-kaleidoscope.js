/**
 * Sketch 1-23: Shattered Symmetry Kaleidoscope
 * 8-fold radial symmetry system that intentionally breaks symmetry in random
 * sectors by swapping solid wedges for hollow double-line arcs.
 * Version: 2026.12.17.16.56.23
 */

// --- Parameters ---
const SEED = 2123; // Default: 2123
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 3; // Default: 3

const SECTORS = 8; // Default: 8
const RINGS = 6; // Default: 6
const BREAK_PROB = 0.22; // Default: 0.22

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Stained Glass | 1: Kyoto Fan | 2: Obsidian Gold | 3: Nordic Rose | 4: Terracotta | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F6F3EC", "#1D1E22", "#D95D39", "#3A5A6B", "#E0A458"],
  ["#FAF6F0", "#231F20", "#8B3A3A", "#4F6D7A", "#B5835A"],
  ["#141518", "#EAE6DF", "#D4AF37", "#5C80BC", "#C84B31"],
  ["#EFF2F5", "#1F2429", "#B56576", "#6D597A", "#E56B6F"],
  ["#F5EDE2", "#2C221E", "#C86D51", "#8C9A7A", "#D9A441"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let sectorStates = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  initSectors();
}

function initSectors() {
  sectorStates = [];
  for (let r = 0; r < RINGS; r++) {
    const row = [];
    for (let s = 0; s < SECTORS; s++) {
      row.push({
        broken: random() < BREAK_PROB,
        colIdx: 2 + ((r + s) % 3)
      });
    }
    sectorStates.push(row);
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxR = min(width, height) * 0.5 - PADDING - 10;
  const ringStep = maxR / RINGS;
  const sectorAng = TWO_PI / SECTORS;
  const t = (frameCount / ANIMATION_SPEED) * 0.25;

  push();
  translate(cx, cy);

  for (let r = 1; r <= RINGS; r++) {
    const rad = r * ringStep;
    const rotOff = t * (r % 2 === 0 ? 0.4 : -0.3);

    for (let s = 0; s < SECTORS; s++) {
      const st = sectorStates[r - 1][s];
      const a0 = s * sectorAng + rotOff;
      const a1 = a0 + sectorAng * 0.82;

      if (st.broken) {
        // Hollow double-line arc (symmetry break)
        noFill();
        stroke(fg);
        strokeWeight(1.2);
        arc(0, 0, rad * 1.9, rad * 1.9, a0, a1);
        arc(0, 0, rad * 1.9 - 10, rad * 1.9 - 10, a0, a1);
      } else {
        // Solid wedge
        const c = color(pal[st.colIdx]);
        c.setAlpha(185);
        fill(c);
        stroke(fg);
        strokeWeight(0.8);
        arc(0, 0, rad * 1.9, rad * 1.9, a0, a1, PIE);
      }
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-23-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
}
