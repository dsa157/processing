/*
 * Sketch 2-8: Y2K Bug — WFC Beetle Corrupting a Motherboard Tilemap
 * Genuary 2027 - Day 2: Y2K Bug
 * Centered structured motherboard tilemap (capacitors, DIP chips, solder pads)
 * where a flat-vector beetle un-collapses contacted tiles into "Y2K" static.
 * Version: 2026.12.21.13.51.08
 */

const SEED = 208; // Default: 208
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const SHOW_GRID = false; // Default: false
let PALETTE_INDEX = 0; // Default: 0

const GRID_DIM = 9; // Default: 9

// Palettes:
// 0: Motherboard Emerald & Red (Kuler)
// 1: Slate & Cyan Board (Kuler)
// 2: Acid PCB (Kuler)
// 3: Amber Hardware (Kuler)
// 4: Obsidian Vector (Kuler)
// 5: Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#091410", "#00FF66", "#FF2A2A", "#E2E8F0", "#132A20"],
  ["#0D1117", "#00E5FF", "#FF3366", "#F8FAFC", "#1E2631"],
  ["#0B0E0A", "#CCFF00", "#FF0055", "#FFFFFF", "#1D2418"],
  ["#120E08", "#FFB000", "#FF2A2A", "#FFF3D6", "#261E14"],
  ["#0A0A0E", "#38BDF8", "#F43F5E", "#F8FAFC", "#1C1C24"],
  ["#111111", "#FFFFFF", "#888888", "#CCCCCC", "#2A2A2A"],
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

let tileGrid = [];

function setup() {
  const w = Math.min(windowWidth, MAX_WIDTH);
  const h = Math.min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  noiseSeed(SEED);
  textFont("monospace");
  for (let r = 0; r < GRID_DIM; r++) {
    tileGrid[r] = [];
    for (let c = 0; c < GRID_DIM; c++) {
      tileGrid[r][c] = floor(random(4));
    }
  }
}

function drawMotherboardTile(type, x, y, w, h, pal) {
  stroke(pal[1]);
  strokeWeight(1.4);
  noFill();
  if (type === 0) {
    // DIP chip
    rect(x + 8, y + 8, w - 16, h - 16);
    line(x + 4, y + h * 0.3, x + 8, y + h * 0.3);
    line(x + 4, y + h * 0.7, x + 8, y + h * 0.7);
    line(x + w - 8, y + h * 0.3, x + w - 4, y + h * 0.3);
    line(x + w - 8, y + h * 0.7, x + w - 4, y + h * 0.7);
  } else if (type === 1) {
    // Bus corner
    line(x, y + h * 0.5, x + w * 0.5, y + h * 0.5);
    line(x + w * 0.5, y + h * 0.5, x + w * 0.5, y + h);
    ellipse(x + w * 0.5, y + h * 0.5, 8, 8);
  } else if (type === 2) {
    // Capacitor + traces
    ellipse(x + w * 0.5, y + h * 0.5, w * 0.45, h * 0.45);
    line(x + w * 0.5, y, x + w * 0.5, y + h * 0.25);
    line(x + w * 0.5, y + h * 0.75, x + w * 0.5, y + h);
  } else {
    // Parallel bus
    line(x, y + h * 0.33, x + w, y + h * 0.33);
    line(x, y + h * 0.66, x + w, y + h * 0.66);
  }
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  background(INVERT_BG ? pal[3] : pal[0]);

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const cellW = innerW / GRID_DIM;
  const cellH = innerH / GRID_DIM;

  const t = frameCount * 0.04;
  const bx = width * 0.5 + Math.cos(t) * (innerW * 0.2);
  const by = height * 0.5 + Math.sin(t * 1.4) * (innerH * 0.2);

  for (let r = 0; r < GRID_DIM; r++) {
    for (let c = 0; c < GRID_DIM; c++) {
      const x = PADDING + c * cellW;
      const y = PADDING + r * cellH;
      const d = dist(x + cellW * 0.5, y + cellH * 0.5, bx, by);

      if (d < cellW * 1.7) {
        // Corrupted un-collapsed tile with warning stripe & "Y2K"
        if (frameCount % 8 === 0) tileGrid[r][c] = floor(random(4));
        noStroke();
        fill(pal[2]);
        rect(x + 3, y + 3, cellW - 6, cellH - 6);
        fill(pal[0]);
        textAlign(CENTER, CENTER);
        textSize(12);
        text("Y2K", x + cellW * 0.5, y + cellH * 0.5);
      } else {
        drawMotherboardTile(tileGrid[r][c], x, y, cellW, cellH, pal);
      }

      if (SHOW_GRID) {
        noFill();
        stroke(pal[4]);
        strokeWeight(0.75);
        rect(x, y, cellW, cellH);
      }
    }
  }

  // Flat-vector beetle silhouette
  push();
  translate(bx, by);
  rotate(Math.atan2(Math.cos(t * 1.4) * 1.4, -Math.sin(t)) + HALF_PI);
  noStroke();
  fill(pal[3]);
  ellipse(0, 0, 38, 52);
  fill(pal[0]);
  rect(-2, -16, 4, 42);
  stroke(pal[3]);
  strokeWeight(3);
  for (let side of [-1, 1]) {
    line(side * 16, -12, side * 32, -24);
    line(side * 18, 0, side * 34, 4);
    line(side * 16, 14, side * 30, 28);
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-8_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}
