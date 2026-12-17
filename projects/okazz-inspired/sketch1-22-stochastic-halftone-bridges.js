/**
 * Sketch 1-22: Stochastic Halftone & Line Crossings
 * Stochastic halftone circles of similar value linked by double
 * parallel hairline bridges.
 * Version: 2026.12.17.16.56.22
 */

// --- Parameters ---
const SEED = 2022; // Default: 2022
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 2; // Default: 2

const DOT_COUNT = 95; // Default: 95
const LINK_DIST = 92; // Default: 92
const VAL_TOLERANCE = 0.18; // Default: 0.18

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Newsprint | 1: Risograph Coral | 2: Indigo Print | 3: Sage Press | 4: Charcoal Gold | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1A1A1D", "#C84B31", "#346751", "#2D4263"],
  ["#FAF3EC", "#231F20", "#E05A47", "#4A90E2", "#F5A623"],
  ["#EFF3F6", "#14213D", "#FCA311", "#3A5A6B", "#D94E34"],
  ["#F0F4EF", "#1E261F", "#4F772D", "#90A955", "#C86D51"],
  ["#19191C", "#EDEAE4", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F2F2F2", "#161616", "#4E4E4E", "#808080", "#B2B2B2"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let dots = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  initDots();
}

function initDots() {
  dots = [];
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  for (let i = 0; i < DOT_COUNT; i++) {
    dots.push({
      x: random(20, innerW - 20),
      y: random(20, innerH - 20),
      phase: random(TWO_PI),
      colIdx: 2 + (i % 3)
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const t = (frameCount / ANIMATION_SPEED) * 0.35;
  push();
  translate(PADDING, PADDING);

  // Compute dynamic value from radial wave + noise
  for (let d of dots) {
    d.val = noise(d.x * 0.005, d.y * 0.005, t);
    d.r = map(d.val, 0, 1, 4, 22);
  }

  // Double parallel hairline bridges between similar-value neighbors
  stroke(fg);
  strokeWeight(0.75);
  for (let i = 0; i < dots.length; i++) {
    const a = dots[i];
    for (let j = i + 1; j < dots.length; j++) {
      const b = dots[j];
      const distAB = dist(a.x, a.y, b.x, b.y);
      if (distAB < LINK_DIST && abs(a.val - b.val) < VAL_TOLERANCE) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const nx = -dy / distAB;
        const ny = dx / distAB;
        line(a.x + nx * 2.2, a.y + ny * 2.2, b.x + nx * 2.2, b.y + ny * 2.2);
        line(a.x - nx * 2.2, a.y - ny * 2.2, b.x - nx * 2.2, b.y - ny * 2.2);
      }
    }
  }

  // Halftone circles
  noStroke();
  for (let d of dots) {
    fill(pal[d.colIdx]);
    circle(d.x, d.y, d.r);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-22-" + nf(frameCount, 4), "png");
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
  randomSeed(SEED);
  initDots();
}
