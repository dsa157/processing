/**
 * Sketch 1-4: Click-Interval Wave Function Collapse
 * Genuary 2027, Day 13: Human Powered Randomness
 * Prompt: "Genuary 2027 Day 13: Human Powered Randomness — tile solver collapsed by click timing."
 *
 * Concept:
 *   An asymmetric modular grid driven by a Wave Function Collapse (WFC) constraint
 *   solver whose lowest-entropy tie-breaks and tile selections are decided strictly
 *   by the least-significant bits of the user's click intervals. The tile vocabulary
 *   is grounded in Islamic geometric tiling rendered with stark brutalist flat shape
 *   fills and zero gradients. Every click snaps a cluster of pending cells into place
 *   and propagates adjacency constraints across the canvas.
 *
 * Controls:
 *   - Move mouse    : Enter a cell to change a random number of adjacent cells
 *   - Click canvas  : Inject click-interval timing bits & collapse a tile cluster
 *   - 'c'           : Cycle color palette
 *   - 'g'           : Toggle pending cell constraint grid
 *   - 'i'           : Invert background polarity
 *   - 'r'           : Reset & re-seed WFC grid
 *
 * Version: 2026.12.30.12.45.55
 */

// --- Global Configuration & Parameters ---
const SEED = 270113;              // default: 270113
let MAX_WIDTH = 800;              // default: 800
let MAX_HEIGHT = 800;             // default: 800
let PADDING = 40;                 // default: 40
let INVERT_BG = false;            // default: false
let MAX_FRAMES = 900;             // default: 900
let SAVE_FRAMES = false;          // default: false
let ANIMATION_SPEED = 30;         // default: 30
let RECORD_VIDEO = false;         // default: false
let PALETTE_INDEX = 0;            // default: 0
let SHOW_GRID = false;            // default: false

// --- Sketch-Specific Parameters ---
const GRID_COLS = 9;              // default: 9
const GRID_ROWS = 9;              // default: 9
const INITIAL_COLLAPSE_RATIO = 0.62; // default: 0.62
const COLLAPSE_PER_CLICK = 6;     // default: 6
const HOVER_MUTATE_MIN = 2;       // default: 2  (min adjacent cells changed on mouse enter)
const HOVER_MUTATE_MAX = 6;       // default: 6  (max adjacent cells changed on mouse enter)
const STROKE_DIVIDER = 1.4;       // default: 1.4
const ASYMMETRIC_WARP = 0.16;     // default: 0.16
const PULSE_DECAY = 0.86;         // default: 0.86

