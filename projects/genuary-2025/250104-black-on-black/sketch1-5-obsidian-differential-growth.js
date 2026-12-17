/**
 * 1-5. Incised Obsidian Differential Growth (black on black)
 * Continuous non-intersecting closed curve growing via differential forces,
 * rendered with dark ambient-occlusion perimeter shadows on obsidian ground.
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

// Sketch-specific parameters
const INITIAL_NODES = 36;     // default: 36
const MAX_NODES = 420;        // default: 420
const REPULSION_RADIUS = 26;  // default: 26
const MAX_EDGE_LEN = 12;      // default: 12
const GROWTH_RATE = 0.08;     // default: 0.08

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
let nodes = [];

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

  const r = min(innerW, innerH) * 0.16;
  for (let i = 0; i < INITIAL_NODES; i++) {
    const a = (TWO_PI * i) / INITIAL_NODES;
    nodes.push(createVector(cos(a) * r, sin(a) * r));
  }
}

function stepGrowth() {
  const n = nodes.length;
  const forces = Array.from({ length: n }, () => createVector(0, 0));

  for (let i = 0; i < n; i++) {
    const prev = nodes[(i - 1 + n) % n];
    const next = nodes[(i + 1) % n];
    const mid = p5.Vector.add(prev, next).mult(0.5);
    const spring = p5.Vector.sub(mid, nodes[i]).mult(0.25);
    forces[i].add(spring);

    for (let j = i + 1; j < n; j++) {
      const diff = p5.Vector.sub(nodes[i], nodes[j]);
      const d = diff.mag();
      if (d > 0 && d < REPULSION_RADIUS) {
        const pushF = diff.normalize().mult((REPULSION_RADIUS - d) * 0.045);
        forces[i].add(pushF);
        forces[j].sub(pushF);
      }
    }
  }

  const limitX = innerW * 0.44;
  const limitY = innerH * 0.44;
  for (let i = 0; i < n; i++) {
    nodes[i].add(forces[i].limit(1.8));
    nodes[i].x = constrain(nodes[i].x, -limitX, limitX);
    nodes[i].y = constrain(nodes[i].y, -limitY, limitY);
  }

  if (nodes.length < MAX_NODES && random() < GROWTH_RATE * 10) {
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const b = nodes[(i + 1) % nodes.length];
      if (p5.Vector.dist(a, b) > MAX_EDGE_LEN) {
        nodes.splice(i + 1, 0, p5.Vector.lerp(a, b, 0.5));
        break;
      }
    }
  }
}

function draw() {
  stepGrowth();

  const pal = PALETTES[activePaletteIndex];
  let bgCol = color(pal[0]);
  let fillCol = color(pal[1]);
  let rimCol = color(pal[4]);
  let aoCol = color(pal[0]);

  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
    fillCol = color(255 - red(fillCol), 255 - green(fillCol), 255 - blue(fillCol));
    rimCol = color(255 - red(rimCol), 255 - green(rimCol), 255 - blue(rimCol));
    aoCol = color(255 - red(aoCol), 255 - green(aoCol), 255 - blue(aoCol));
  }
  background(bgCol);

  push();
  translate(canvasW * 0.5, canvasH * 0.5);

  // Ambient occlusion halo
  noFill();
  stroke(red(aoCol), green(aoCol), blue(aoCol), 140);
  strokeWeight(8);
  beginShape();
  for (let p of nodes) curveVertex(p.x, p.y);
  for (let i = 0; i < 3; i++) curveVertex(nodes[i].x, nodes[i].y);
  endShape();

  // Main obsidian form + incised rim
  fill(fillCol);
  stroke(rimCol);
  strokeWeight(1.5);
  beginShape();
  for (let p of nodes) curveVertex(p.x, p.y);
  for (let i = 0; i < 3; i++) curveVertex(nodes[i].x, nodes[i].y);
  endShape();
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch5_frame_" + nf(frameCount, 4), "png");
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
