/**
 * 1-13. Wave-Function-Collapse Calendar Loom
 * Divides the canvas into a modular grid of Bauhaus conduit tiles and solves adjacency
 * constraints once per minute, carving HH:MM in negative space while entropy cells flicker
 * with the ticking seconds.
 * Version: 2026.12.17.19.42.00
 */

const SEED = 1313; // default: 1313
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const SHOW_GRID = false; // default: false
const SHOW_SECONDS = true; // default: true
const USE_24H = false; // default: true

const GRID_COLS = 20; // default: 20
const GRID_ROWS = 12; // default: 12

// Palettes: 0: Bauhaus Warm, 1: Nordic Slate, 2: Terracotta Ink, 3: Deep Abyss, 4: Sage Brass, 5: Grayscale, 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1E1E24", "#D95D39", "#2B59C3", "#E6AF2E"], // Bauhaus Warm
  ["#141821", "#E5E9F0", "#88C0D0", "#5E81AC", "#EBCB8B"], // Nordic Slate
  ["#FBF7F0", "#2A1F1D", "#C84B31", "#346751", "#ECDBBA"], // Terracotta Ink
  ["#0B101B", "#DCE4F2", "#38BDF8", "#818CF8", "#F472B6"], // Deep Abyss
  ["#EFECE6", "#252A26", "#4A6B53", "#B5835A", "#8FA998"], // Sage Brass
  ["#F2F2F2", "#1A1A1A", "#555555", "#888888", "#CCCCCC"], // Grayscale
  ["#FFFFFF", "#000000", "#000000", "#000000", "#FFFFFF"]  // Pure B&W
];
let PALETTE_INDEX = 0; // default: 0

// 5x3 pixel bitmaps for digits and colon
const DIGITS = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "001", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
  ":": ["0", "1", "0", "1", "0"]
};

let tiles = [];
let maskCells = [];
let lastMinKey = "";
let canvasW = 800;
let canvasH = 800;

function buildTimeMask(timeStr) {
  const mask = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(false));
  const chars = timeStr.split("");
  let colCursor = 2;
  const rowOffset = 3;
  for (let c = 0; c < chars.length; c++) {
    const bmp = DIGITS[chars[c]];
    if (!bmp) continue;
    for (let r = 0; r < bmp.length; r++) {
      for (let k = 0; k < bmp[r].length; k++) {
        if (bmp[r][k] === "1") {
          const gr = rowOffset + r;
          const gc = colCursor + k;
          if (gr < GRID_ROWS && gc < GRID_COLS) mask[gr][gc] = true;
        }
      }
    }
    colCursor += bmp[0].length + 1;
  }
  return mask;
}

function solveWFC(timeStr) {
  randomSeed(SEED + new Date().getMinutes());
  maskCells = buildTimeMask(timeStr);
  tiles = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(0));
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (maskCells[r][c]) {
        tiles[r][c] = -1; // carved negative space
      } else {
        const up = r > 0 && tiles[r - 1][c] >= 0 ? tiles[r - 1][c] : 0;
        const left = c > 0 && tiles[r][c - 1] >= 0 ? tiles[r][c - 1] : 0;
        tiles[r][c] = (up + left + floor(random(4))) % 4;
      }
    }
  }
}

function drawTile(x, y, w, h, kind, fgHex, accentA, accentB) {
  noFill();
  strokeWeight(2);
  if (kind === 0) {
    stroke(fgHex);
    arc(x, y, w, h, 0, HALF_PI);
    arc(x + w, y + h, w, h, PI, PI + HALF_PI);
  } else if (kind === 1) {
    stroke(accentB);
    arc(x + w, y, w, h, HALF_PI, PI);
    arc(x, y + h, w, h, PI + HALF_PI, TWO_PI);
  } else if (kind === 2) {
    stroke(fgHex);
    line(x + w * 0.5, y, x + w * 0.5, y + h);
    line(x, y + h * 0.5, x + w, y + h * 0.5);
  } else {
    stroke(accentA);
    rect(x + w * 0.25, y + h * 0.25, w * 0.5, h * 0.5);
  }
}

function relLuminance(hexCol) {
  const c = color(hexCol);
  const channels = [red(c) / 255, green(c) / 255, blue(c) / 255].map((v) =>
    v <= 0.03928 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function getHighestContrastColor(bgHex, pal) {
  const bgLum = relLuminance(bgHex);
  let bestHex = pal[1];
  let bestRatio = -1;
  for (let i = 0; i < pal.length; i++) {
    const lum = relLuminance(pal[i]);
    const ratio = (max(bgLum, lum) + 0.05) / (min(bgLum, lum) + 0.05);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      bestHex = pal[i];
    }
  }
  return bestHex;
}

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-host");
  frameRate(ANIMATION_SPEED);
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const fgHex = INVERT_BG ? pal[0] : pal[1];
  const accentA = pal[2];
  const accentB = pal[3];
  const outlineHex = getHighestContrastColor(bgHex, pal);

  background(bgHex);

  const now = new Date();
  const displayHr = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);
  const minKey = nf(displayHr, 2) + ":" + nf(now.getMinutes(), 2);
  if (minKey !== lastMinKey) {
    lastMinKey = minKey;
    solveWFC(minKey);
  }

  const drawW = canvasW - PADDING * 2;
  const cellW = drawW / GRID_COLS;
  const cellH = cellW;
  const drawH = cellH * GRID_ROWS;
  const ox = (canvasW - drawW) * 0.5;
  const oy = (canvasH - drawH) * 0.5;

  const secIdx = (now.getSeconds() * 3 + floor(frameCount / 10)) % (GRID_ROWS * GRID_COLS);

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cx = ox + c * cellW;
      const cy = oy + r * cellH;

      if (SHOW_GRID) {
        noFill();
        stroke(fgHex + "22");
        strokeWeight(0.6);
        rect(cx, cy, cellW, cellH);
      }

      if (tiles[r][c] === -1) {
        // Negative space numeral cell outlined with highest-contrast palette color
        stroke(outlineHex);
        strokeWeight(1.8);
        fill(accentA + "22");
        rect(cx + 2, cy + 2, cellW - 4, cellH - 4);
      } else {
        const flat = r * GRID_COLS + c;
        const kind = SHOW_SECONDS && flat === secIdx ? (frameCount % 4) : tiles[r][c];
        drawTile(cx, cy, cellW, cellH, kind, fgHex, accentA, accentB);
      }
    }
  }

  if (SAVE_FRAMES) {
    saveCanvas("wfc-calendar-loom-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
}
