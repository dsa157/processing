/**
 * Sketch 1-13: Truchet Arc Labyrinth
 * Multi-scale Truchet tiling using double-stroked quarter-arcs with
 * embossed depth shadows and subtle paper-grain texture.
 * Version: 2026.12.17.16.56.13
 */

// --- Parameters ---
const SEED = 1113; // Default: 1113
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 0; // Default: 0
const SHOW_GRID = false; // Default: false

const BASE_CELLS = 6; // Default: 6
const SPLIT_CHANCE = 0.48; // Default: 0.48
const TRACK_GAP = 6; // Default: 6

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Ceramic Relief | 1: Cobalt Tile | 2: Terracotta | 3: Jade Circuit | 4: Charcoal Brass | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#EFECE6", "#232325", "#B85D43", "#4F6D7A", "#C9A255"],
  ["#F0F4F8", "#102A43", "#2B6CB0", "#63B3ED", "#ED8936"],
  ["#F5EDE2", "#2C221E", "#C86D51", "#8C9A7A", "#D9A441"],
  ["#121A18", "#E6EFEA", "#3B7A57", "#7FB069", "#E6AA68"],
  ["#1B1B1E", "#EAE6DF", "#D4AF37", "#7D8491", "#C8553D"],
  ["#EDEDED", "#181818", "#505050", "#808080", "#B0B0B0"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let tiles = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  noiseSeed(SEED);
  buildTiles();
}

function buildTiles() {
  tiles = [];
  const side = min(width, height) - PADDING * 2;
  const cell = side / BASE_CELLS;

  function addTile(x, y, s, depth) {
    if (depth < 2 && random() < SPLIT_CHANCE) {
      const h = s * 0.5;
      addTile(x, y, h, depth + 1);
      addTile(x + h, y, h, depth + 1);
      addTile(x, y + h, h, depth + 1);
      addTile(x + h, y + h, h, depth + 1);
    } else {
      tiles.push({
        x,
        y,
        s,
        rot: floor(random(4)) * HALF_PI,
        colIdx: 2 + floor(random(3)),
        phase: random(TWO_PI)
      });
    }
  }

  for (let r = 0; r < BASE_CELLS; r++) {
    for (let c = 0; c < BASE_CELLS; c++) {
      addTile(c * cell, r * cell, cell, 0);
    }
  }
}

function draw() {
  const pal = PALETTES[activePaletteIndex];
  const bg = INVERT_BG ? pal[1] : pal[0];
  const fg = INVERT_BG ? pal[0] : pal[1];
  background(bg);

  const side = min(width, height) - PADDING * 2;
  const ox = (width - side) * 0.5;
  const oy = (height - side) * 0.5;
  const t = (frameCount / ANIMATION_SPEED) * 0.4;

  push();
  translate(ox, oy);

  for (let tl of tiles) {
    if (SHOW_GRID) {
      stroke(fg);
      strokeWeight(0.25);
      noFill();
      rect(tl.x, tl.y, tl.s, tl.s);
    }

    const pulse = sin(t + tl.phase) > 0.92 ? HALF_PI : 0;
    push();
    translate(tl.x + tl.s * 0.5, tl.y + tl.s * 0.5);
    rotate(tl.rot + pulse);
    const h = tl.s * 0.5;

    // Embossed shadow pass
    noFill();
    const sh = color(fg);
    sh.setAlpha(45);
    stroke(sh);
    strokeWeight(2.6);
    arc(-h + 2, -h + 2, tl.s, tl.s, 0, HALF_PI);
    arc(h + 2, h + 2, tl.s, tl.s, PI, PI + HALF_PI);

    // Double-stroked quarter arcs
    stroke(fg);
    strokeWeight(1.5);
    arc(-h, -h, tl.s - TRACK_GAP, tl.s - TRACK_GAP, 0, HALF_PI);
    arc(h, h, tl.s - TRACK_GAP, tl.s - TRACK_GAP, PI, PI + HALF_PI);

    stroke(pal[tl.colIdx]);
    strokeWeight(1.3);
    arc(-h, -h, tl.s + TRACK_GAP, tl.s + TRACK_GAP, 0, HALF_PI);
    arc(h, h, tl.s + TRACK_GAP, tl.s + TRACK_GAP, PI, PI + HALF_PI);
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch1-13-" + nf(frameCount, 4), "png");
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
  randomSeed(SEED);
  buildTiles();
}
