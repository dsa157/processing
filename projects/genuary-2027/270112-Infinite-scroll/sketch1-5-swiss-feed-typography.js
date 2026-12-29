/**
 * Swiss Feed Typography
 * Brainstorm ID: 1-5
 * Version: 2026.12.29.16.15.00
 *
 * Brutalist vertical scroll anchored in Swiss International Typographic Style.
 * An asymmetric 5-column modular grid scrolls smoothly upward while a
 * row-recycling adjacency solver populates incoming rows with quarter-arcs,
 * hairline crosshairs, diagonal slashes, blank negative space, and
 * non-touching oversized 2x2 accent blocks.
 */

// ---------------------------------------------------------------------------
// Global Configuration & Parameters
// ---------------------------------------------------------------------------
let SEED = 20270112; // Default: 20270112
let MAX_WIDTH = 800; // Default: 800
let MAX_HEIGHT = 800; // Default: 800
let MOBILE_WIDTH = 450; // Default: 450
let MOBILE_HEIGHT = 800; // Default: 800
let PADDING = 40; // Default: 40
let INVERT_BG = false; // Default: false

let MAX_FRAMES = 900; // Default: 900 (0 = unlimited)
let SAVE_FRAMES = false; // Default: false
let ANIMATION_SPEED = 30; // Default: 30
let RECORD_VIDEO = false; // Default: false

let SHOW_GRID = false; // Default: false
let PALETTE_INDEX = 0; // Default: 0

// Grid & WFC-lite parameters
let GRID_COLS = 5; // Default: 5
let SCROLL_SPEED = 1.65; // Default: 1.65
let BLANK_PROB = 0.28; // Default: 0.28
let BIG_BLOCK_PROB = 0.22; // Default: 0.22
let HAIRLINE_WEIGHT = 1.4; // Default: 1.4
let BOLD_STROKE_MULT = 0.14; // Default: 0.14

// Asymmetric column weights (sum = 1.0)
const COL_WEIGHTS = [0.22, 0.16, 0.26, 0.16, 0.20];

