/**
 * Sketch 1-6: Reaction-Diffusion Cages
 * Gray-Scott-like organic blobs traced with Marching Squares contours
 * and framed by minimal architectural calipers and L-brackets.
 * Version: 2026.12.17.16.56.06
 */

// --- Parameters ---
const SEED = 406; // Default: 406
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0
const SHOW_GRID = false; // Default: false

const FIELD_RES = 44; // Default: 44
const ISO_LEVEL = 0.54; // Default: 0.54
const NOISE_SCALE = 0.14; // Default: 0.14
const BRACKET_LEN = 12; // Default: 12

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Lab Specimen | 1: Coral Reef | 2: Darkroom Red | 3: Mineral Blue | 4: Ochre Ink | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4F4F0", "#1A1C1E", "#3B7A57", "#D1495B", "#EDAE49"],
  ["#0D1B2A", "#E0E1DD", "#415A77", "#778DA9", "#E63946"],
  ["#191314", "#F2E9E4", "#C9184A", "#FF4D6D", "#A4133C"],
  ["#EEF4F7", "#1D2D44", "#3E5C76", "#748CAB", "#F07167"],
  ["#F7F1E5", "#2B2118", "#B5651D", "#6B705C", "#CB997E"],
  ["#EFEFEF", "#141414", "#4A4A4A", "#7A7A7A", "#AAAAAA"],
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
  const cell = side / FIELD_RES;
  const t = (frameCount / ANIMATION_SPEED) * 0.25;

  // Build scalar field resembling reaction-diffusion Turing spots
  const field = [];
  for (let y = 0; y <= FIELD_RES; y++) {
    field[y] = [];
    for (let x = 0; x <= FIELD_RES; x++) {
      const n1 = noise(x * NOISE_SCALE, y * NOISE_SCALE, t);
      const n2 = noise(x * NOISE_SCALE * 2.1 + 10, y * NOISE_SCALE * 2.1 + 10, t * 0.7);
      const edgeFade = sin((x / FIELD_RES) * PI) * sin((y / FIELD_RES) * PI);
      field[y][x] = (n1 * 0.65 + n2 * 0.35) * (0.4 + 0.7 * edgeFade);
    }
  }

  push();
  translate(ox, oy);

  if (SHOW_GRID) {
    stroke(fg);
    strokeWeight(0.2);
    for (let i = 0; i <= FIELD_RES; i++) {
      line(i * cell, 0, i * cell, side);
      line(0, i * cell, side, i * cell);
    }
  }

  // Organic filled core cells
  noStroke();
  for (let y = 0; y < FIELD_RES; y++) {
    for (let x = 0; x < FIELD_RES; x++) {
      const v = field[y][x];
      if (v > ISO_LEVEL) {
        const c = color(pal[2 + ((x + y) % 3)]);
        c.setAlpha(map(v, ISO_LEVEL, 1.0, 60, 190));
        fill(c);
        circle((x + 0.5) * cell, (y + 0.5) * cell, cell * 1.15);
      }
    }
  }

  // Marching squares contour lines
  stroke(fg);
  strokeWeight(1.5);
  for (let y = 0; y < FIELD_RES; y++) {
    for (let x = 0; x < FIELD_RES; x++) {
      const a = field[y][x] > ISO_LEVEL ? 8 : 0;
      const b = field[y][x + 1] > ISO_LEVEL ? 4 : 0;
      const c = field[y + 1][x + 1] > ISO_LEVEL ? 2 : 0;
      const d = field[y + 1][x] > ISO_LEVEL ? 1 : 0;
      const state = a | b | c | d;

      const x0 = x * cell;
      const y0 = y * cell;
      const top = { x: x0 + cell * 0.5, y: y0 };
      const right = { x: x0 + cell, y: y0 + cell * 0.5 };
      const bottom = { x: x0 + cell * 0.5, y: y0 + cell };
      const left = { x: x0, y: y0 + cell * 0.5 };

      if (state === 1 || state === 14) line(left.x, left.y, bottom.x, bottom.y);
      else if (state === 2 || state === 13) line(bottom.x, bottom.y, right.x, right.y);
      else if (state === 3 || state === 12) line(left.x, left.y, right.x, right.y);
      else if (state === 4 || state === 11) line(top.x, top.y, right.x, right.y);
      else if (state === 5) { line(left.x, left.y, top.x, top.y); line(bottom.x, bottom.y, right.x, right.y); }
      else if (state === 6 || state === 9) line(top.x, top.y, bottom.x, bottom.y);
      else if (state === 7 || state === 8) line(left.x, left.y, top.x, top.y);
      else if (state === 10) { line(left.x, left.y, bottom.x, bottom.y); line(top.x, top.y, right.x, right.y); }
    }
  }

  // Architectural caliper L-brackets framing active quadrants
  const quad = side * 0.5;
  stroke(fg);
  strokeWeight(1.2);
  for (let qy = 0; qy < 2; qy++) {
    for (let qx = 0; qx < 2; qx++) {
      const bx = qx * quad + 10 + (noise(qx, qy, t * 0.5) - 0.5) * 14;
      const by = qy * quad + 10 + (noise(qy, qx, t * 0.5) - 0.5) * 14;
      const bw = quad - 20;
      const bh = quad - 20;
      line(bx, by, bx + BRACKET_LEN, by);
      line(bx, by, bx, by + BRACKET_LEN);
      line(bx + bw, by + bh, bx + bw - BRACKET_LEN, by + bh);
      line(bx + bw, by + bh, bx + bw, by + bh - BRACKET_LEN);
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-6-" + nf(frameCount, 4), "png");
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
