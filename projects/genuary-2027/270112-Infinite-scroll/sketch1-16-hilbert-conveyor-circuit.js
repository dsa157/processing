/**
 * Hilbert Conveyor Circuit
 * Brainstorm ID: 1-16
 * Macro vertical scroll echoing 1970s plotter drawings and PCB trace routing.
 * Seamless modular square tiles containing rotated Hilbert space-filling curves
 * (orders 1-3) scroll continuously downward, connecting across boundaries with
 * softly pulsing electrical signal line weights.
 * Version: 2026.12.29.16.15.00
 */

// --- Determinism ---
let SEED = 1016; // Default: 1016

// --- Canvas & Layout ---
let MAX_WIDTH = 800; // Default: 800
let MAX_HEIGHT = 800; // Default: 800
let MOBILE_WIDTH = 450; // Default: 450
let MOBILE_HEIGHT = 800; // Default: 800
let PADDING = 40; // Default: 40
let INVERT_BG = false; // Default: false
let SHOW_GRID = false; // Default: false

// --- Animation & Export ---
let MAX_FRAMES = 900; // Default: 900 (0 = unlimited)
let SAVE_FRAMES = false; // Default: false
let ANIMATION_SPEED = 30; // Default: 30
let RECORD_VIDEO = false; // Default: false

// --- Color Palettes (5 Kuler-inspired, 1 Grayscale, 1 Pure B&W) ---
let PALETTE_INDEX = 0; // Default: 0
let PALETTES = [
  // PCB Emerald Gold
  ["#10211B", "#D9C382", "#35A377", "#F2EFE6", "#1C3B30"],
  // Plotter Parchment
  ["#F4EFE4", "#1B2430", "#C84B31", "#2D6A73", "#D8D0C0"],
  // Blueprint Trace
  ["#13293D", "#E8F1F2", "#4BA3C3", "#F0A202", "#1B3B58"],
  // Copper Terracotta
  ["#F2E9DF", "#2B1E1A", "#B85C38", "#4A6D6C", "#D9CFC3"],
  // Graphite Studio
  ["#ECEEE9", "#1E2226", "#5E7C6A", "#B85D43", "#CFD4CE"],
  // Grayscale
  ["#1A1A1A", "#EAEAEA", "#9E9E9E", "#FFFFFF", "#333333"],
  // Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#FFFFFF"]
];

// --- Sketch Parameters ---
let SCROLL_SPEED = 1.25; // Default: 1.25
let TILE_COLS = 5; // Default: 5
let MIN_STROKE_WEIGHT = 1.1; // Default: 1.1
let MAX_STROKE_WEIGHT = 3.4; // Default: 3.4
let PULSE_SPEED = 0.09; // Default: 0.09
let PULSE_FREQ = 0.34; // Default: 0.34
let NODE_DOT_RADIUS = 2.6; // Default: 2.6
let ORDER_1_PROB = 0.25; // Default: 0.25
let ORDER_2_PROB = 0.50; // Default: 0.50
let TILE_INSET_RATIO = 0.08; // Default: 0.08
let ZERO_VAL = 0; // Default: 0
let ONE_VAL = 1; // Default: 1
let TWO_VAL = 2; // Default: 2
let HALF_VAL = 0.5; // Default: 0.5
let BW_INDEX = 6; // Default: 6

// --- Runtime State ---
let hilbertCache = {};
let rows = [];
let tileSize = 120;
let rowCount = 8;
let scrollYOffset = 0;
let rowSeq = 0;

