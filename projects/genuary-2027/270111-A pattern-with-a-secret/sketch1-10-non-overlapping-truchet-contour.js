/**
 * 1-10: Non-Overlapping Truchet Contour
 * Genuary 2029 - Day 11: A pattern with a hidden secret.
 *
 * Swiss International Typographic Style asymmetric subdivided quad lattice.
 * Constraint: NO overlapping shapes. Cells across three hierarchical scales
 * are filled with crisp flat-edged quarter-arc Truchet tiles using stark
 * two-tone value contrast. Tile orientation probability is biased against a
 * hidden medial-axis emblem mask so flow continuity subtly collects along the
 * concealed outline without breaking rhythmic unity. Every few beats, staccato
 * stepped flips propagate across a single row, teasing fleeting glimpses of
 * the underlying shape.
 *
 * Version: 2026.12.28.14.45.00
 */

// --- Top-Level Parameters (with original defaults) ---
const SKETCH_ID = "sketch1-10-non-overlapping-truchet-contour"; // default: "sketch1-10-non-overlapping-truchet-contour"
const SEED = 11100; // default: 11100
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const MOBILE_WIDTH = 480; // default: 480
const MOBILE_HEIGHT = 800; // default: 800
const MIN_CANVAS_DIM = 240; // default: 240
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const RECORD_VIDEO = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const PALETTE_INDEX = 0; // default: 0
const SHOW_GRID = false; // default: false

