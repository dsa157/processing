/**
 * Sketch 2-17: Verlet Chain Curtains
 * Verlet-integrated bead chains with heavy teardrop weights swaying
 * under cyclic wind impulses.
 * Version: 2026.12.17.18.10.17
 */

// --- Parameters ---
const SEED = 217; // Default: 217
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0

const CHAIN_COUNT = 12; // Default: 12
const LINKS_PER_CHAIN = 14; // Default: 14
const LINK_LEN = 24; // Default: 24

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Ink & Lead | 1: Indigo Bead | 2: Terracotta | 3: Sage | 4: Nocturne | 5: Grayscale | 6: Pure B&W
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
let chains = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  initChains();
}

function initChains() {
  chains = [];
  const innerW = width - PADDING * 2;
  for (let c = 0; c < CHAIN_COUNT; c++) {
    const ax = ((c + 0.5) / CHAIN_COUNT) * innerW;
    const nodes = [];
    for (let l = 0; l < LINKS_PER_CHAIN; l++) {
      nodes.push({ x: ax, y: l * LINK_LEN, px: ax, py: l * LINK_LEN });
    }
    chains.push({ nodes, colIdx: 2 + (c % 3), phase: c * 0.45 });
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const innerW = width - PADDING * 2;
  const t = (frameCount / ANIMATION_SPEED) * 1.1;

  push();
  translate(PADDING, PADDING + 20);

  // Notched mounting beam
  stroke(fg);
  strokeWeight(2.0);
  line(0, 0, innerW, 0);

  for (let ch of chains) {
    const wind = sin(t + ch.phase) * 0.16;
    const nodes = ch.nodes;

    for (let i = 1; i < nodes.length; i++) {
      const n = nodes[i];
      const vx = (n.x - n.px) * 0.96;
      const vy = (n.y - n.py) * 0.96;
      n.px = n.x;
      n.py = n.y;
      n.x += vx + wind;
      n.y += vy + 0.45;
    }

    // Distance constraints
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = max(sqrt(dx * dx + dy * dy), 0.01);
        const diff = (d - LINK_LEN) / d;
        if (i === 0) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.5;
          a.y += dy * diff * 0.5;
          b.x -= dx * diff * 0.5;
          b.y -= dy * diff * 0.5;
        }
      }
    }

    // Draw links & beads
    stroke(fg);
    strokeWeight(1.1);
    for (let i = 0; i < nodes.length - 1; i++) {
      line(nodes[i].x, nodes[i].y, nodes[i + 1].x, nodes[i + 1].y);
    }
    fill(bg);
    for (let i = 1; i < nodes.length - 1; i++) {
      circle(nodes[i].x, nodes[i].y, 5);
    }
    // Lead-weight bob
    const last = nodes[nodes.length - 1];
    fill(pal[ch.colIdx]);
    circle(last.x, last.y, 14);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-17-" + nf(frameCount, 4), "png");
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
  initChains();
}
