/**
 * Verlet Hanging Banners
 * Brainstorm ID: 1-14
 * Horizontal processional scroll inspired by the Bayeux Tapestry and street
 * banners. An endless overhead rail glides rightward, trailing vertical fabric
 * ribbons simulated via Verlet integration chains with distance constraints
 * and sinusoidal wind gusts, adorned with geometric emblems and stitched borders.
 * Version: 2026.12.29.16.15.00
 */

// --- Determinism ---
let SEED = 1014; // Default: 1014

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
  // Bayeux Tapestry
  ["#EFE7D8", "#241F1B", "#9E342A", "#2C4C6E", "#C9963B", "#526B55"],
  // Venetian Festival
  ["#F2ECE1", "#1E1B1A", "#B84231", "#2B5B6C", "#D9A441", "#7E5248"],
  // Kyoto Indigo
  ["#ECEAE4", "#1A1F26", "#2B4666", "#8C3B32", "#C49A47", "#4D6960"],
  // Ochre Procession
  ["#F3ECE0", "#211C18", "#B35932", "#47594A", "#D6AE4F", "#3A4D63"],
  // Terracotta Plaster
  ["#EBE3D7", "#1F1B1A", "#A84A38", "#354F5E", "#CFA14E", "#75685D"],
  // Grayscale
  ["#ECECEC", "#181818", "#484848", "#737373", "#9E9E9E", "#C4C4C4"],
  // Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#FFFFFF", "#000000", "#FFFFFF"]
];

// --- Sketch Parameters ---
let SCROLL_SPEED = 1.45; // Default: 1.45
let RAIL_Y_RATIO = 0.16; // Default: 0.16
let RAIL_THICKNESS = 5; // Default: 5
let BANNER_COUNT = 8; // Default: 8
let BANNER_WIDTH_MIN = 54; // Default: 54
let BANNER_WIDTH_MAX = 82; // Default: 82
let SEGMENT_LEN = 26; // Default: 26
let SEGMENT_COUNT_MIN = 11; // Default: 11
let SEGMENT_COUNT_MAX = 18; // Default: 18
let VERLET_DAMPING = 0.94; // Default: 0.94
let GRAVITY = 0.42; // Default: 0.42
let WIND_BASE = 0.28; // Default: 0.28
let WIND_GUST_AMP = 0.45; // Default: 0.45
let WIND_FREQ_TIME = 0.035; // Default: 0.035
let WIND_FREQ_SPACE = 0.014; // Default: 0.014
let CONSTRAINT_ITERS = 6; // Default: 6
let SHADOW_OFFSET_X = 12; // Default: 12
let SHADOW_OFFSET_Y = 14; // Default: 14
let SHADOW_ALPHA = 24; // Default: 24
let STITCH_DASH = 5; // Default: 5
let SPAWN_PAD = 140; // Default: 140
let GRID_STEP = 60; // Default: 60
let ZERO_VAL = 0; // Default: 0
let ONE_VAL = 1; // Default: 1
let TWO_VAL = 2; // Default: 2
let HALF_VAL = 0.5; // Default: 0.5
let BW_INDEX = 6; // Default: 6
let EMBLEM_COUNT = 4; // Default: 4

// --- Runtime State ---
let banners = [];
let railY = 120;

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
    ink: INVERT_BG ? pal[0] : pal[1],
    accents: pal.slice(TWO_VAL)
  };
}

function createBanner(anchorX, idx) {
  let segCount = floor(random(SEGMENT_COUNT_MIN, SEGMENT_COUNT_MAX + ONE_VAL));
  let bWidth = random(BANNER_WIDTH_MIN, BANNER_WIDTH_MAX);
  let nodes = [];
  for (let i = ZERO_VAL; i < segCount; i++) {
    let ny = railY + i * SEGMENT_LEN;
    nodes.push({
      x: anchorX,
      y: ny,
      ox: anchorX - random(0.2, 1.1),
      oy: ny
    });
  }
  return {
    anchorX: anchorX,
    width: bWidth,
    nodes: nodes,
    colorIdx: (idx + floor(random(4))) % 4,
    trimIdx: (idx + 2) % 4,
    emblem: idx % EMBLEM_COUNT,
    massScale: random(0.8, 1.25),
    tailType: idx % 3,
    phase: random(TWO_PI)
  };
}

function resetBanner(b, newX, idx) {
  b.anchorX = newX;
  b.colorIdx = (idx + floor(random(4))) % 4;
  b.trimIdx = (idx + 2) % 4;
  b.emblem = floor(random(EMBLEM_COUNT));
  b.tailType = floor(random(3));
  for (let i = ZERO_VAL; i < b.nodes.length; i++) {
    let ny = railY + i * SEGMENT_LEN;
    b.nodes[i].x = newX;
    b.nodes[i].y = ny;
    b.nodes[i].ox = newX;
    b.nodes[i].oy = ny;
  }
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);
  railY = PADDING + (height - PADDING * TWO_VAL) * RAIL_Y_RATIO;
  banners = [];

  let totalSpan = width + SPAWN_PAD * TWO_VAL;
  let spacing = totalSpan / BANNER_COUNT;
  for (let i = ZERO_VAL; i < BANNER_COUNT; i++) {
    let bx = -SPAWN_PAD + i * spacing + random(-12, 12);
    banners.push(createBanner(bx, i));
  }
}

