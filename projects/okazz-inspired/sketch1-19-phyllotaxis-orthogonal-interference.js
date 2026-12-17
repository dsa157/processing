/**
 * Sketch 1-19: Phyllotaxis & Orthogonal Interference
 * Golden-angle phyllotaxis spiral sliced by double-line orthogonal axes
 * that morph intersecting seeds into squares and diamonds.
 * Version: 2026.12.17.16.56.19
 */

// --- Parameters ---
const SEED = 1719; // Default: 1719
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 4; // Default: 4

const SEED_COUNT = 260; // Default: 260
const GOLDEN_ANGLE = 2.3999632297; // Default: 2.3999632297
const AXIS_BAND = 22; // Default: 22

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Botanical Cream | 1: Slate & Gold | 2: Coral Reef | 3: Forest Ink | 4: Kyoto Ochre | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F6F3EC", "#1F2421", "#4F772D", "#D9725B", "#E0A458"],
  ["#161925", "#EAECEF", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#FAF0E6", "#1D2D44", "#F95738", "#3D84A8", "#81B29A"],
  ["#EFF2EB", "#1B2A20", "#4A7C59", "#C86D51", "#D4A373"],
  ["#F5EFE6", "#231F20", "#C88A32", "#8B3A3A", "#4F6D7A"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxR = min(width, height) * 0.5 - PADDING - 10;
  const t = (frameCount / ANIMATION_SPEED) * 0.25;

  const axisX = sin(t * 0.7) * maxR * 0.35;
  const axisY = cos(t * 0.5) * maxR * 0.35;

  push();
  translate(cx, cy);

  // Double-line orthogonal slicing axes
  stroke(fg);
  strokeWeight(1.0);
  line(axisX - 3, -maxR, axisX - 3, maxR);
  line(axisX + 3, -maxR, axisX + 3, maxR);
  line(-maxR, axisY - 3, maxR, axisY - 3);
  line(-maxR, axisY + 3, maxR, axisY + 3);

  // Phyllotaxis seeds
  for (let i = 1; i <= SEED_COUNT; i++) {
    const r = sqrt(i / SEED_COUNT) * maxR * 0.92;
    const theta = i * GOLDEN_ANGLE + t * 0.15;
    const x = cos(theta) * r;
    const y = sin(theta) * r;
    const sz = map(i, 1, SEED_COUNT, 4, 13);

    const nearAxis = abs(x - axisX) < AXIS_BAND || abs(y - axisY) < AXIS_BAND;
    if (nearAxis) {
      fill(pal[3]);
      stroke(fg);
      strokeWeight(0.8);
      push();
      translate(x, y);
      rotate(QUARTER_PI);
      rect(-sz * 0.5, -sz * 0.5, sz, sz);
      pop();
    } else {
      noStroke();
      fill(pal[2 + (i % 2 === 0 ? 0 : 2)]);
      circle(x, y, sz);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-19-" + nf(frameCount, 4), "png");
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