// --- Truchet & Subdivision Parameters ---
const BASE_GRID_COUNT = 6; // default: 6 (top-level Swiss quad lattice)
const MAX_SUBDIV_DEPTH = 2; // default: 2 (3 hierarchical scales: depth 0, 1, 2)
const SUBDIV_PROB = 0.54; // default: 0.54
const SECRET_SUBDIV_PROB = 0.88; // default: 0.88 (finer flow continuity near hidden contour)
const FLIP_INTERVAL_FRAMES = 18; // default: 18 (staccato stepped row flip cadence)
const ARC_THICKNESS_RATIO = 0.34; // default: 0.34
const BORDER_WEIGHT = 1.5; // default: 1.5
const HALF_PI_VAL = 1.5707963; // default: PI / 2

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
// Stark two-tone contrast with optional accent border
const PALETTES = [
  // 0: Kuler - Swiss Poster Stark
  ["#F4EFE6", "#1A1D20", "#C84630", "#7D7A74", "#D8D0C4"],
  // 1: Kuler - Zurich Cobalt & Paper
  ["#F2F4F2", "#1B365D", "#D1603D", "#6F7F8E", "#CFD6DC"],
  // 2: Kuler - Basel Ochre & Charcoal
  ["#F5EFE0", "#24211E", "#C9933B", "#857A6B", "#DDD4C2"],
  // 3: Kuler - Modernist Olive & Ink
  ["#EFF1EC", "#1E2620", "#5C7A58", "#7A8278", "#D0D6CC"],
  // 4: Kuler - Editorial Plum & Cream
  ["#F4EFEA", "#231B26", "#9E4B64", "#7C727E", "#D8D0D4"],
  // 5: Grayscale
  ["#F2F2F2", "#1A1A1A", "#555555", "#999999", "#D4D4D4"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#FFFFFF"],
];

// --- Runtime State ---
let activePaletteIndex = PALETTE_INDEX;
let tiles = [];
let activeFlipRow = 0;
let mediaRecorder = null;
let recordedChunks = [];
let rngState = SEED;

function mulberry32Next() {
  rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function getColors() {
  const pal = PALETTES[activePaletteIndex];
  return INVERT_BG ? pal.slice().reverse() : pal;
}

function computeCanvasSize(forceMobile) {
  const isMobile =
    typeof forceMobile === "boolean"
      ? forceMobile
      : typeof localStorage !== "undefined" &&
        localStorage.getItem("cc_mobile_view") === "true";
  if (isMobile) {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  const w = Math.max(MIN_CANVAS_DIM, Math.min(MAX_WIDTH, windowWidth));
  const h = Math.max(MIN_CANVAS_DIM, Math.min(MAX_HEIGHT, windowHeight));
  return { w: Math.floor(w), h: Math.floor(h) };
}

function secretMedialMask(nx, ny) {
  // Hidden asymmetric emblem: off-center ring + diagonal keystone bar
  const cx = 0.48;
  const cy = 0.46;
  const dRing = Math.abs(Math.hypot(nx - cx, ny - cy) - 0.27);
  const dBar = Math.abs((nx - cx) + (ny - cy)) * 0.707;
  const onBar = dBar < 0.055 && Math.hypot(nx - cx, ny - cy) < 0.34;
  return dRing < 0.068 || onBar;
}

function subdivideQuad(nx, ny, ns, depth, rowIdx) {
  const onSecret = secretMedialMask(nx + ns * 0.5, ny + ns * 0.5);
  const prob = onSecret ? SECRET_SUBDIV_PROB : SUBDIV_PROB;
  if (depth < MAX_SUBDIV_DEPTH && mulberry32Next() < prob) {
    const hs = ns * 0.5;
    subdivideQuad(nx, ny, hs, depth + 1, rowIdx);
    subdivideQuad(nx + hs, ny, hs, depth + 1, rowIdx);
    subdivideQuad(nx, ny + hs, hs, depth + 1, rowIdx);
    subdivideQuad(nx + hs, ny + hs, hs, depth + 1, rowIdx);
    return;
  }

  // Bias orientation deterministically along secret contour for subtle flow continuity
  const angleToCenter = Math.atan2(ny + ns * 0.5 - 0.46, nx + ns * 0.5 - 0.48);
  const secretOrient = Math.sin(angleToCenter * 2) > 0 ? 1 : 0;
  const orient = onSecret
    ? (mulberry32Next() < 0.85 ? secretOrient : 1 - secretOrient)
    : (mulberry32Next() < 0.5 ? 0 : 1);

  tiles.push({
    nx,
    ny,
    ns,
    depth,
    rowIdx,
    orient,
    baseOrient: orient,
    onSecret,
  });
}

function buildTruchetLattice() {
  tiles = [];
  rngState = SEED;
  const cell = 1.0 / BASE_GRID_COUNT;
  for (let r = 0; r < BASE_GRID_COUNT; r++) {
    for (let c = 0; c < BASE_GRID_COUNT; c++) {
      subdivideQuad(c * cell, r * cell, cell, 0, r);
    }
  }
}

function startVideoRecordingIfEnabled() {
  if (!RECORD_VIDEO || mediaRecorder) return;
  try {
    const cnv = document.querySelector("canvas");
    if (
      !cnv ||
      typeof cnv.captureStream !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      return;
    }
    const stream = cnv.captureStream(ANIMATION_SPEED);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    mediaRecorder = new MediaRecorder(stream, { mimeType });
    recordedChunks = [];
    mediaRecorder.ondataavailable = (evt) => {
      if (evt.data && evt.data.size > 0) recordedChunks.push(evt.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${SKETCH_ID}.webm`;
      link.click();
      URL.revokeObjectURL(url);
    };
    mediaRecorder.start();
  } catch (err) {
    mediaRecorder = null;
  }
}

function stopVideoRecordingIfNeeded() {
  if (
    RECORD_VIDEO &&
    mediaRecorder &&
    mediaRecorder.state === "recording" &&
    MAX_FRAMES > 0 &&
    frameCount >= MAX_FRAMES
  ) {
    try {
      mediaRecorder.stop();
    } catch (err) {
      // Ignore stop errors
    }
  }
}

function setup() {
  const dims = computeCanvasSize();
  createCanvas(dims.w, dims.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;
  buildTruchetLattice();
  startVideoRecordingIfEnabled();

  window.addEventListener("mobileviewchange", (evt) => {
    const isMobile =
      evt && evt.detail && typeof evt.detail.mobile === "boolean"
        ? evt.detail.mobile
        : undefined;
    const next = computeCanvasSize(isMobile);
    resizeCanvas(next.w, next.h);
  });
}

function windowResized() {
  const isMobile =
    typeof localStorage !== "undefined" &&
    localStorage.getItem("cc_mobile_view") === "true";
  if (isMobile) return;
  const next = computeCanvasSize(false);
  resizeCanvas(next.w, next.h);
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  activePaletteIndex = (activePaletteIndex + 1) % PALETTES.length;
}

function drawTruchetTile(x, y, s, orient, inkCol, groundCol) {
  // Crisp non-overlapping clipped flat-edged quarter-arc Truchet tile
  const thick = s * ARC_THICKNESS_RATIO;
  const rOuter = s * 0.5 + thick * 0.5;
  const rInner = Math.max(1, s * 0.5 - thick * 0.5);

  noStroke();
  fill(groundCol);
  rect(x, y, s, s);

  push();
  translate(x + s * 0.5, y + s * 0.5);
  rotate(orient === 0 ? 0 : HALF_PI_VAL);
  translate(-s * 0.5, -s * 0.5);

  fill(inkCol);
  // Top-left quarter-ring
  arc(0, 0, rOuter * 2, rOuter * 2, 0, HALF_PI_VAL, PIE);
  fill(groundCol);
  arc(0, 0, rInner * 2, rInner * 2, 0, HALF_PI_VAL, PIE);

  // Bottom-right quarter-ring
  fill(inkCol);
  arc(s, s, rOuter * 2, rOuter * 2, Math.PI, Math.PI + HALF_PI_VAL, PIE);
  fill(groundCol);
  arc(s, s, rInner * 2, rInner * 2, Math.PI, Math.PI + HALF_PI_VAL, PIE);

  pop();
}

function draw() {
  const pal = getColors();
  background(pal[0]);

  // Staccato stepped flip propagates across a single row every few beats
  if (frameCount % FLIP_INTERVAL_FRAMES === 0) {
    activeFlipRow = (activeFlipRow + 1) % BASE_GRID_COUNT;
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      if (tile.rowIdx === activeFlipRow && !tile.onSecret) {
        tile.orient = 1 - tile.orient;
      } else if (tile.rowIdx === activeFlipRow && tile.onSecret) {
        tile.orient = tile.baseOrient;
      }
    }
  }

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const boardSize = Math.min(innerW, innerH);
  const ox = width * 0.5 - boardSize * 0.5;
  const oy = height * 0.5 - boardSize * 0.5;

  // Clip strictly so zero tile geometry can ever bleed or overlap outside cell
  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    const tx = ox + tile.nx * boardSize;
    const ty = oy + tile.ny * boardSize;
    const ts = tile.ns * boardSize;
    const inkCol = tile.rowIdx === activeFlipRow && tile.onSecret ? pal[2] : pal[1];
    drawTruchetTile(tx, ty, ts, tile.orient, inkCol, pal[0]);

    if (SHOW_GRID) {
      noFill();
      stroke(pal[3]);
      strokeWeight(0.6);
      rect(tx, ty, ts, ts);
    }
  }

  noFill();
  stroke(pal[1]);
  strokeWeight(BORDER_WEIGHT);
  rect(ox, oy, boardSize, boardSize);

  if (SAVE_FRAMES) {
    saveCanvas(`${SKETCH_ID}-${nf(frameCount, 4)}`, "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
  stopVideoRecordingIfNeeded();
}