// --- Palettes (7 total: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W) ---
const PALETTES = [
  // 0: Moorish Zellige (Sandstone, Lapis, Terracotta, Teal)
  ["#EFE9DD", "#1D3557", "#B84A39", "#2A7B76", "#D4A359"],
  // 1: Alhambra Ochre & Slate
  ["#F2ECE1", "#263238", "#C1772E", "#455A64", "#8D4334"],
  // 2: Brutalist Bazaar
  ["#EDE8DF", "#1F1F24", "#C84B31", "#2D4263", "#88A096"],
  // 3: Indigo Courtyard
  ["#ECEEF2", "#14213D", "#2E5077", "#6B9080", "#E07A5F"],
  // 4: Desert Geometry
  ["#F4EDE2", "#2B211E", "#9C523B", "#52796F", "#C89B58"],
  // 5: Grayscale
  ["#EAEAEA", "#1C1C1C", "#525252", "#888888", "#BEBEBE"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// --- Tile Vocabulary (Islamic geometric socket compatibility: [N, E, S, W]) ---
// Socket 0 = plain edge, Socket 1 = centered band/rib
const TILES = [
  { id: 0, name: "void",      s: [0, 0, 0, 0] },
  { id: 1, name: "star8",     s: [1, 1, 1, 1] },
  { id: 2, name: "cross",     s: [1, 1, 1, 1] },
  { id: 3, name: "barH",      s: [0, 1, 0, 1] },
  { id: 4, name: "barV",      s: [1, 0, 1, 0] },
  { id: 5, name: "cornerNE",  s: [1, 1, 0, 0] },
  { id: 6, name: "cornerES",  s: [0, 1, 1, 0] },
  { id: 7, name: "cornerSW",  s: [0, 0, 1, 1] },
  { id: 8, name: "cornerWN",  s: [1, 0, 0, 1] },
  { id: 9, name: "teeN",      s: [1, 1, 0, 1] },
  { id: 10, name: "teeS",     s: [0, 1, 1, 1] },
  { id: 11, name: "diamond",  s: [1, 1, 1, 1] }
];

// --- Runtime State ---
let isMobileView = false;
let cells = [];
let colBounds = [];
let rowBounds = [];
let lastClickMs = 0;
let clickBitPool = 0;
let snapPulses = [];
let lastHoverCellIdx = -1;
let lastHoverMs = 0;

function getPalette() {
  const idx = ((PALETTE_INDEX % PALETTES.length) + PALETTES.length) % PALETTES.length;
  return PALETTES[idx];
}

function getBgHex() {
  const pal = getPalette();
  return INVERT_BG ? pal[1] : pal[0];
}

function getTileHex(slot) {
  const pal = getPalette();
  if (PALETTE_INDEX === 6) return INVERT_BG ? pal[0] : pal[1];
  return pal[1 + (slot % (pal.length - 1))];
}

function isMobileActive() {
  try {
    return localStorage.getItem("cc_mobile_view") === "true";
  } catch (e) {
    return false;
  }
}

function computeCanvasDims() {
  isMobileView = isMobileActive();
  if (isMobileView) {
    return { w: 450, h: 800 };
  }
  return {
    w: Math.min(windowWidth, MAX_WIDTH),
    h: Math.min(windowHeight, MAX_HEIGHT)
  };
}

function buildGridGeometry() {
  const iw = width - PADDING * 2;
  const ih = height - PADDING * 2;
  colBounds = [];
  rowBounds = [];

  let colWeights = [];
  let cSum = 0;
  for (let c = 0; c < GRID_COLS; c++) {
    const w = 1.0 + Math.sin(c * 0.9 + 0.4) * ASYMMETRIC_WARP;
    colWeights.push(w);
    cSum += w;
  }
  let cx = PADDING;
  for (let c = 0; c < GRID_COLS; c++) {
    const cw = (colWeights[c] / cSum) * iw;
    colBounds.push({ pos: cx, size: cw });
    cx += cw;
  }

  let rowWeights = [];
  let rSum = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    const h = 1.0 + Math.cos(r * 0.85 + 0.7) * ASYMMETRIC_WARP;
    rowWeights.push(h);
    rSum += h;
  }
  let ry = PADDING;
  for (let r = 0; r < GRID_ROWS; r++) {
    const rh = (rowWeights[r] / rSum) * ih;
    rowBounds.push({ pos: ry, size: rh });
    ry += rh;
  }
}

function initWFCGrid() {
  cells = [];
  snapPulses = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      cells.push({
        r: r,
        c: c,
        collapsed: false,
        tileId: -1,
        options: TILES.map((t) => t.id),
        colorSlot: (r + c) % 4
      });
      snapPulses.push(0);
    }
  }
}

function cellIndex(c, r) {
  return r * GRID_COLS + c;
}

function propagateFrom(startIdx) {
  const queue = [startIdx];
  const dirs = [
    { dc: 0, dr: -1, mySide: 0, oppSide: 2 },
    { dc: 1, dr: 0,  mySide: 1, oppSide: 3 },
    { dc: 0, dr: 1,  mySide: 2, oppSide: 0 },
    { dc: -1, dr: 0, mySide: 3, oppSide: 1 }
  ];

  let safety = 0;
  while (queue.length > 0 && safety < 600) {
    safety++;
    const idx = queue.shift();
    const cur = cells[idx];

    for (let d = 0; d < dirs.length; d++) {
      const nc = cur.c + dirs[d].dc;
      const nr = cur.r + dirs[d].dr;
      if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
      const nIdx = cellIndex(nc, nr);
      const nb = cells[nIdx];
      if (nb.collapsed) continue;

      const allowedSockets = new Set();
      if (cur.collapsed) {
        allowedSockets.add(TILES[cur.tileId].s[dirs[d].mySide]);
      } else {
        for (let k = 0; k < cur.options.length; k++) {
          allowedSockets.add(TILES[cur.options[k]].s[dirs[d].mySide]);
        }
      }

      const filtered = nb.options.filter((tid) => allowedSockets.has(TILES[tid].s[dirs[d].oppSide]));
      if (filtered.length > 0 && filtered.length < nb.options.length) {
        nb.options = filtered;
        queue.push(nIdx);
      }
    }
  }
}

