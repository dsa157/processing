/**
 * Sketch 2-11: Planar Dual Gear Train
 * Irregular rectangular subdivision converted via planar graph dual into
 * interlocking clockwork friction wheels rendered like an etched brass print.
 * Version: 2026.12.17.18.10.11
 */

// --- Parameters ---
const SEED = 211; // Default: 211
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const PALETTE_INDEX = 1; // Default: 1
const SHOW_GRID = false; // Default: false

const SPLIT_STEPS = 14; // Default: 14

// 7 Palettes: 5 Adobe Kuler-inspired + 1 Grayscale + 1 Pure B&W
// 0: Etched Brass | 1: Warm Clockwork | 2: Indigo Print | 3: Obsidian Gold | 4: Sage | 5: Grayscale | 6: Pure B&W
const PALETTES = [
  ["#F4EFE6", "#1C1B19", "#C89B3C", "#B85D3B", "#3A5A6B"],
  ["#FAF0E6", "#261E19", "#D4A373", "#A44A3F", "#52796F"],
  ["#EFF3F6", "#14213D", "#4A6FA5", "#FCA311", "#D94E34"],
  ["#15161A", "#EDEAE4", "#D4AF37", "#5C80BC", "#C84B31"],
  ["#F0F4EF", "#1E261F", "#4A7C59", "#8FC0A9", "#C86D51"],
  ["#F0F0F0", "#181818", "#505050", "#828282", "#B5B5B5"],
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

let activePaletteIndex = PALETTE_INDEX;
let rooms = [];
let edges = [];

function setup() {
  const cnv = createCanvas(min(windowWidth, MAX_WIDTH), min(windowHeight, MAX_HEIGHT));
  if (document.getElementById("canvas-container")) cnv.parent("canvas-container");
  randomSeed(SEED);
  buildDualGears();
}

function buildDualGears() {
  const side = min(width, height) - PADDING * 2;
  rooms = [{ x: 0, y: 0, w: side, h: side }];

  for (let s = 0; s < SPLIT_STEPS; s++) {
    const idx = floor(random(rooms.length));
    const rm = rooms[idx];
    if (rm.w > 90 && rm.w >= rm.h) {
      const cut = rm.w * random(0.38, 0.62);
      rooms.splice(idx, 1, { x: rm.x, y: rm.y, w: cut, h: rm.h }, { x: rm.x + cut, y: rm.y, w: rm.w - cut, h: rm.h });
    } else if (rm.h > 90) {
      const cut = rm.h * random(0.38, 0.62);
      rooms.splice(idx, 1, { x: rm.x, y: rm.y, w: rm.w, h: cut }, { x: rm.x, y: rm.y + cut, w: rm.w, h: rm.h - cut });
    }
  }

  // Assign gear radius & BFS rotation direction
  for (let i = 0; i < rooms.length; i++) {
    const rm = rooms[i];
    rm.cx = rm.x + rm.w * 0.5;
    rm.cy = rm.y + rm.h * 0.5;
    rm.r = min(rm.w, rm.h) * 0.42;
    rm.dir = i % 2 === 0 ? 1 : -1;
    rm.colIdx = 2 + (i % 3);
  }

  edges = [];
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      const a = rooms[i];
      const b = rooms[j];
      const touchX = abs(a.x + a.w - b.x) < 2 || abs(b.x + b.w - a.x) < 2;
      const overlapY = min(a.y + a.h, b.y + b.h) - max(a.y, b.y) > 10;
      const touchY = abs(a.y + a.h - b.y) < 2 || abs(b.y + b.h - a.y) < 2;
      const overlapX = min(a.x + a.w, b.x + b.w) - max(a.x, b.x) > 10;
      if ((touchX && overlapY) || (touchY && overlapX)) {
        edges.push([i, j]);
      }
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
  const t = (frameCount / ANIMATION_SPEED) * 0.8;

  push();
  translate(ox, oy);

  if (SHOW_GRID) {
    noFill();
    stroke(fg);
    strokeWeight(0.4);
    for (let rm of rooms) rect(rm.x, rm.y, rm.w, rm.h);
  }

  // Dual graph axle connections
  stroke(fg);
  strokeWeight(0.7);
  for (let [i, j] of edges) {
    line(rooms[i].cx, rooms[i].cy, rooms[j].cx, rooms[j].cy);
  }

  // Clockwork wheels
  for (let rm of rooms) {
    push();
    translate(rm.cx, rm.cy);
    rotate((t * rm.dir * 30) / max(rm.r, 15));

    const c = color(pal[rm.colIdx]);
    c.setAlpha(60);
    fill(c);
    stroke(fg);
    strokeWeight(1.2);
    circle(0, 0, rm.r * 2);

    const teeth = max(8, floor(rm.r * 0.35));
    for (let k = 0; k < teeth; k++) {
      const a = (k / teeth) * TWO_PI;
      line(cos(a) * rm.r * 0.3, sin(a) * rm.r * 0.3, cos(a) * rm.r, sin(a) * rm.r);
    }
    fill(bg);
    circle(0, 0, rm.r * 0.3);
    pop();
  }
  pop();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-11-" + nf(frameCount, 4), "png");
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
  buildDualGears();
}
