/**
 * Sketch 1-10: Differential-Growth Ribbon Lattice
 * Version: 2026.12.17.15.33.10
 * Description: Grid of closed differential-growth loops extruded into 3D ribbons
 * shaded with sweeping chromatic gradients along their curve parameterization.
 */

// --- PARAMETERS ---
const SEED = 1010; // Default: 1010
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const PALETTE_INDEX = 4; // Default: 4 (0-6)
const SHOW_GRID = false; // Default: false

const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30

const LATTICE_COLS = 5; // Default: 3
const LATTICE_ROWS = 5; // Default: 3
const INITIAL_NODES = 20; // Default: 20
const MAX_NODES = 64; // Default: 64
const RIBBON_DEPTH = 32; // Default: 32
const REPULSION_RAD = 22; // Default: 22
const ROT_SPEED_MIN = 0.25; // Default: 0.25
const ROT_SPEED_MAX = 1.4; // Default: 1.4
const GROWTH_STEPS = 320; // Default: 320
const MORPH_SPEED = 1.1; // Default: 1.1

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

let loops = [];
let activeCols = [];
let bgCol;
let paletteIdx = PALETTE_INDEX;

function setup() {
  const w = min(windowWidth, MAX_WIDTH);
  const h = min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h, WEBGL);
  randomSeed(SEED);
  noiseSeed(SEED);
  initPalette();
  initLoops();
}

function initPalette() {
  const pal = PALETTES[paletteIdx % PALETTES.length];
  activeCols = pal.slice(1).map((hx) => color(hx));
  bgCol = color(pal[0]);
  if (INVERT_BG) {
    bgCol = color(255 - red(bgCol), 255 - green(bgCol), 255 - blue(bgCol));
  }
}

function randSignedSpeed() {
  const dir = random() < 0.5 ? -1 : 1;
  return dir * random(ROT_SPEED_MIN, ROT_SPEED_MAX);
}

function initLoops() {
  loops = [];
  const span = min(width, height) - PADDING * 2;
  const cellW = span / LATTICE_COLS;
  const cellH = span / LATTICE_ROWS;
  const r = min(cellW, cellH) * 0.22;

  for (let gy = 0; gy < LATTICE_ROWS; gy++) {
    for (let gx = 0; gx < LATTICE_COLS; gx++) {
      const cx = (gx + 0.5) * cellW - span * 0.5;
      const cy = (gy + 0.5) * cellH - span * 0.5;
      const nodes = [];
      for (let i = 0; i < INITIAL_NODES; i++) {
        const a = (i / INITIAL_NODES) * TWO_PI;
        nodes.push({
          x: cos(a) * r + random(-3, 3),
          y: sin(a) * r + random(-3, 3),
          cx: 0,
          cy: 0,
          maxR: min(cellW, cellH) * 0.42
        });
      }
      for (let s = 0; s < GROWTH_STEPS; s++) {
        stepLoop(nodes, s);
      }
      loops.push({
        cx,
        cy,
        baseR: r,
        morphPhase: random(TWO_PI),
        rotX0: random(TWO_PI),
        rotY0: random(TWO_PI),
        rotZ0: random(TWO_PI),
        speedX: randSignedSpeed(),
        speedY: randSignedSpeed(),
        speedZ: randSignedSpeed(),
        nodes
      });
    }
  }
}

function stepLoop(nodes, stepIdx) {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    let fx = 0, fy = 0;
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const o = nodes[j];
      const dx = n.x - o.x;
      const dy = n.y - o.y;
      const d = sqrt(dx * dx + dy * dy) + 0.001;
      if (d < REPULSION_RAD) {
        const pushF = (REPULSION_RAD - d) / REPULSION_RAD;
        fx += (dx / d) * pushF * 0.65;
        fy += (dy / d) * pushF * 0.65;
      }
    }
    const prev = nodes[(i - 1 + nodes.length) % nodes.length];
    const next = nodes[(i + 1) % nodes.length];
    fx += ((prev.x + next.x) * 0.5 - n.x) * 0.22;
    fy += ((prev.y + next.y) * 0.5 - n.y) * 0.22;

    n.x += fx;
    n.y += fy;

    const dc = dist(n.x, n.y, n.cx, n.cy);
    if (dc > n.maxR) {
      n.x = n.cx + ((n.x - n.cx) / dc) * n.maxR;
      n.y = n.cy + ((n.y - n.cy) / dc) * n.maxR;
    }
  }

  if (nodes.length < MAX_NODES && stepIdx % 6 === 0) {
    let bestIdx = 0;
    let bestD = 0;
    for (let i = 0; i < nodes.length; i++) {
      const n1 = nodes[i];
      const n2 = nodes[(i + 1) % nodes.length];
      const d = dist(n1.x, n1.y, n2.x, n2.y);
      if (d > bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    const a = nodes[bestIdx];
    const b = nodes[(bestIdx + 1) % nodes.length];
    nodes.splice(bestIdx + 1, 0, {
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      cx: a.cx,
      cy: a.cy,
      maxR: a.maxR
    });
  }
}

function sampleGrad(t) {
  const w = ((t % 1) + 1) % 1;
  const sc = w * activeCols.length;
  const i = floor(sc) % activeCols.length;
  const nextI = (i + 1) % activeCols.length;
  return lerpColor(activeCols[i], activeCols[nextI], sc - floor(sc));
}

function draw() {
  background(bgCol);
  noLights();

  const t = (frameCount / ANIMATION_SPEED) * 0.25;

  if (SHOW_GRID) {
    stroke(255, 45);
    strokeWeight(1);
  } else {
    noStroke();
  }

  for (let lIdx = 0; lIdx < loops.length; lIdx++) {
    const cell = loops[lIdx];
    const nodes = cell.nodes;
    const morph = 0.5 - 0.5 * cos(t * MORPH_SPEED + cell.morphPhase);

    push();
    translate(cell.cx, cell.cy, 0);
    rotateX(cell.rotX0 + t * cell.speedX);
    rotateY(cell.rotY0 + t * cell.speedY);
    rotateZ(cell.rotZ0 + t * cell.speedZ);

    beginShape(TRIANGLE_STRIP);
    for (let i = 0; i <= nodes.length; i++) {
      const idx = i % nodes.length;
      const n = nodes[idx];
      const u = i / nodes.length;
      const a = u * TWO_PI;
      const vx = lerp(cos(a) * cell.baseR, n.x, morph);
      const vy = lerp(sin(a) * cell.baseR, n.y, morph);
      const sweep = u * 2.0 + lIdx * 0.14 - t;
      fill(sampleGrad(sweep));
      vertex(vx, vy, -RIBBON_DEPTH * 0.5);
      fill(sampleGrad(sweep + 0.35));
      vertex(vx, vy, RIBBON_DEPTH * 0.5);
    }
    endShape();
    pop();
  }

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
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    paletteIdx = (paletteIdx + 1) % PALETTES.length;
    initPalette();
  }
}
