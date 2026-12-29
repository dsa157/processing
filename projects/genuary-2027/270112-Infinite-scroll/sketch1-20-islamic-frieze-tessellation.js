/*
 * Islamic Frieze Endless Tessellation (1-20)
 * Continuous horizontal scroll of interlocking 8-fold and 12-fold star
 * rosettes and braided mitered strapwork along a subtly warped baseline,
 * softened by subtle paper-tooth texture and alternating tonal cells.
 * Version: 2026.12.29.16.15.00
 */

// --- Determinism ---
let SEED = 200127; // Default: 200127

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

// --- Sketch Parameters ---
let TILE_SIZE = 160; // Default: 160
let SCROLL_SPEED = 1.4; // Default: 1.4
let BAND_ROWS = 3; // Default: 3
let BASELINE_WARP_AMP = 16; // Default: 16
let BASELINE_WARP_FREQ = 0.0042; // Default: 0.0042
let STRAP_WIDTH = 7.5; // Default: 7.5
let STRAP_SHADOW_OFFSET = 2.5; // Default: 2.5
let STAR_OUTER_RATIO = 0.44; // Default: 0.44
let STAR_INNER_RATIO = 0.21; // Default: 0.21
let STAR_POINTS_A = 8; // Default: 8
let STAR_POINTS_B = 12; // Default: 12
let GRAIN_POINTS = 2600; // Default: 2600
let GRAIN_ALPHA = 18; // Default: 18
let BORDER_LINE_WEIGHT = 1.5; // Default: 1.5
let INNER_ROSETTE_RATIO = 0.48; // Default: 0.48
let FRAME_RULE_ALPHA = 110; // Default: 110

// --- Palettes (5 Kuler-inspired, 1 Grayscale, 1 Pure B&W) ---
const PALETTES = [
  // 0: Kuler - Alhambra Cobalt & Gold
  { bg: "#F4EFE2", ink: "#172A45", accents: ["#1D4E89", "#C9963B", "#2F6F6D", "#A43B2E", "#E6D5B8"] },
  // 1: Kuler - Samarkand Turquoise
  { bg: "#0E1C26", ink: "#F2E9DC", accents: ["#1E8A8A", "#D4A359", "#28587B", "#C05746", "#64B6AC"] },
  // 2: Kuler - Terracotta & Indigo
  { bg: "#EFE5D5", ink: "#2B2118", accents: ["#B55239", "#3B4D7B", "#D9A441", "#5A6B4C", "#8C3B2B"] },
  // 3: Kuler - Emerald Sanctuary
  { bg: "#F0ECE3", ink: "#1B332A", accents: ["#236B52", "#C29B48", "#3E7C73", "#8F3E3E", "#D6C6A5"] },
  // 4: Kuler - Midnight Brass
  { bg: "#14141E", ink: "#EDE6D6", accents: ["#C8A055", "#3A4E7A", "#6B4E71", "#2E7D6F", "#E0B973"] },
  // 5: Grayscale
  { bg: "#ECECEC", ink: "#1A1A1A", accents: ["#404040", "#6E6E6E", "#999999", "#C4C4C4", "#2C2C2C"] },
  // 6: Pure Black & White
  { bg: "#FFFFFF", ink: "#000000", accents: ["#000000", "#FFFFFF", "#000000", "#FFFFFF", "#000000"] }
];
let PALETTE_INDEX = 0; // Default: 0

// --- Internal State ---
let scrollX = 0;
let grainLayer;