function collapseOneCell(entropyBits) {
  let minEntropy = 999;
  let candidates = [];
  for (let i = 0; i < cells.length; i++) {
    if (cells[i].collapsed) continue;
    const len = cells[i].options.length;
    if (len < minEntropy) {
      minEntropy = len;
      candidates = [i];
    } else if (len === minEntropy) {
      candidates.push(i);
    }
  }
  if (candidates.length === 0) return false;

  // Tie-break strictly via least-significant bits of human click interval
  const pickIdx = candidates[Math.abs(entropyBits) % candidates.length];
  const cell = cells[pickIdx];
  const tilePick = cell.options[Math.abs((entropyBits >> 1) + pickIdx * 3) % cell.options.length];
  cell.collapsed = true;
  cell.tileId = tilePick;
  cell.options = [tilePick];
  cell.colorSlot = Math.abs(entropyBits + cell.c + cell.r * 2) % 4;
  snapPulses[pickIdx] = 1.0;

  propagateFrom(pickIdx);
  return true;
}

function seedInitialCollapse() {
  initWFCGrid();
  const targetCount = Math.floor(GRID_COLS * GRID_ROWS * INITIAL_COLLAPSE_RATIO);
  let bits = 17;
  for (let i = 0; i < targetCount; i++) {
    bits = (bits * 13 + 7 + (i % 5)) & 1023;
    collapseOneCell(bits);
  }
  // Clear initial snap animation pulses so load feels poised
  for (let i = 0; i < snapPulses.length; i++) {
    snapPulses[i] = 0;
  }
}

function drawIslamicTile(x, y, w, h, tileId, colorSlot) {
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const m = Math.min(w, h);
  const bw = m * 0.24;
  const bg = getBgHex();
  const mainCol = getTileHex(colorSlot);
  const altCol = getTileHex(colorSlot + 1);
  const accentCol = getTileHex(colorSlot + 2);

  noStroke();
  fill(bg);
  rect(x, y, w, h);

  // Brutalist flat geometric shapes — zero gradients
  if (tileId === 0) {
    // Void with small centered octagram seed
    fill(mainCol);
    const s = m * 0.16;
    quad(cx, cy - s, cx + s, cy, cx, cy + s, cx - s, cy);
  } else if (tileId === 1) {
    // 8-pointed Islamic star (two overlapping squares)
    fill(mainCol);
    rect(x, y, w, h);
    fill(altCol);
    const r = m * 0.36;
    push();
    translate(cx, cy);
    rectMode(CENTER);
    rect(0, 0, r * 1.4, r * 1.4);
    rotate(QUARTER_PI);
    rect(0, 0, r * 1.4, r * 1.4);
    fill(bg);
    rect(0, 0, r * 0.65, r * 0.65);
    pop();
    rectMode(CORNER);
  } else if (tileId === 2) {
    // Cross ribbon with centered diamond jewel
    fill(mainCol);
    rect(cx - bw * 0.5, y, bw, h);
    rect(x, cy - bw * 0.5, w, bw);
    fill(accentCol);
    const d = bw * 1.15;
    quad(cx, cy - d, cx + d, cy, cx, cy + d, cx - d, cy);
  } else if (tileId === 3) {
    // Horizontal braided bar
    fill(altCol);
    rect(x, cy - bw * 0.72, w, bw * 1.44);
    fill(mainCol);
    rect(x, cy - bw * 0.34, w, bw * 0.68);
  } else if (tileId === 4) {
    // Vertical braided bar
    fill(altCol);
    rect(cx - bw * 0.72, y, bw * 1.44, h);
    fill(mainCol);
    rect(cx - bw * 0.34, y, bw * 0.68, h);
  } else if (tileId === 5) {
    // Corner NE polygon
    fill(mainCol);
    rect(cx - bw * 0.5, y, bw, h * 0.5 + bw * 0.5);
    rect(cx - bw * 0.5, cy - bw * 0.5, w * 0.5 + bw * 0.5, bw);
    fill(altCol);
    triangle(x, y + h, x + w, y + h, x, y + h * 0.45);
  } else if (tileId === 6) {
    // Corner ES polygon
    fill(mainCol);
    rect(cx - bw * 0.5, cy - bw * 0.5, w * 0.5 + bw * 0.5, bw);
    rect(cx - bw * 0.5, cy - bw * 0.5, bw, h * 0.5 + bw * 0.5);
    fill(altCol);
    triangle(x, y, x + w * 0.55, y, x, y + h * 0.55);
  } else if (tileId === 7) {
    // Corner SW polygon
    fill(mainCol);
    rect(x, cy - bw * 0.5, w * 0.5 + bw * 0.5, bw);
    rect(cx - bw * 0.5, cy - bw * 0.5, bw, h * 0.5 + bw * 0.5);
    fill(altCol);
    triangle(x + w, y, x + w, y + h * 0.55, x + w * 0.45, y);
  } else if (tileId === 8) {
    // Corner WN polygon
    fill(mainCol);
    rect(cx - bw * 0.5, y, bw, h * 0.5 + bw * 0.5);
    rect(x, cy - bw * 0.5, w * 0.5 + bw * 0.5, bw);
    fill(altCol);
    triangle(x + w, y + h, x + w, y + h * 0.45, x + w * 0.45, y + h);
  } else if (tileId === 9) {
    // Tee N
    fill(mainCol);
    rect(x, cy - bw * 0.5, w, bw);
    rect(cx - bw * 0.5, y, bw, h * 0.5 + bw * 0.5);
    fill(accentCol);
    rect(x + w * 0.15, y + h * 0.72, w * 0.7, h * 0.16);
  } else if (tileId === 10) {
    // Tee S
    fill(mainCol);
    rect(x, cy - bw * 0.5, w, bw);
    rect(cx - bw * 0.5, cy - bw * 0.5, bw, h * 0.5 + bw * 0.5);
    fill(accentCol);
    rect(x + w * 0.15, y + h * 0.12, w * 0.7, h * 0.16);
  } else {
    // Full diamond lattice tile
    fill(altCol);
    rect(x, y, w, h);
    fill(mainCol);
    quad(cx, y, x + w, cy, cx, y + h, x, cy);
    fill(bg);
    const s = m * 0.2;
    quad(cx, cy - s, cx + s, cy, cx, cy + s, cx - s, cy);
  }

  // Stark cell edge rule
  stroke(bg);
  strokeWeight(STROKE_DIVIDER);
  noFill();
  rect(x, y, w, h);
}

