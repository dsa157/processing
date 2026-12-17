/**
 * Sketch 2-9: Slit-Scan Door Sweeps
 * Temporal slit-scan buffer applied to swinging quarter-circle gates,
 * warping rigid circular sweeps into fluid ink ribbons.
 * Version: 2026.12.17.18.10.09
 */

// --- Parameters ---
const SEED = 209; // Default: 209
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 2; // Default: 2

const SLICE_COUNT = 64; // Default: 64
const GATE_ARMS = 5; // Default: 5

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Ink Ribbon | 1: Indigo Scan | 2: Ochre Silk | 3: Sage Sweep | 4: Nocturne | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1C1B19", "#C84B31", "#3A5A6B", "#C89B3C"],
  ["#EFF3F6", "#14213D", "#4A6FA5", "#FCA311", "#D94E34"],
  ["#FAF0E6", "#261E19", "#B85D3B", "#52796F", "#D4A373"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#14161A", "#EAE6DF", "#E09F3E", "#5C80BC", "#9E2A2B"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const sliceH = innerH / SLICE_COUNT;
  const t = (frameCount / ANIMATION_SPEED) * 1.1;

  push();
  translate(PADDING, PADDING);

  for (let g = 0; g < GATE_ARMS; g++) {
    const baseCx = innerW * ((g + 0.5) / GATE_ARMS);
    const armLen = innerW * 0.16;
    const freq = 1.0 + g * 0.37;

    noFill();
    stroke(pal[2 + (g % 3)]);
    strokeWeight(1.8);
    beginShape();
    for (let s = 0; s <= SLICE_COUNT; s++) {
      const y = s * sliceH;
      const delay = s * 0.045;
      const ang = sin((t - delay) * freq) * HALF_PI;
      const x = baseCx + cos(ang) * armLen;
      vertex(x, y);
    }
    endShape();

    // Hinge axis line
    stroke(fg);
    strokeWeight(0.6);
    line(baseCx, 0, baseCx, innerH);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-9-" + nf(frameCount, 4), "png");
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
