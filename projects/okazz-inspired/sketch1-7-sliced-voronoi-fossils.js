/**
 * Sketch 1-7: Sliced Voronoi Fossils
 * Voronoi-like sedimentary cells filled with procedural striations,
 * sliced and slightly displaced along 45- and 90-degree fault lines.
 * Version: 2026.12.17.16.56.07
 */

// --- Parameters ---
const SEED = 507; // Default: 507
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 2; // Default: 2

const CELL_COUNT = 22; // Default: 22
const STRIATION_STEP = 5; // Default: 5
const FAULT_COUNT = 5; // Default: 5

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Limestone & Slate | 1: Amber Fossil | 2: Terracotta Strata | 3: Nordic Shale | 4: Obsidian Gold | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F2EDE4", "#2B2D2F", "#8D8173", "#5B6D70", "#C47D59"],
  ["#F6EFE2", "#261E19", "#C27D38", "#798E87", "#A2A475"],
  ["#EFE7DD", "#241E1C", "#B85D43", "#7C6A5B", "#D9A05B"],
  ["#E8ECEF", "#1F2429", "#5C6B73", "#9DB4C0", "#C2DFE3"],
  ["#18181A", "#EAE6DF", "#D4AF37", "#7D7461", "#A64B2A"],
  ["#F0F0F0", "#1A1A1A", "#525252", "#858585", "#B8B8B8"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let sites = [];
let faults = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  initFossil();
}

function initFossil() {
  sites = [];
  faults = [];
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;

  for (let i = 0; i < CELL_COUNT; i++) {
    sites.push({
      x: random(innerW * 0.08, innerW * 0.92),
      y: random(innerH * 0.08, innerH * 0.92),
      r: random(36, 75),
      ang: random([0, HALF_PI, QUARTER_PI, -QUARTER_PI]),
      colIdx: 2 + (i % 3)
    });
  }

  for (let i = 0; i < FAULT_COUNT; i++) {
    faults.push({
      x: random(innerW * 0.15, innerW * 0.85),
      y: random(innerH * 0.15, innerH * 0.85),
      ang: random([0, HALF_PI, QUARTER_PI, -QUARTER_PI]),
      shift: random(-14, 14)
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

  // Draw striated fossil cells
  for (let i = 0; i < sites.length; i++) {
    const s = sites[i];
    const drift = sin(t + i) * 3;
    push();
    translate(s.x + drift, s.y);
    rotate(s.ang);

    const fillCol = color(pal[s.colIdx]);
    fillCol.setAlpha(45);
    fill(fillCol);
    stroke(fg);
    strokeWeight(1.0);
    arc(0, 0, s.r * 2, s.r * 2, 0, PI + HALF_PI, PIE);

    // Procedural striations inside the wedge
    stroke(pal[s.colIdx]);
    strokeWeight(1.1);
    for (let d = -s.r + STRIATION_STEP; d < s.r; d += STRIATION_STEP) {
      const span = sqrt(max(0, s.r * s.r - d * d));
      if (span > 4) {
        line(-span * 0.85, d, span * 0.85, d);
      }
    }
    pop();
  }

  // Draw 45/90-degree fault lines with displacement ticks
  stroke(fg);
  for (let f of faults) {
    push();
    translate(f.x, f.y);
    rotate(f.ang);
    strokeWeight(1.4);
    line(-180, 0, 180, 0);
    strokeWeight(0.7);
    line(-180, 4, 180, 4);
    fill(bg);
    circle(f.shift * 3, 2, 7);
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-7-" + nf(frameCount, 4), "png");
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
  initFossil();
}