function computeCanvasSize() {
  let isMobile = false;
  try {
    isMobile = localStorage.getItem("cc_mobile_view") === "true";
  } catch (err) {
    isMobile = false;
  }
  if (isMobile) {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  return { w: Math.min(windowWidth, MAX_WIDTH), h: Math.min(windowHeight, MAX_HEIGHT) };
}

function setup() {
  let sz = computeCanvasSize();
  createCanvas(sz.w, sz.h);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_RECORD_VIDEO = RECORD_VIDEO;

  if (!window.__CC_MOBILE_LISTENER) {
    window.__CC_MOBILE_LISTENER = true;
    window.addEventListener("mobileviewchange", function () {
      let nextSz = computeCanvasSize();
      resizeCanvas(nextSz.w, nextSz.h);
      initSketch();
    });
  }

  initSketch();
}

function windowResized() {
  let sz = computeCanvasSize();
  resizeCanvas(sz.w, sz.h);
  initSketch();
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  if (typeof onPaletteChange === "function") onPaletteChange();
}

function getActivePalette() {
  let pal = PALETTES[PALETTE_INDEX];
  return {
    bg: INVERT_BG ? pal[1] : pal[0],
    trace: INVERT_BG ? pal[0] : pal[1],
    accent: pal[2],
    signal: pal[3],
    grid: pal[4]
  };
}

function hilbertPoint(index, order) {
  let basePts = [
    { x: 0, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 1, y: 0 }
  ];
  let idx = index & 3;
  let pt = { x: basePts[idx].x, y: basePts[idx].y };

  for (let s = 1; s < order; s++) {
    index = index >>> 2;
    idx = index & 3;
    let len = 1 << s;
    if (idx === 0) {
      let tmp = pt.x;
      pt.x = pt.y;
      pt.y = tmp;
    } else if (idx === 1) {
      pt.y += len;
    } else if (idx === 2) {
      pt.x += len;
      pt.y += len;
    } else if (idx === 3) {
      let tmp2 = len - 1 - pt.x;
      pt.x = len - 1 - pt.y;
      pt.y = tmp2;
      pt.x += len;
    }
  }
  return pt;
}

function buildHilbertCache(order) {
  let side = 1 << order;
  let total = side * side;
  let pts = [];
  for (let i = ZERO_VAL; i < total; i++) {
    let p = hilbertPoint(i, order);
    pts.push({
      nx: (p.x + HALF_VAL) / side,
      ny: (p.y + HALF_VAL) / side
    });
  }
  return pts;
}

function createTileRow(seqId) {
  let tiles = [];
  for (let c = ZERO_VAL; c < TILE_COLS; c++) {
    let r = random();
    let order = 3;
    if (r < ORDER_1_PROB) {
      order = 1;
    } else if (r < ORDER_1_PROB + ORDER_2_PROB) {
      order = 2;
    }
    tiles.push({
      order: order,
      rot: floor(random(4)) * HALF_PI,
      useAccent: random() < 0.34,
      phase: random(TWO_PI) + seqId * 0.4 + c * 0.7
    });
  }
  return {
    id: seqId,
    tiles: tiles
  };
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);

  hilbertCache[1] = buildHilbertCache(1);
  hilbertCache[2] = buildHilbertCache(2);
  hilbertCache[3] = buildHilbertCache(3);

  let innerW = max(180, width - PADDING * TWO_VAL);
  tileSize = innerW / TILE_COLS;
  rowCount = ceil((height - PADDING * TWO_VAL) / tileSize) + 3;

  rows = [];
  rowSeq = ZERO_VAL;
  scrollYOffset = ZERO_VAL;
  for (let r = ZERO_VAL; r < rowCount; r++) {
    rows.push(createTileRow(rowSeq));
    rowSeq++;
  }
}

