/**
 * 2-2. Differential Growth Letter Contours (black on black creative typography)
 * Samples points along typographic glyph contours and evolves organic folded
 * ribbons constrained to the letterforms with dark ambient-occlusion edges.
 * Click anywhere to cycle through dark grayscale palettes.
 * Version: 2026.12.17.14.40.02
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

// Sketch-specific parameters
const DISPLAY_TEXT = "BLACK"; // default: "BLACK"
const NODE_COUNT = 220;       // default: 220
const REPULSION_R = 16;       // default: 16
const MAX_NODES = 520;        // default: 520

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
let maskGfx;
let chains = [];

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
  buildMaskAndSeed();
}

function buildMaskAndSeed() {
  maskGfx = createGraphics(floor(innerW), floor(innerH));
  maskGfx.pixelDensity(1);
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textStyle(BOLD);
  maskGfx.textSize(min(innerW, innerH) * 0.25);
  maskGfx.text(DISPLAY_TEXT, innerW * 0.5, innerH * 0.5);
  maskGfx.loadPixels();

  chains = [];
  for (let c = 0; c < 10; c++) {
    let sx = innerW * 0.5;
    let sy = innerH * 0.5;
    for (let tries = 0; tries < 400; tries++) {
      const tx = random(innerW);
      const ty = random(innerH);
      if (insideGlyph(tx, ty)) {
        sx = tx;
        sy = ty;
        break;
      }
    }
    const ring = [];
    for (let i = 0; i < 18; i++) {
      const a = (TWO_PI * i) / 18;
      ring.push(createVector(sx + cos(a) * 10, sy + sin(a) * 10));
    }
    chains.push(ring);
  }
}

function insideGlyph(x, y) {
  const ix = constrain(floor(x), 0, maskGfx.width - 1);
  const iy = constrain(floor(y), 0, maskGfx.height - 1);
  return maskGfx.pixels[(iy * maskGfx.width + ix) * 4] > 128;
}

function stepChains() {
  let totalNodes = 0;
  for (let ch of chains) totalNodes += ch.length;

  for (let ch of chains) {
    const n = ch.length;
    const forces = Array.from({ length: n }, () => createVector(0, 0));
    for (let i = 0; i < n; i++) {
      const prev = ch[(i - 1 + n) % n];
      const next = ch[(i + 1) % n];
      const mid = p5.Vector.add(prev, next).mult(0.5);
      forces[i].add(p5.Vector.sub(mid, ch[i]).mult(0.25));

      for (let j = i + 1; j < n; j++) {
        const diff = p5.Vector.sub(ch[i], ch[j]);
        const d = diff.mag();
        if (d > 0 && d < REPULSION_R) {
          const f = diff.normalize().mult((REPULSION_R - d) * 0.06);
          forces[i].add(f);
          forces[j].sub(f);
        }
      }
    }

    for (let i = 0; i < n; i++) {
      const cand = p5.Vector.add(ch[i], forces[i].limit(1.4));
      if (insideGlyph(cand.x, cand.y)) {
        ch[i].set(cand);
      }
    }

    if (totalNodes < MAX_NODES) {
      for (let i = 0; i < ch.length; i++) {
        const a = ch[i];
        const b = ch[(i + 1) % ch.length];
        if (p5.Vector.dist(a, b) > 9) {
          ch.splice(i + 1, 0, p5.Vector.lerp(a, b, 0.5));
          totalNodes++;
          break;
        }
      }
    }
  }
}

function draw() {
  stepChains();

  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let fillCol = color(pal[1]);
  let rimCol = color(pal[4]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    fillCol = color(255 - red(fillCol), 255 - green(fillCol), 255 - blue(fillCol));
    rimCol = color(255 - red(rimCol), 255 - green(rimCol), 255 - blue(rimCol));
  }
  background(bgCol);

  push();
  translate(PADDING, PADDING);
  for (let ch of chains) {
    fill(fillCol);
    stroke(rimCol);
    strokeWeight(1.4);
    beginShape();
    for (let p of ch) curveVertex(p.x, p.y);
    for (let i = 0; i < 3; i++) curveVertex(ch[i].x, ch[i].y);
    endShape();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch27_frame_" + nf(frameCount, 4), "png");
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
  buildMaskAndSeed();
}
