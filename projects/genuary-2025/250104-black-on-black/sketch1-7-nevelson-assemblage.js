/**
 * 1-7. Monochrome Nevelson Assemblage (black on black)
 * BSP tree recursive compartmentalization filled with dark geometric louvers,
 * arcs, and blocks with cast-shadow edges.
 * Version: 2026.12.17.14.31.30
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
const BSP_DEPTH = 4;          // default: 4
const CELL_GAP = 6;           // default: 6
const SHADOW_OFFSET = 4;      // default: 4
const LIGHT_SPEED = 0.012;    // default: 0.012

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
let boxes = [];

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

  splitBox(0, 0, 1, 1, 0);
}

function splitBox(u, v, w, h, depth) {
  if (depth >= BSP_DEPTH) {
    boxes.push({
      u, v, w, h,
      kind: floor(random(4)),
      count: floor(random(3, 8)),
      rot: floor(random(4)) * HALF_PI
    });
    return;
  }
  const splitHoriz = w < h ? true : (h < w ? false : random() > 0.5);
  const ratio = random(0.35, 0.65);
  if (splitHoriz) {
    splitBox(u, v, w, h * ratio, depth + 1);
    splitBox(u, v + h * ratio, w, h * (1 - ratio), depth + 1);
  } else {
    splitBox(u, v, w * ratio, h, depth + 1);
    splitBox(u + w * ratio, v, w * (1 - ratio), h, depth + 1);
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
  background(bgCol);

  const t = frameCount * LIGHT_SPEED;
  const sx = cos(t) * SHADOW_OFFSET;
  const sy = sin(t) * SHADOW_OFFSET;

  push();
  translate(PADDING, PADDING);

  for (let b of boxes) {
    const x = b.u * innerW + CELL_GAP * 0.5;
    const y = b.v * innerH + CELL_GAP * 0.5;
    const w = b.w * innerW - CELL_GAP;
    const h = b.h * innerH - CELL_GAP;

    let boxBg = color(pal[1]);
    let reliefCol = color(pal[2]);
    let rimCol = color(pal[4]);
    let shadCol = color(pal[0]);

    if (INVERT_BG) {
      boxBg = color(255 - red(boxBg), 255 - green(boxBg), 255 - blue(boxBg));
      reliefCol = color(255 - red(reliefCol), 255 - green(reliefCol), 255 - blue(reliefCol));
      rimCol = color(255 - red(rimCol), 255 - green(rimCol), 255 - blue(rimCol));
      shadCol = color(255 - red(shadCol), 255 - green(shadCol), 255 - blue(shadCol));
    }

    noStroke();
    fill(boxBg);
    rect(x, y, w, h);

    if (SHOW_GRID) {
      noFill();
      stroke(rimCol);
      strokeWeight(0.8);
      rect(x, y, w, h);
    }

    push();
    translate(x + w * 0.5, y + h * 0.5);
    if (b.kind === 0) {
      // Louvers
      const step = h / b.count;
      for (let i = 0; i < b.count; i++) {
        const ly = -h * 0.5 + i * step + step * 0.25;
        fill(shadCol);
        rect(-w * 0.42 + sx, ly + sy, w * 0.84, step * 0.45);
        fill(reliefCol);
        stroke(rimCol);
        strokeWeight(0.8);
        rect(-w * 0.42, ly, w * 0.84, step * 0.45);
      }
    } else if (b.kind === 1) {
      // Concentric dark discs
      const maxR = min(w, h) * 0.78;
      for (let i = 3; i >= 1; i--) {
        const r = (maxR * i) / 3;
        noStroke();
        fill(shadCol);
        ellipse(sx, sy, r, r);
        fill(reliefCol);
        stroke(rimCol);
        strokeWeight(0.9);
        ellipse(0, 0, r, r);
      }
    } else if (b.kind === 2) {
      // Quarter-arc block
      rotate(b.rot);
      const r = min(w, h) * 0.85;
      noStroke();
      fill(shadCol);
      arc(-w * 0.35 + sx, -h * 0.35 + sy, r, r, 0, HALF_PI, PIE);
      fill(reliefCol);
      stroke(rimCol);
      strokeWeight(1);
      arc(-w * 0.35, -h * 0.35, r, r, 0, HALF_PI, PIE);
    } else {
      // Stepped monoliths
      const bw = w * 0.55;
      const bh = h * 0.55;
      noStroke();
      fill(shadCol);
      rect(-bw * 0.5 + sx, -bh * 0.5 + sy, bw, bh);
      fill(reliefCol);
      stroke(rimCol);
      strokeWeight(1);
      rect(-bw * 0.5, -bh * 0.5, bw, bh);
    }
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch7_frame_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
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