function updateBannerPhysics(b) {
  b.anchorX += SCROLL_SPEED;
  let nodes = b.nodes;

  // Pin top node to sliding overhead rail
  nodes[ZERO_VAL].x = b.anchorX;
  nodes[ZERO_VAL].y = railY;
  nodes[ZERO_VAL].ox = b.anchorX - SCROLL_SPEED;
  nodes[ZERO_VAL].oy = railY;

  for (let i = ONE_VAL; i < nodes.length; i++) {
    let nd = nodes[i];
    let vx = (nd.x - nd.ox) * VERLET_DAMPING;
    let vy = (nd.y - nd.oy) * VERLET_DAMPING;
    nd.ox = nd.x;
    nd.oy = nd.y;

    let windWave = sin(frameCount * WIND_FREQ_TIME + nd.x * WIND_FREQ_SPACE + i * 0.25 + b.phase);
    let gust = (WIND_BASE + windWave * WIND_GUST_AMP) / b.massScale;

    nd.x += vx + gust;
    nd.y += vy + GRAVITY * b.massScale;
  }

  // Distance constraints
  for (let it = ZERO_VAL; it < CONSTRAINT_ITERS; it++) {
    nodes[ZERO_VAL].x = b.anchorX;
    nodes[ZERO_VAL].y = railY;

    for (let i = ZERO_VAL; i < nodes.length - ONE_VAL; i++) {
      let a = nodes[i];
      let c = nodes[i + ONE_VAL];
      let dx = c.x - a.x;
      let dy = c.y - a.y;
      let d = sqrt(dx * dx + dy * dy);
      if (d < 0.0001) continue;
      let diff = (SEGMENT_LEN - d) / d;
      if (i === ZERO_VAL) {
        c.x += dx * diff;
        c.y += dy * diff;
      } else {
        a.x -= dx * diff * HALF_VAL;
        a.y -= dy * diff * HALF_VAL;
        c.x += dx * diff * HALF_VAL;
        c.y += dy * diff * HALF_VAL;
      }
    }
  }
}

