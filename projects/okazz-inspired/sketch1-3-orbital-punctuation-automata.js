/**
 * Sketch 1-3: Orbital Punctuation Automata
 * Gravitational masses attract and repel each other, surrounded by emergent
 * rings of micro-ticks and satellite particles.
 * Version: 2026.12.17.16.56.03
 */

// --- Parameters ---
const SEED = 77; // Default: 77
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 2; // Default: 2

const NODE_COUNT = 16; // Default: 16
const GRAVITY_CONST = 18; // Default: 18
const REPULSE_DIST = 95; // Default: 95
const DAMPING = 0.96; // Default: 0.96
const TICKS_PER_RING = 18; // Default: 18

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Celestial Ivory | 1: Observatory Night | 2: Warm Copper | 3: Sage & Plum | 4: Solar Flare | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F7F4EF", "#1C1D21", "#D1603D", "#3F6C51", "#2B4570"],
  ["#12151C", "#E6E8EC", "#5C80BC", "#E09F3E", "#9E2A2B"],
  ["#F4ECE4", "#261C15", "#B85D3B", "#52796F", "#84A98C"],
  ["#EFF1ED", "#242038", "#725AC1", "#8D86C9", "#CAC4CE"],
  ["#16161A", "#FFFFFE", "#7F5AF0", "#2CB67D", "#FF8906"],
  ["#EDEDED", "#161616", "#555555", "#888888", "#BBBBBB"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let nodes = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  initNodes();
}

function initNodes() {
  nodes = [];
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  for (let i = 0; i < NODE_COUNT; i++) {
    nodes.push({
      x: random(innerW * 0.15, innerW * 0.85),
      y: random(innerH * 0.15, innerH * 0.85),
      vx: random(-0.8, 0.8),
      vy: random(-0.8, 0.8),
      mass: random(10, 26),
      colIdx: 2 + (i % 3),
      spin: random(-0.02, 0.02),
      angle: random(TWO_PI)
    });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const dt = 30 / max(ANIMATION_SPEED, 1);

  // Update N-body forces
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    // Gentle center pull
    a.vx += (innerW * 0.5 - a.x) * 0.00025 * dt;
    a.vy += (innerH * 0.5 - a.y) * 0.00025 * dt;

    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = max(sqrt(dx * dx + dy * dy), 18);
      const ux = dx / d;
      const uy = dy / d;

      const force = d < REPULSE_DIST ? -GRAVITY_CONST / (d * 0.4) : (GRAVITY_CONST * 0.05) / d;
      a.vx += ux * force * dt;
      a.vy += uy * force * dt;
      b.vx -= ux * force * dt;
      b.vy -= uy * force * dt;
    }

    a.vx *= DAMPING;
    a.vy *= DAMPING;
    a.x = constrain(a.x + a.vx * dt, 24, innerW - 24);
    a.y = constrain(a.y + a.vy * dt, 24, innerH - 24);
    a.angle += (a.spin + mag(a.vx, a.vy) * 0.015) * dt;
  }

  push();
  translate(PADDING, PADDING);

  // Draw faint orbital bridges & micro-ticks
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const speed = mag(n.vx, n.vy);
    const ringR = n.mass * 1.9 + speed * 8;

    // Core mass
    noStroke();
    fill(pal[n.colIdx]);
    circle(n.x, n.y, n.mass);

    // Inner hairline orbit
    noFill();
    stroke(fg);
    strokeWeight(0.6);
    circle(n.x, n.y, ringR * 2);

    // Emergent micro-ticks & satellite dots
    const tickCount = TICKS_PER_RING + floor(speed * 6);
    for (let k = 0; k < tickCount; k++) {
      const theta = n.angle + (k / tickCount) * TWO_PI;
      const r1 = ringR + 3;
      const r2 = ringR + (k % 3 === 0 ? 9 : 5);
      stroke(fg);
      strokeWeight(k % 3 === 0 ? 1.2 : 0.7);
      line(n.x + cos(theta) * r1, n.y + sin(theta) * r1, n.x + cos(theta) * r2, n.y + sin(theta) * r2);

      if (k % 6 === 0) {
        fill(pal[n.colIdx]);
        noStroke();
        circle(n.x + cos(theta) * (r2 + 4), n.y + sin(theta) * (r2 + 4), 3);
      }
    }
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-3-" + nf(frameCount, 4), "png");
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
  initNodes();
}
