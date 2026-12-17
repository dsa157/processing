/**
 * Sketch 2-8: Mezzotint Harmonic Dampers
 * Phase-shifted harmonic damper pistons shaded with pressure-responsive
 * stochastic mezzotint stippling.
 * Version: 2026.12.17.18.10.08
 */

// --- Parameters ---
const SEED = 208; // Default: 208
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0

const PISTON_COUNT = 10; // Default: 10
const MAX_STIPPLE = 140; // Default: 140

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Mezzotint Cream | 1: Slate Cylinder | 2: Warm Copper | 3: Sage Piston | 4: Nocturne | 5: Grayscale | 6: Pure B&W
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
  const cw = innerW / PISTON_COUNT;
  const t = (frameCount / ANIMATION_SPEED) * 1.3;

  push();
  translate(PADDING, PADDING);

  for (let i = 0; i < PISTON_COUNT; i++) {
    const x = i * cw + 6;
    const w = cw - 12;
    const phase = i * 0.65;
    const norm = 0.5 + 0.5 * sin(t + phase);
    const pistonY = map(norm, 0, 1, innerH * 0.22, innerH * 0.82);

    // Cylinder sleeve
    noFill();
    stroke(fg);
    strokeWeight(1.2);
    rect(x, 0, w, innerH);

    // Pressure-responsive mezzotint stippling below piston
    const chamberH = innerH - pistonY;
    const dots = floor(map(norm, 0, 1, 20, MAX_STIPPLE));
    stroke(pal[2 + (i % 3)]);
    strokeWeight(1.5);
    randomSeed(SEED + i * 53);
    for (let d = 0; d < dots; d++) {
      const sx = x + random(3, w - 3);
      const sy = pistonY + random(4, max(6, chamberH - 3));
      point(sx, sy);
    }

    // Piston rod & head
    stroke(fg);
    strokeWeight(2.0);
    line(x + w * 0.5, 0, x + w * 0.5, pistonY);
    fill(pal[2 + (i % 3)]);
    rect(x + 2, pistonY - 8, w - 4, 16);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-8-" + nf(frameCount, 4), "png");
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