function computeCanvasSize() {
  if (localStorage.getItem("cc_mobile_view") === "true") {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  return { w: Math.min(windowWidth, MAX_WIDTH), h: Math.min(windowHeight, MAX_HEIGHT) };
}

function getPaletteColors() {
  const pal = PALETTES[PALETTE_INDEX];
  if (INVERT_BG) {
    return { bg: pal.ink, ink: pal.bg, accents: pal.accents };
  }
  return pal;
}

function setup() {
  const sz = computeCanvasSize();
  createCanvas(sz.w, sz.h);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_RECORD_VIDEO = RECORD_VIDEO;

  if (!window.__CC_MOBILE_LISTENER) {
    window.__CC_MOBILE_LISTENER = true;
    window.addEventListener("mobileviewchange", () => {
      const nextSize = computeCanvasSize();
      resizeCanvas(nextSize.w, nextSize.h);
      initSketch();
    });
  }

  initSketch();
}

function windowResized() {
  const sz = computeCanvasSize();
  if (sz.w !== width || sz.h !== height) {
    resizeCanvas(sz.w, sz.h);
    initSketch();
  }
}

function onPaletteChange() {
  buildPaperGrain();
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);
  scrollX = 0;
  buildPaperGrain();
}

function buildPaperGrain() {
  if (grainLayer) {
    grainLayer.remove();
  }
  grainLayer = createGraphics(width, height);
  grainLayer.pixelDensity(1);
  grainLayer.clear();
  const pal = getPaletteColors();
  const gc = color(pal.ink);
  grainLayer.noStroke();
  for (let i = 0; i < GRAIN_POINTS; i++) {
    grainLayer.fill(red(gc), green(gc), blue(gc), GRAIN_ALPHA * random(0.35, 1.0));
    grainLayer.rect(random(width), random(height), 1.5, 1.5);
  }
}

function computeStarVertices(radiusOuter, radiusInner, points, rotOffset) {
  const verts = [];
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const angle = rotOffset + (TWO_PI * i) / total;
    const rad = i % 2 === 0 ? radiusOuter : radiusInner;
    verts.push({ x: cos(angle) * rad, y: sin(angle) * rad });
  }
  return verts;
}

function drawPolygon(verts) {
  beginShape();
  for (let i = 0; i < verts.length; i++) {
    vertex(verts[i].x, verts[i].y);
  }
  endShape(CLOSE);
}

function drawBraidedStar(cx, cy, size, points, tileIdx, rowIdx, pal) {
  const isMono = PALETTE_INDEX === 6;
  const rOuter = size * STAR_OUTER_RATIO;
  const rInner = size * STAR_INNER_RATIO;
  const rotBase = points === 8 ? PI / 8 : 0;

  const accA = pal.accents[abs(tileIdx + rowIdx * 2) % pal.accents.length];
  const accB = pal.accents[abs(tileIdx * 3 + rowIdx + 1) % pal.accents.length];
  const accC = pal.accents[abs(tileIdx + rowIdx + 3) % pal.accents.length];

  push();
  translate(cx, cy);

  // Subtle tile diamond backing
  stroke(pal.ink);
  strokeWeight(BORDER_LINE_WEIGHT * 0.8);
  fill(accC);
  if (isMono) {
    fill((tileIdx + rowIdx) % 2 === 0 ? pal.bg : pal.ink);
  }
  beginShape();
  vertex(0, -size * 0.49);
  vertex(size * 0.49, 0);
  vertex(0, size * 0.49);
  vertex(-size * 0.49, 0);
  endShape(CLOSE);

  // Primary star polygon fill
  const outerVerts = computeStarVertices(rOuter, rInner, points, rotBase);
  fill(accA);
  stroke(pal.ink);
  strokeWeight(BORDER_LINE_WEIGHT);
  drawPolygon(outerVerts);

  // Inner rosette counter-rotated
  const innerVerts = computeStarVertices(
    rOuter * INNER_ROSETTE_RATIO,
    rInner * INNER_ROSETTE_RATIO,
    points,
    rotBase + PI / points
  );
  fill(accB);
  stroke(pal.ink);
  strokeWeight(BORDER_LINE_WEIGHT * 0.9);
  drawPolygon(innerVerts);

  // Center dot / jewel
  fill(pal.bg);
  stroke(pal.ink);
  strokeWeight(BORDER_LINE_WEIGHT * 0.8);
  circle(0, 0, size * 0.085);

  // Braided interlocking strapwork segments with alternating over-under crossings
  for (let i = 0; i < points; i++) {
    const a1 = rotBase + (TWO_PI * i) / points;
    const a2 = rotBase + (TWO_PI * ((i + 2) % points)) / points;
    const x1 = cos(a1) * rOuter;
    const y1 = sin(a1) * rOuter;
    const x2 = cos(a2) * rOuter;
    const y2 = sin(a2) * rOuter;

    // Beveled shadow pass
    if (!isMono) {
      const inkC = color(pal.ink);
      stroke(red(inkC), green(inkC), blue(inkC), 85);
      strokeWeight(STRAP_WIDTH + 2.5);
      line(
        x1 + STRAP_SHADOW_OFFSET,
        y1 + STRAP_SHADOW_OFFSET,
        x2 + STRAP_SHADOW_OFFSET,
        y2 + STRAP_SHADOW_OFFSET
      );
    }

    // Dark ink casing
    stroke(pal.ink);
    strokeWeight(STRAP_WIDTH);
    line(x1, y1, x2, y2);

    // Bright inner bevel ribbon
    stroke(i % 2 === 0 ? pal.bg : accC);
    strokeWeight(STRAP_WIDTH * 0.48);
    line(x1, y1, x2, y2);
  }

  // Optional structural grid overlay
  if (SHOW_GRID) {
    const inkC = color(pal.ink);
    stroke(red(inkC), green(inkC), blue(inkC), 90);
    strokeWeight(0.8);
    noFill();
    rect(-size * 0.5, -size * 0.5, size, size);
    line(-size * 0.5, 0, size * 0.5, 0);
    line(0, -size * 0.5, 0, size * 0.5);
  }

  pop();
}

