/**
 * Sketch 1-17: Harmonic Pendulum Lattices
 * Coupled harmonic oscillator grid of crossing horizontal and vertical bars
 * that emit soft glowing ripples at their intersections.
 * Version: 2026.12.17.16.56.17
 */

// --- Parameters ---
const SEED = 1517; // Default: 1517
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 2; // Default: 2
const SHOW_GRID = false; // Default: false

const LATTICE_N = 20; // Default: 8
const CROSS_THRESHOLD = 4.5; // Default: 4.5

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Warm Ivory | 1: Deep Space | 2: Nocturnal Pulse | 3: Mint Slate | 4: Amber Charcoal | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1D1E22", "#E07A5F", "#3D405B", "#81B29A"],
  ["#0F111A", "#E6E8F0", "#7AA2F7", "#BB9AF7", "#7DCFFF"],
  ["#14181F", "#ECEFF4", "#88C0D0", "#EBCB8B", "#BF616A"],
  ["#EDF2EF", "#1B262C", "#3282B8", "#0F4C75", "#BBE1FA"],
  ["#1B1918", "#F4EFEA", "#F4A261", "#E76F51", "#2A9D8F"],
  ["#F2F2F2", "#171717", "#555555", "#888888", "#BBBBBB"],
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

  const side = min(width, height) - PADDING * 2;
  const ox = (width - side) * 0.5;
  const oy = (height - side) * 0.5;
  const cell = side / LATTICE_N;
  const t = (frameCount / ANIMATION_SPEED) * 1.1;

  push();
  translate(ox, oy);

  for (let r = 0; r < LATTICE_N; r++) {
    for (let c = 0; c < LATTICE_N; c++) {
      const cx = (c + 0.5) * cell;
      const cy = (r + 0.5) * cell;
      const amp = cell * 0.36;

      if (SHOW_GRID) {
        stroke(fg);
        strokeWeight(0.2);
        noFill();
        rect(c * cell, r * cell, cell, cell);
      }

      const xOff = sin(t * (1.0 + c * 0.08) + r * 0.5) * amp;
      const yOff = cos(t * (1.0 + r * 0.08) + c * 0.5) * amp;

      // Vertical & horizontal oscillating bars
      stroke(fg);
      strokeWeight(1.2);
      line(cx + xOff, cy - amp, cx + xOff, cy + amp);
      line(cx - amp, cy + yOff, cx + amp, cy + yOff);

      // Emit glowing halo when bars cross near center
      const d = abs(xOff) + abs(yOff);
      if (d < CROSS_THRESHOLD * 3.5) {
        const pulse = map(d, 0, CROSS_THRESHOLD * 3.5, 1.0, 0.0);
        const halo = color(pal[2 + ((r + c) % 3)]);
        noStroke();
        for (let k = 3; k >= 1; k--) {
          halo.setAlpha(pulse * 55);
          fill(halo);
          circle(cx + xOff, cy + yOff, k * 14 * pulse);
        }
      }
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-17-" + nf(frameCount, 4), "png");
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
