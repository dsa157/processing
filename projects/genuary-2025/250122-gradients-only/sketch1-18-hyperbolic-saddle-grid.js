/**
 * Sketch 1-18: 3D Hyperbolic Saddle Grid
 * Version: 2026.12.17.15.33.18
 * Description: A 3D grid of hyperbolic paraboloid (saddle) tiles rendered
 * purely with smooth vertex-interpolated gradients and twisting curvature.
 */

// --- PARAMETERS ---
const SEED = 1818; // Default: 1818
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const PALETTE_INDEX = 2; // Default: 2 (0-6)
const SHOW_GRID = false; // Default: false

const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30

const SADDLE_COLS = 9; // Default: 4
const SADDLE_ROWS = 9; // Default: 4
const TILE_SUBDIV = 18; // Default: 18
const SADDLE_AMP = 42; // Default: 42
const TWIST_SPEED_MIN = 0.55; // Default: 0.55
const TWIST_SPEED_MAX = 1.65; // Default: 1.65
const CELL_ROT_MIN = 0.3; // Default: 0.3
const CELL_ROT_MAX = 1.2; // Default: 1.2
const CELL_TILT_AMP = 0.42; // Default: 0.42
const DRAG_ROTATE_SPEED = 0.008; // Default: 0.008

// Palette names:
// 0: Solar Flare (Kuler)
// 1: Neon Reef (Kuler)
// 2: Nordic Aurora (Kuler)
// 3: Velvet Dusk (Kuler)
// 4: Citrus Bloom (Kuler)
// 5: Studio Grayscale
// 6: Pure Monochrome
const PALETTES = [
  ["#120B24", "#FF3366", "#FF7733", "#FFD166", "#06D6A0"],
  ["#081426", "#00F5D4", "#00BBF9", "#9B5DE5", "#F15BB5"],
  ["#0B132B", "#1C2541", "#3A506B", "#5BC0BE", "#B8F2E6"],
  ["#1A1025", "#5B2A86", "#9A4C95", "#F07167", "#FED9B7"],
  ["#181D13", "#2D6A4F", "#74C69D", "#F4A261", "#E76F51"],
  ["#141414", "#444444", "#777777", "#AAAAAA", "#EAEAEA"],
  ["#000000", "#FFFFFF", "#000000", "#FFFFFF", "#000000"]
];

let cells = [];
let activeCols = [];
let bgCol;
let paletteIdx = PALETTE_INDEX;
let camRotX = 0.62;
let camRotY = 0;
let pressX = 0;
let pressY = 0;

function setup() {
  const w = min(windowWidth, MAX_WIDTH);
  const h = min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h, WEBGL);
  randomSeed(SEED);
  noiseSeed(SEED);
  initPalette();
  initCells();
}

function randSignedRot() {
  return (random() < 0.5 ? -1 : 1) * random(CELL_ROT_MIN, CELL_ROT_MAX);
}

function initCells() {
  cells = [];
  for (let gy = 0; gy < SADDLE_ROWS; gy++) {
    for (let gx = 0; gx < SADDLE_COLS; gx++) {
      cells.push({
        gx,
        gy,
        sign: (gx + gy) % 2 === 0 ? 1 : -1,
        phase: random(TWO_PI),
        twistSpeed: random(TWIST_SPEED_MIN, TWIST_SPEED_MAX),
        rotX0: random(TWO_PI),
        rotY0: random(TWO_PI),
        rotZ0: random(TWO_PI),
        speedX: randSignedRot(),
        speedY: randSignedRot(),
        speedZ: randSignedRot(),
        sweepOff: random(1)
      });
    }
  }
}

function initPalette() {
  const pal = PALETTES[paletteIdx % PALETTES.length];
  activeCols = pal.slice(1).map((hx) => color(hx));
  bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
}

function sampleGrad(t) {
  const w = ((t % 1) + 1) % 1;
  const sc = w * activeCols.length;
  const i = floor(sc) % activeCols.length;
  const nextI = (i + 1) % activeCols.length;
  const f = sc - floor(sc);
  const eased = f * f * (3 - 2 * f);
  return lerpColor(activeCols[i], activeCols[nextI], eased);
}

function draw() {
  background(bgCol);
  noLights();

  const t = (frameCount / ANIMATION_SPEED) * 0.5;
  const span = min(width, height) - PADDING * 2;
  const tileW = (span * 0.8) / SADDLE_COLS;
  const tileH = (span * 0.8) / SADDLE_ROWS;

  push();
  rotateX(camRotX);
  rotateY(camRotY);
  rotateZ(sin(t * 0.35) * 0.28);

  if (SHOW_GRID) {
    stroke(255, 45);
    strokeWeight(1);
  } else {
    noStroke();
  }

  for (let cell of cells) {
    const cx = (cell.gx - (SADDLE_COLS - 1) * 0.5) * tileW;
    const cy = (cell.gy - (SADDLE_ROWS - 1) * 0.5) * tileH;
    const twist = sin(t * cell.twistSpeed + cell.phase) * cell.sign;

    push();
    translate(cx, cy, 0);
    rotateX(sin(t * cell.speedX + cell.rotX0) * CELL_TILT_AMP);
    rotateY(cos(t * cell.speedY + cell.rotY0) * CELL_TILT_AMP);
    rotateZ(sin(t * cell.speedZ + cell.rotZ0) * CELL_TILT_AMP);

    for (let sy = 0; sy < TILE_SUBDIV; sy++) {
      const v0 = map(sy, 0, TILE_SUBDIV, -1, 1);
      const v1 = map(sy + 1, 0, TILE_SUBDIV, -1, 1);

      beginShape(TRIANGLE_STRIP);
      for (let sx = 0; sx <= TILE_SUBDIV; sx++) {
        const u = map(sx, 0, TILE_SUBDIV, -1, 1);
        for (let row = 0; row < 2; row++) {
          const v = row === 0 ? v0 : v1;
          const px = u * tileW * 0.48;
          const py = v * tileH * 0.48;
          const pz = (u * u - v * v) * SADDLE_AMP * twist;
          const sweep = (u + v) * 0.25 + cell.sweepOff - t * 0.2;
          fill(sampleGrad(sweep));
          vertex(px, py, pz);
        }
      }
      endShape();
    }
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("frame-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function windowResized() {
  resizeCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
}

function mousePressed() {
  pressX = mouseX;
  pressY = mouseY;
}

function mouseDragged() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    camRotY += (mouseX - pmouseX) * DRAG_ROTATE_SPEED;
    camRotX -= (mouseY - pmouseY) * DRAG_ROTATE_SPEED;
  }
}

function mouseReleased() {
  if (
    dist(pressX, pressY, mouseX, mouseY) < 6 &&
    mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height
  ) {
    paletteIdx = (paletteIdx + 1) % PALETTES.length;
    initPalette();
  }
}