function drawBannerShape(b, pal, bwMode) {
  let nodes = b.nodes;
  let hw = b.width * HALF_VAL;
  let leftPts = [];
  let rightPts = [];

  for (let i = ZERO_VAL; i < nodes.length; i++) {
    let taper = i === nodes.length - ONE_VAL && b.tailType === ONE_VAL ? 0.25 : ONE_VAL;
    let wAt = hw * taper;
    leftPts.push({ x: nodes[i].x - wAt, y: nodes[i].y });
    rightPts.push({ x: nodes[i].x + wAt, y: nodes[i].y });
  }

  let inkCol = color(pal.ink);
  let bodyHex = pal.accents[b.colorIdx % pal.accents.length];
  let trimHex = pal.accents[b.trimIdx % pal.accents.length];

  // Soft cast shadow against plaster background
  if (!bwMode) {
    noStroke();
    fill(red(inkCol), green(inkCol), blue(inkCol), SHADOW_ALPHA);
    beginShape();
    for (let i = ZERO_VAL; i < leftPts.length; i++) {
      vertex(leftPts[i].x + SHADOW_OFFSET_X, leftPts[i].y + SHADOW_OFFSET_Y);
    }
    for (let i = rightPts.length - ONE_VAL; i >= ZERO_VAL; i--) {
      vertex(rightPts[i].x + SHADOW_OFFSET_X, rightPts[i].y + SHADOW_OFFSET_Y);
    }
    endShape(CLOSE);
  }

  // Main cloth polygon
  fill(bwMode ? pal.bg : bodyHex);
  stroke(pal.ink);
  strokeWeight(1.25);
  beginShape();
  for (let i = ZERO_VAL; i < leftPts.length; i++) {
    vertex(leftPts[i].x, leftPts[i].y);
  }
  if (b.tailType === ZERO_VAL) {
    let last = nodes[nodes.length - ONE_VAL];
    vertex(last.x, last.y - SEGMENT_LEN * 0.85);
  }
  for (let i = rightPts.length - ONE_VAL; i >= ZERO_VAL; i--) {
    vertex(rightPts[i].x, rightPts[i].y);
  }
  endShape(CLOSE);

  // Stitched inner border dashes
  stroke(bwMode ? pal.ink : trimHex);
  strokeWeight(1.1);
  for (let i = ZERO_VAL; i < nodes.length - ONE_VAL; i++) {
    if (i % TWO_VAL === ZERO_VAL) {
      line(
        leftPts[i].x + STITCH_DASH,
        leftPts[i].y + 4,
        leftPts[i + ONE_VAL].x + STITCH_DASH,
        leftPts[i + ONE_VAL].y - 4
      );
      line(
        rightPts[i].x - STITCH_DASH,
        rightPts[i].y + 4,
        rightPts[i + ONE_VAL].x - STITCH_DASH,
        rightPts[i + ONE_VAL].y - 4
      );
    }
  }

  // Geometric emblem centered on upper-middle banner section
  let emIdx = min(4, nodes.length - 3);
  let emNode = nodes[emIdx];
  let emNext = nodes[emIdx + ONE_VAL];
  let emAngle = atan2(emNext.y - emNode.y, emNext.x - emNode.x) - HALF_PI;
  let emSz = b.width * 0.38;

  push();
  translate(emNode.x, emNode.y);
  rotate(emAngle);
  fill(bwMode ? pal.ink : pal.bg);
  stroke(pal.ink);
  strokeWeight(1.0);
  if (b.emblem === ZERO_VAL) {
    // Diamond seal
    quad(ZERO_VAL, -emSz, emSz * 0.8, ZERO_VAL, ZERO_VAL, emSz, -emSz * 0.8, ZERO_VAL);
  } else if (b.emblem === ONE_VAL) {
    // Concentric roundel
    ellipse(ZERO_VAL, ZERO_VAL, emSz * 1.65, emSz * 1.65);
    fill(bwMode ? pal.bg : trimHex);
    ellipse(ZERO_VAL, ZERO_VAL, emSz * 0.78, emSz * 0.78);
  } else if (b.emblem === TWO_VAL) {
    // Crossed bars
    rect(-emSz * 0.7, -emSz * 0.22, emSz * 1.4, emSz * 0.44);
    rect(-emSz * 0.22, -emSz * 0.7, emSz * 0.44, emSz * 1.4);
  } else {
    // Heraldic chevron
    triangle(-emSz * 0.8, emSz * 0.5, ZERO_VAL, -emSz * 0.65, emSz * 0.8, emSz * 0.5);
  }
  pop();

  // Brass hanging ring at rail junction
  fill(pal.ink);
  noStroke();
  ellipse(b.anchorX, railY, 8, 8);
  fill(pal.bg);
  ellipse(b.anchorX, railY, 3.2, 3.2);
}

function draw() {
  let pal = getActivePalette();
  let bwMode = PALETTE_INDEX === BW_INDEX;
  background(pal.bg);

  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(PADDING, PADDING, width - PADDING * TWO_VAL, height - PADDING * TWO_VAL);
  drawingContext.clip();

  if (SHOW_GRID) {
    let inkCol = color(pal.ink);
    stroke(red(inkCol), green(inkCol), blue(inkCol), 28);
    strokeWeight(0.6);
    for (let x = PADDING; x <= width - PADDING; x += GRID_STEP) {
      line(x, PADDING, x, height - PADDING);
    }
    for (let y = PADDING; y <= height - PADDING; y += GRID_STEP) {
      line(PADDING, y, width - PADDING, y);
    }
  }

  // Subtle horizontal plaster datum band
  if (!bwMode) {
    let inkCol = color(pal.ink);
    noStroke();
    fill(red(inkCol), green(inkCol), blue(inkCol), 12);
    rect(PADDING, railY + 26, width - PADDING * TWO_VAL, 2);
  }

  // Update & recycle banners moving rightward
  for (let i = ZERO_VAL; i < banners.length; i++) {
    let b = banners[i];
    updateBannerPhysics(b);

    if (b.anchorX > width + SPAWN_PAD) {
      let minLeft = ZERO_VAL;
      for (let k = ZERO_VAL; k < banners.length; k++) {
        if (banners[k].anchorX < minLeft) minLeft = banners[k].anchorX;
      }
      let recycleX = min(-SPAWN_PAD, minLeft - (width + SPAWN_PAD * TWO_VAL) / BANNER_COUNT);
      resetBanner(b, recycleX, i);
    }
  }

  // Overhead continuous iron rail
  noStroke();
  fill(pal.ink);
  rect(PADDING, railY - RAIL_THICKNESS * HALF_VAL, width - PADDING * TWO_VAL, RAIL_THICKNESS);

  // Render hanging fabric banners
  for (let i = ZERO_VAL; i < banners.length; i++) {
    drawBannerShape(banners[i], pal, bwMode);
  }

  drawingContext.restore();

  // Outer museum frame
  noFill();
  stroke(pal.ink);
  strokeWeight(ONE_VAL);
  rect(PADDING, PADDING, width - PADDING * TWO_VAL, height - PADDING * TWO_VAL);

  if (SAVE_FRAMES) {
    saveCanvas("frames/" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > ZERO_VAL && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}