// Color Palettes: [bg, ink, secondary, accent, gridRule]
const PALETTES = [
  // 1. Josef Müller-Brockmann (Warm White, Black, Swiss Red)
  ["#F4F2ED", "#111111", "#333333", "#D62828", "#D0CCC4"],
  // 2. Bauhaus Primary (Ivory, Charcoal, Cobalt)
  ["#F2EFE9", "#181818", "#4A4A4A", "#1D4E89", "#CFCAC0"],
  // 3. Zurich Ochre (Bone, Espresso, Signal Yellow-Gold)
  ["#F5F1E6", "#1F1B18", "#504740", "#D99B26", "#D4CEC2"],
  // 4. Basel Teal (Paper, Slate, Viridian)
  ["#EEF2F0", "#14201E", "#3E524E", "#1F7A6E", "#C6D0CC"],
  // 5. Inverted Brutalist (Ink Black, Off-White, Vermilion)
  ["#121212", "#F1EFEA", "#B4B1A9", "#E63946", "#2D2D2D"],
  // 6. Grayscale
  ["#EBEBEB", "#141414", "#555555", "#7A7A7A", "#C4C4C4"],
  // 7. Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// Tile types:
// 0 = blank, 1 = solid accent square, 2 = quarter arc, 3 = crosshair,
// 4 = diagonal slash, 5 = half split, 6 = dot matrix, 7 = 2x2 origin, 8 = 2x2 occupied
let gridX = 0;
let gridY = 0;
let gridW = 0;
let gridH = 0;
let colXs = [];
let colWs = [];
let rowH = 96;
let rows = [];
let scrollY = 0;
let rowSeq = 0;

// ---------------------------------------------------------------------------
// Helpers & Responsive Sizing
// ---------------------------------------------------------------------------
function computeCanvasSize() {
  if (localStorage.getItem("cc_mobile_view") === "true") {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  return { w: Math.min(windowWidth, MAX_WIDTH), h: Math.min(windowHeight, MAX_HEIGHT) };
}

function getActiveColors() {
  let pal = PALETTES[PALETTE_INDEX];
  let bgHex = INVERT_BG ? pal[1] : pal[0];
  let inkHex = INVERT_BG ? pal[0] : pal[1];
  let secHex = INVERT_BG ? pal[4] : pal[2];
  let accHex = pal[3];
  let ruleHex = INVERT_BG ? pal[2] : pal[4];
  return { bgHex, inkHex, secHex, accHex, ruleHex };
}

function computeColumns() {
  colXs = [];
  colWs = [];
  let cursor = gridX;
  for (let i = 0; i < GRID_COLS; i++) {
    let w = gridW * COL_WEIGHTS[i];
    colXs.push(cursor);
    colWs.push(w);
    cursor += w;
  }
  rowH = max(72, floor(gridW / GRID_COLS));
}

function canPlaceBigBlock(col, prevRow) {
  if (col < 0 || col >= GRID_COLS - 1) return false;
  if (!prevRow) return true;
  // Constrain oversized 2x2 accent blocks never to touch vertically or diagonally
  let checkStart = max(0, col - 1);
  let checkEnd = min(GRID_COLS - 1, col + 2);
  for (let c = checkStart; c <= checkEnd; c++) {
    let t = prevRow.cells[c].type;
    if (t === 7 || t === 8 || t === 1) return false;
  }
  return true;
}

function generateRow(rowIdx, prevRow) {
  let cells = [];
  for (let c = 0; c < GRID_COLS; c++) {
    cells.push({ type: -1, rot: floor(random(4)), accent: false });
  }

  // Fill any vertical continuations from 2x2 origins in prevRow
  if (prevRow) {
    for (let c = 0; c < GRID_COLS - 1; c++) {
      if (prevRow.cells[c].type === 7) {
        cells[c].type = 8;
        cells[c + 1].type = 8;
      }
    }
  }

  // Attempt to place at most one 2x2 accent block
  if (random() < BIG_BLOCK_PROB) {
    let startCol = floor(random(0, GRID_COLS - 1));
    if (cells[startCol].type === -1 && cells[startCol + 1].type === -1 && canPlaceBigBlock(startCol, prevRow)) {
      cells[startCol].type = 7;
      cells[startCol].rot = floor(random(4));
      cells[startCol].accent = true;
      cells[startCol + 1].type = 8;
    }
  }

  // Resolve remaining cells with adjacency diversity (WFC-lite)
  for (let c = 0; c < GRID_COLS; c++) {
    if (cells[c].type !== -1) continue;

    let leftType = c > 0 ? cells[c - 1].type : -1;
    let upType = prevRow ? prevRow.cells[c].type : -1;

    if (random() < BLANK_PROB && leftType !== 0) {
      cells[c].type = 0;
      continue;
    }

    let candidates = [1, 2, 3, 4, 5, 6];
    let filtered = candidates.filter((t) => t !== leftType && t !== upType);
    let chosen = filtered.length > 0 ? random(filtered) : random(candidates);
    cells[c].type = chosen;
    cells[c].rot = floor(random(4));
    cells[c].accent = chosen === 1 || (chosen === 2 && random() < 0.25);
  }

  return { id: rowIdx, cells: cells };
}

function drawGlyph(cell, x, y, w, h, cols, isBW) {
  let ink = cell.accent ? cols.accHex : cols.inkHex;
  let bwStroke = max(2, min(w, h) * BOLD_STROKE_MULT);

  if (cell.type === 0 || cell.type === 8) return;

  if (cell.type === 7) {
    // Handled as oversized 2x2 module in draw()
    return;
  }

  push();
  translate(x, y);

  if (cell.type === 1) {
    // Solid square block
    noStroke();
    fill(ink);
    rect(0, 0, w, h);
    if (!isBW && cell.accent) {
      fill(cols.bgHex);
      let inset = min(w, h) * 0.22;
      if (cell.rot % 2 === 0) {
        ellipse(w * 0.5, h * 0.5, inset * 1.4, inset * 1.4);
      } else {
        rect(inset, h * 0.5 - 2, w - inset * 2, 4);
      }
    }
  } else if (cell.type === 2) {
    // Swiss quarter-arc
    noStroke();
    fill(ink);
    let r = min(w, h);
    if (cell.rot === 0) arc(0, 0, r * 2, r * 2, 0, HALF_PI, PIE);
    else if (cell.rot === 1) arc(w, 0, r * 2, r * 2, HALF_PI, PI, PIE);
    else if (cell.rot === 2) arc(w, h, r * 2, r * 2, PI, PI + HALF_PI, PIE);
    else arc(0, h, r * 2, r * 2, PI + HALF_PI, TWO_PI, PIE);
  } else if (cell.type === 3) {
    // Hairline crosshair
    stroke(cols.inkHex);
    strokeWeight(HAIRLINE_WEIGHT);
    line(w * 0.5, 0, w * 0.5, h);
    line(0, h * 0.5, w, h * 0.5);
    noFill();
    ellipse(w * 0.5, h * 0.5, min(w, h) * 0.36, min(w, h) * 0.36);
  } else if (cell.type === 4) {
    // Bold diagonal slash
    stroke(cols.inkHex);
    strokeWeight(bwStroke);
    strokeCap(SQUARE);
    if (cell.rot % 2 === 0) {
      line(0, h, w, 0);
    } else {
      line(0, 0, w, h);
    }
  } else if (cell.type === 5) {
    // Half split block
    noStroke();
    fill(ink);
    if (cell.rot === 0) rect(0, 0, w * 0.5, h);
    else if (cell.rot === 1) rect(w * 0.5, 0, w * 0.5, h);
    else if (cell.rot === 2) rect(0, 0, w, h * 0.5);
    else rect(0, h * 0.5, w, h * 0.5);
  } else if (cell.type === 6) {
    // Minimal 3x3 Swiss dot matrix
    noStroke();
    fill(cols.inkHex);
    let ds = min(w, h) * 0.11;
    for (let gy = 1; gy <= 3; gy++) {
      for (let gx = 1; gx <= 3; gx++) {
        ellipse((w * gx) / 4, (h * gy) / 4, ds, ds);
      }
    }
  }
  pop();
}

function drawBigBlock(colIdx, x, y, w, h, rot, cols) {
  noStroke();
  fill(cols.accHex);
  rect(x, y, w, h);

  // Brutalist inner geometric cutout
  fill(cols.bgHex);
  if (rot === 0) {
    let d = min(w, h) * 0.62;
    ellipse(x + w * 0.5, y + h * 0.5, d, d);
  } else if (rot === 1) {
    triangle(x, y + h, x + w, y + h, x + w, y);
  } else if (rot === 2) {
    rect(x + w * 0.22, y + h * 0.22, w * 0.56, h * 0.56);
  } else {
    arc(x + w * 0.5, y + h, w * 0.9, h * 1.1, PI, TWO_PI, PIE);
  }
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);

  gridX = PADDING;
  gridY = PADDING;
  gridW = max(240, width - PADDING * 2);
  gridH = max(240, height - PADDING * 2);
  computeColumns();

  scrollY = 0;
  rowSeq = 0;
  rows = [];

  let total = ceil(gridH / rowH) + 5;
  let prev = null;
  for (let i = 0; i < total; i++) {
    let r = generateRow(rowSeq++, prev);
    rows.push(r);
    prev = r;
  }
}

function onPaletteChange() {
  // Colors apply dynamically in draw()
}

// ---------------------------------------------------------------------------
// p5.js Lifecycle
// ---------------------------------------------------------------------------
function setup() {
  let sz = computeCanvasSize();
  createCanvas(sz.w, sz.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);

  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_RECORD_VIDEO = RECORD_VIDEO;

  if (!window.__CC_MOBILE_LISTENER) {
    window.__CC_MOBILE_LISTENER = true;
    window.addEventListener("mobileviewchange", () => {
      const nsz = computeCanvasSize();
      resizeCanvas(nsz.w, nsz.h);
      initSketch();
    });
  }

  initSketch();
}

function windowResized() {
  const sz = computeCanvasSize();
  resizeCanvas(sz.w, sz.h);
  initSketch();
}

function draw() {
  let cols = getActiveColors();
  let isBW = PALETTE_INDEX === PALETTES.length - 1;
  background(cols.bgHex);

  scrollY += SCROLL_SPEED;
  while (scrollY >= rowH) {
    scrollY -= rowH;
    rows.shift();
    let prev = rows.length > 0 ? rows[rows.length - 1] : null;
    rows.push(generateRow(rowSeq++, prev));
  }

  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(gridX, gridY, gridW, gridH);
  drawingContext.clip();

  fill(cols.bgHex);
  noStroke();
  rect(gridX, gridY, gridW, gridH);

  // Render rows smoothly scrolling upward
  for (let r = 0; r < rows.length; r++) {
    let row = rows[r];
    let ry = gridY + (r - 1) * rowH - scrollY;

    for (let c = 0; c < GRID_COLS; c++) {
      let cell = row.cells[c];
      if (cell.type === 7 && c < GRID_COLS - 1) {
        drawBigBlock(c, colXs[c], ry, colWs[c] + colWs[c + 1], rowH * 2, cell.rot, cols);
      } else {
        drawGlyph(cell, colXs[c], ry, colWs[c], rowH, cols, isBW);
      }
    }

    // Optional hairline Swiss grid
    if (SHOW_GRID) {
      stroke(cols.ruleHex);
      strokeWeight(0.8);
      line(gridX, ry, gridX + gridW, ry);
    }
  }

  if (SHOW_GRID) {
    stroke(cols.ruleHex);
    strokeWeight(0.8);
    for (let c = 1; c < GRID_COLS; c++) {
      line(colXs[c], gridY, colXs[c], gridY + gridH);
    }
  }

  drawingContext.restore();
  pop();

  // Outer poster frame
  noFill();
  stroke(cols.inkHex);
  strokeWeight(1.5);
  rect(gridX, gridY, gridW, gridH);

  // Swiss typographic caption
  noStroke();
  fill(cols.inkHex);
  textFont("monospace");
  textSize(10);
  textAlign(LEFT, BOTTOM);
  text("SWISS FEED TYPOGRAPHY // 1-5", gridX, gridY - 10);
  textAlign(RIGHT, BOTTOM);
  text("ROW " + nf(rowSeq, 4), gridX + gridW, gridY - 10);

  if (SAVE_FRAMES) {
    saveCanvas("frames/" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  if (typeof onPaletteChange === "function") onPaletteChange();
}