function drawTile(tile, cx, cy, size, pal, bwMode) {
  let pts = hilbertCache[tile.order];
  let inset = size * TILE_INSET_RATIO;
  let drawSpan = size - inset * TWO_VAL;
  let halfSpan = drawSpan * HALF_VAL;

  push();
  translate(cx, cy);

  if (SHOW_GRID) {
    noFill();
    stroke(pal.grid);
    strokeWeight(0.8);
    rect(-size * HALF_VAL, -size * HALF_VAL, size, size);
  }

  rotate(tile.rot);

  let baseHex = tile.useAccent && !bwMode ? pal.accent : pal.trace;
  noFill();
  strokeCap(ROUND);
  strokeJoin(ROUND);

  // Continuous Hilbert path with pulsing electrical signal weight
  for (let i = ZERO_VAL; i < pts.length - ONE_VAL; i++) {
    let p1 = pts[i];
    let p2 = pts[i + ONE_VAL];
    let x1 = -halfSpan + p1.nx * drawSpan;
    let y1 = -halfSpan + p1.ny * drawSpan;
    let x2 = -halfSpan + p2.nx * drawSpan;
    let y2 = -halfSpan + p2.ny * drawSpan;

    let pulse = (sin(i * PULSE_FREQ - frameCount * PULSE_SPEED + tile.phase) + ONE_VAL) * HALF_VAL;
    let sw = lerp(MIN_STROKE_WEIGHT, MAX_STROKE_WEIGHT, pow(pulse, 2.2));
    strokeWeight(sw);

    if (pulse > 0.86 && !bwMode) {
      stroke(pal.signal);
    } else {
      stroke(baseHex);
    }
    line(x1, y1, x2, y2);
  }

  // Entry & exit connector stubs to link adjacent tiles visually
  let pFirst = pts[ZERO_VAL];
  let pLast = pts[pts.length - ONE_VAL];
  let fx = -halfSpan + pFirst.nx * drawSpan;
  let fy = -halfSpan + pFirst.ny * drawSpan;
  let lx = -halfSpan + pLast.nx * drawSpan;
  let ly = -halfSpan + pLast.ny * drawSpan;

  stroke(baseHex);
  strokeWeight(MIN_STROKE_WEIGHT * 1.15);
  line(fx, fy, fx, -size * HALF_VAL);
  line(lx, ly, lx, -size * HALF_VAL);

  // PCB via pads at entry/exit ports
  noStroke();
  fill(bwMode ? pal.trace : pal.signal);
  ellipse(fx, -size * HALF_VAL + inset * 0.35, NODE_DOT_RADIUS * TWO_VAL, NODE_DOT_RADIUS * TWO_VAL);
  ellipse(lx, -size * HALF_VAL + inset * 0.35, NODE_DOT_RADIUS * TWO_VAL, NODE_DOT_RADIUS * TWO_VAL);

  pop();
}

function draw() {
  let pal = getActivePalette();
  let bwMode = PALETTE_INDEX === BW_INDEX;
  background(pal.bg);

  // Scroll downward seamlessly
  scrollYOffset += SCROLL_SPEED;
  if (scrollYOffset >= tileSize) {
    scrollYOffset -= tileSize;
    rows.pop();
    rows.unshift(createTileRow(rowSeq));
    rowSeq++;
  }

  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(PADDING, PADDING, width - PADDING * TWO_VAL, height - PADDING * TWO_VAL);
  drawingContext.clip();

  for (let r = ZERO_VAL; r < rows.length; r++) {
    let row = rows[r];
    let ry = PADDING + (r - ONE_VAL) * tileSize + scrollYOffset + tileSize * HALF_VAL;
    if (ry < PADDING - tileSize || ry > height - PADDING + tileSize) continue;

    for (let c = ZERO_VAL; c < TILE_COLS; c++) {
      let rx = PADDING + c * tileSize + tileSize * HALF_VAL;
      drawTile(row.tiles[c], rx, ry, tileSize, pal, bwMode);
    }
  }

  drawingContext.restore();

  // Outer museum frame
  noFill();
  stroke(pal.trace);
  strokeWeight(ONE_VAL);
  rect(PADDING, PADDING, width - PADDING * TWO_VAL, height - PADDING * TWO_VAL);

  if (SAVE_FRAMES) {
    saveCanvas("frames/" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > ZERO_VAL && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}