function drawPendingCell(x, y, w, h, optionCount) {
  const lineCol = color(getTileHex(0));
  lineCol.setAlpha(PALETTE_INDEX === 6 ? 255 : 55);
  stroke(lineCol);
  strokeWeight(0.8);
  noFill();
  rect(x + 2, y + 2, w - 4, h - 4);

  // Subtle geometric dot count representing remaining entropy states
  const dots = Math.min(4, Math.max(1, Math.ceil(optionCount / 3)));
  noStroke();
  fill(lineCol);
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const r = 3.2;
  const gap = 8;
  for (let i = 0; i < dots; i++) {
    const ox = (i - (dots - 1) * 0.5) * gap;
    rect(cx + ox - r * 0.5, cy - r * 0.5, r, r);
  }
}

function applyCanvasSize() {
  const dims = computeCanvasDims();
  resizeCanvas(dims.w, dims.h);
  PADDING = isMobileView ? 24 : 40;
  buildGridGeometry();
}

function setup() {
  const dims = computeCanvasDims();
  createCanvas(dims.w, dims.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  randomSeed(SEED);
  noiseSeed(SEED);
  PADDING = isMobileView ? 24 : 40;
  buildGridGeometry();
  seedInitialCollapse();
  lastClickMs = millis();

  window.addEventListener("mobileviewchange", () => {
    applyCanvasSize();
  });
}

function findCellAt(mx, my) {
  for (let c = 0; c < GRID_COLS; c++) {
    const col = colBounds[c];
    if (mx < col.pos || mx >= col.pos + col.size) continue;
    for (let r = 0; r < GRID_ROWS; r++) {
      const row = rowBounds[r];
      if (my >= row.pos && my < row.pos + row.size) {
        return cellIndex(c, r);
      }
    }
  }
  return -1;
}

function mutateAdjacentCellsFrom(centerIdx) {
  const center = cells[centerIdx];
  const now = millis();
  const dt = Math.max(1, Math.floor(now - lastHoverMs));
  lastHoverMs = now;
  const entropy = ((dt * 31) + centerIdx * 17 + clickBitPool) & 65535;
  const count = HOVER_MUTATE_MIN + Math.floor(random(HOVER_MUTATE_MAX - HOVER_MUTATE_MIN + 1));

  // Gather 8-connected neighbors (including the entered cell)
  const neighbors = [centerIdx];
  for (let dc = -1; dc <= 1; dc++) {
    for (let dr = -1; dr <= 1; dr++) {
      if (dc === 0 && dr === 0) continue;
      const nc = center.c + dc;
      const nr = center.r + dr;
      if (nc >= 0 && nc < GRID_COLS && nr >= 0 && nr < GRID_ROWS) {
        neighbors.push(cellIndex(nc, nr));
      }
    }
  }

  // Shuffle neighbors and mutate the chosen random count
  for (let i = neighbors.length - 1; i > 0; i--) {
    const j = Math.floor(random(i + 1));
    const tmp = neighbors[i];
    neighbors[i] = neighbors[j];
    neighbors[j] = tmp;
  }

  const pickCount = Math.min(count, neighbors.length);
  for (let k = 0; k < pickCount; k++) {
    const idx = neighbors[k];
    const cell = cells[idx];
    const prevTile = cell.tileId;
    const pool = TILES.map((t) => t.id).filter((tid) => tid !== prevTile);
    const nextTile = pool[Math.abs(entropy + k * 7 + Math.floor(random(pool.length))) % pool.length];
    cell.collapsed = true;
    cell.tileId = nextTile;
    cell.options = [nextTile];
    cell.colorSlot = Math.abs(entropy + cell.c + cell.r * 2 + k) % 4;
    snapPulses[idx] = 1.0;
    propagateFrom(idx);
  }
}

function draw() {
  background(getBgHex());

  // When pointer moves into a new grid cell, change a random number of adjacent cells
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    const hoverIdx = findCellAt(mouseX, mouseY);
    if (hoverIdx !== -1 && hoverIdx !== lastHoverCellIdx) {
      lastHoverCellIdx = hoverIdx;
      mutateAdjacentCellsFrom(hoverIdx);
    }
  } else {
    lastHoverCellIdx = -1;
  }

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    const bx = colBounds[cell.c].pos;
    const bw = colBounds[cell.c].size;
    const by = rowBounds[cell.r].pos;
    const bh = rowBounds[cell.r].size;

    if (cell.collapsed) {
      drawIslamicTile(bx, by, bw, bh, cell.tileId, cell.colorSlot);
      if (snapPulses[i] > 0.05) {
        const pulseCol = color(getBgHex());
        pulseCol.setAlpha(PALETTE_INDEX === 6 ? 255 : Math.floor(snapPulses[i] * 140));
        noFill();
        stroke(pulseCol);
        strokeWeight(1.5 + snapPulses[i] * 3);
        rect(bx + 2, by + 2, bw - 4, bh - 4);
        snapPulses[i] *= PULSE_DECAY;
      }
    } else {
      drawPendingCell(bx, by, bw, bh, cell.options.length);
    }
  }

  if (SHOW_GRID) {
    stroke(getTileHex(0));
    strokeWeight(0.9);
    noFill();
    for (let c = 0; c <= GRID_COLS; c++) {
      const gx = c < GRID_COLS ? colBounds[c].pos : width - PADDING;
      line(gx, PADDING, gx, height - PADDING);
    }
    for (let r = 0; r <= GRID_ROWS; r++) {
      const gy = r < GRID_ROWS ? rowBounds[r].pos : height - PADDING;
      line(PADDING, gy, width - PADDING, gy);
    }
  }

  // Outer brutalist framing rule
  stroke(getTileHex(0));
  strokeWeight(2.0);
  noFill();
  rect(PADDING, PADDING, width - PADDING * 2, height - PADDING * 2);

  if (SAVE_FRAMES) {
    saveCanvas("click-interval-wfc-" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function keyPressed() {
  if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    seedInitialCollapse();
  }
}

function mousePressed(event) {
  if (
    event &&
    event.target &&
    event.target.tagName === "CANVAS" &&
    mouseX >= 0 &&
    mouseX <= width &&
    mouseY >= 0 &&
    mouseY <= height
  ) {
    const now = millis();
    const dt = Math.max(1, Math.floor(now - lastClickMs));
    lastClickMs = now;
    // Extract LSB entropy from human click interval
    clickBitPool = (clickBitPool * 7 + (dt & 255)) & 65535;

    let collapsedAny = false;
    for (let k = 0; k < COLLAPSE_PER_CLICK; k++) {
      if (collapseOneCell((clickBitPool >> (k % 5)) + dt + k * 3)) {
        collapsedAny = true;
      }
    }
    if (!collapsedAny) {
      // Once grid is completely solved, start a fresh WFC cycle seeded by latest timing
      initWFCGrid();
      for (let k = 0; k < COLLAPSE_PER_CLICK * 2; k++) {
        collapseOneCell(clickBitPool + dt + k * 11);
      }
    }
  }
}

function windowResized() {
  applyCanvasSize();
}
