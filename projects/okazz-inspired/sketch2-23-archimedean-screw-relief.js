/**
 * Sketch 2-23: Archimedean Screw Relief
 * Rotating sinusoidal screws inside vertical channels, shaded with
 * directional pen-hatching for 3D relief illusion.
 * Version: 2026.12.17.18.10.23
 */

// --- Parameters ---
const SEED = 223; // Default: 223
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0

const SCREW_COLS = 8; // Default: 8
const HATCH_STEP = 5; // Default: 5

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Pen & Sepia | 1: Indigo Engraving | 2: Terracotta | 3: Sage | 4: Nocturne | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1C1B19", "#C84B31", "#3A5A6B", "#C89B3C"],
  ["#EFF3F6", "#14213D", "#4A6FA5", "#FCA311", "#D94E34"],
  ["#FAF0E6", "#261E19", "#B85D3B", "#52796F", "#D4A373"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#15161A", "#EDEAE4", "#E09F3E", "#5C80BC", "#9E2A2B"],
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
  const cw = innerW / SCREW_COLS;
  const t = (frameCount / ANIMATION_SPEED) * 1.4;

  push();
  translate(PADDING, PADDING);

  for (let c = 0; c < SCREW_COLS; c++) {
    const cx = (c + 0.5) * cw;
    const amp = cw * 0.34;
    const dir = c % 2 === 0 ? 1 : -1;

    // Channel rails
    stroke(fg);
    strokeWeight(0.8);
    line(cx - amp - 6, 0, cx - amp - 6, innerH);
    line(cx + amp + 6, 0, cx + amp + 6, innerH);

    // Directional pen-hatching across sinusoidal screw crests
    for (let y = 0; y < innerH; y += HATCH_STEP) {
      const phase = y * 0.045 - t * dir + c * 0.7;
      const xOff = sin(phase) * amp;
      const slope = cos(phase);
      const col = slope > 0 ? fg : pal[2 + (c % 3)];
      stroke(col);
      strokeWeight(map(abs(slope), 0, 1, 0.7, 1.9));
      line(cx - amp * 0.85, y, cx + xOff, y - slope * 4);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-23-" + nf(frameCount, 4), "png");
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