function draw() {
  const pal = getPaletteColors();
  background(pal.bg);

  const innerW = max(120, width - PADDING * 2);
  const innerH = max(120, height - PADDING * 2);
  const effectiveTile = min(TILE_SIZE, innerH / BAND_ROWS);
  const bandHeight = effectiveTile * BAND_ROWS;
  const bandTop = PADDING + (innerH - bandHeight) * 0.5;

  // Clip strictly to frieze viewport
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(PADDING, PADDING, innerW, innerH);
  drawingContext.clip();

  // Subtle background border stripes framing the frieze
  stroke(pal.ink);
  strokeWeight(BORDER_LINE_WEIGHT * 1.4);
  line(PADDING, bandTop - 10, PADDING + innerW, bandTop - 10);
  line(PADDING, bandTop + bandHeight + 10, PADDING + innerW, bandTop + bandHeight + 10);
  strokeWeight(BORDER_LINE_WEIGHT * 0.7);
  line(PADDING, bandTop - 16, PADDING + innerW, bandTop - 16);
  line(PADDING, bandTop + bandHeight + 16, PADDING + innerW, bandTop + bandHeight + 16);

  const startIdx = floor(scrollX / effectiveTile) - 1;
  const endIdx = startIdx + ceil(innerW / effectiveTile) + 3;

  for (let row = 0; row < BAND_ROWS; row++) {
    const isMiddle = row === 1;
    const pts = isMiddle ? STAR_POINTS_B : STAR_POINTS_A;
    for (let idx = startIdx; idx <= endIdx; idx++) {
      const worldX = idx * effectiveTile + effectiveTile * 0.5;
      const screenX = PADDING + worldX - scrollX;
      const warp = sin(worldX * BASELINE_WARP_FREQ + row * 1.05) * BASELINE_WARP_AMP;
      const screenY = bandTop + row * effectiveTile + effectiveTile * 0.5 + warp;
      drawBraidedStar(screenX, screenY, effectiveTile * 0.94, pts, idx, row, pal);
    }
  }

  drawingContext.restore();

  // Paper-tooth grain overlay
  if (grainLayer && PALETTE_INDEX !== 6) {
    image(grainLayer, 0, 0);
  }

  // Outer aperture hairline
  const inkC = color(pal.ink);
  noFill();
  stroke(red(inkC), green(inkC), blue(inkC), FRAME_RULE_ALPHA);
  strokeWeight(1);
  rect(PADDING, PADDING, innerW, innerH);

  scrollX += SCROLL_SPEED;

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
