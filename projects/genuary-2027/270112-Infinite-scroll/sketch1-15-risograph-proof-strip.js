/**
 * Risograph Proof Strip
 * Brainstorm ID: 1-15
 * Vertical scroll framed as a continuous risograph press proof sheet, bound by
 * the strict wildcard constraint: STRICTLY 3 FLAT INKS WITH ZERO BLENDING/ALPHA.
 * Optical overprint emerges purely through rotated halftone dot screens and
 * intentional 2-4 px sinusoidal registration drift.
 * Version: 2026.12.29.16.15.00
 */

// --- Determinism ---
let SEED = 1015; // Default: 1015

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
// Each palette provides: [paperBg, ink1, ink2, ink3]
let PALETTE_INDEX = 0; // Default: 0
let PALETTES = [
  // Riso Coral / Teal / Indigo
  ["#F4EFE6", "#FF5C58", "#00898A", "#222A54"],
  // Riso Sunflower / Kelly / Violet
  ["#F5F0E3", "#E8A425", "#1F8A5B", "#402E6B"],
  // Riso Fluorescent Red / Blue / Charcoal
  ["#F2ECE4", "#E63E4D", "#1E66A8", "#1F2024"],
  // Riso Peach / Cobalt / Forest
  ["#F3EDE2", "#E87A54", "#2B56A1", "#204E3A"],
  // Riso Brick / Ochre / Slate
  ["#EFEAE0", "#C44536", "#D9A13B", "#2F3D4C"],
  // Grayscale
  ["#EFEFEF", "#A3A3A3", "#595959", "#141414"],
  // Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000"]
];

// --- Sketch Parameters ---
let SCROLL_SPEED = 1.65; // Default: 1.65
let BAND_HEIGHT = 180; // Default: 180
let BAND_COUNT = 8; // Default: 8
let DOT_SPACING = 8; // Default: 8
let DOT_RADIUS_LARGE = 2.6; // Default: 2.6
let DOT_RADIUS_MED = 2.0; // Default: 2.0
let DOT_RADIUS_SMALL = 1.45; // Default: 1.45
let DRIFT_AMP_X = 3.2; // Default: 3.2
let DRIFT_AMP_Y = 2.8; // Default: 2.8
let DRIFT_FREQ_1 = 0.025; // Default: 0.025
let DRIFT_FREQ_2 = 0.037; // Default: 0.037
let DRIFT_FREQ_3 = 0.019; // Default: 0.019
let SHAPE_STROKE_WEIGHT = 1.5; // Default: 1.5
let REG_MARK_SIZE = 10; // Default: 10
let GRID_STEP = 60; // Default: 60
let ZERO_VAL = 0; // Default: 0
let ONE_VAL = 1; // Default: 1
let TWO_VAL = 2; // Default: 2
let HALF_VAL = 0.5; // Default: 0.5
let BW_INDEX = 6; // Default: 6

// --- Runtime State ---
let bands = [];
let scrollYOffset = 0;
let bandSeq = 0;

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
  if (INVERT_BG) {
    return {
      paper: pal[3],
      ink1: pal[1],
      ink2: pal[2],
      ink3: pal[0]
    };
  }
  return {
    paper: pal[0],
    ink1: pal[1],
    ink2: pal[2],
    ink3: pal[3]
  };
}

function createBand(idx) {
  let innerW = max(200, width - PADDING * TWO_VAL);
  let shapes = [];
  let shapeCount = 3;
  for (let i = ZERO_VAL; i < shapeCount; i++) {
    let kind = floor(random(4));
    let sx = PADDING + innerW * random(0.18, 0.82);
    let sy = random(BAND_HEIGHT * 0.2, BAND_HEIGHT * 0.8);
    let sw = random(innerW * 0.16, innerW * 0.34);
    let sh = random(BAND_HEIGHT * 0.38, BAND_HEIGHT * 0.72);
    let inkSlot = (i + idx) % 3;
    let isSolid = random() < 0.32;
    shapes.push({
      kind: kind,
      x: sx,
      y: sy,
      w: sw,
      h: sh,
      inkSlot: inkSlot,
      isSolid: isSolid,
      angle: random(-0.28, 0.28)
    });
  }
  return {
    id: idx,
    shapes: shapes
  };
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);
  bands = [];
  bandSeq = ZERO_VAL;
  scrollYOffset = ZERO_VAL;

  for (let i = ZERO_VAL; i < BAND_COUNT; i++) {
    bands.push(createBand(bandSeq));
    bandSeq++;
  }
}

function pointInShape(px, py, sh) {
  let dx = px - sh.x;
  let dy = py - sh.y;
  let ca = cos(-sh.angle);
  let sa = sin(-sh.angle);
  let lx = dx * ca - dy * sa;
  let ly = dx * sa + dy * ca;
  let hw = sh.w * HALF_VAL;
  let hh = sh.h * HALF_VAL;

  if (sh.kind === ZERO_VAL) {
    // Circle
    let r = min(hw, hh);
    return lx * lx + ly * ly <= r * r;
  } else if (sh.kind === ONE_VAL) {
    // Notched rectangle
    if (abs(lx) > hw || abs(ly) > hh) return false;
    if (lx > hw * 0.45 && ly < -hh * 0.35) return false;
    return true;
  } else if (sh.kind === TWO_VAL) {
    // Tapered chevron
    if (abs(lx) > hw || abs(ly) > hh) return false;
    let shift = abs(lx) * 0.55;
    return abs(ly + shift - hh * 0.25) < hh * 0.48;
  } else {
    // Bold quarter wedge / diagonal slab
    if (abs(lx) > hw || abs(ly) > hh) return false;
    return lx / max(1, hw) + ly / max(1, hh) < 0.35;
  }
}

function drawSolidShape(sh, colHex, ox, oy) {
  fill(colHex);
  noStroke();
  push();
  translate(sh.x + ox, sh.y + oy);
  rotate(sh.angle);
  let hw = sh.w * HALF_VAL;
  let hh = sh.h * HALF_VAL;
  if (sh.kind === ZERO_VAL) {
    let d = min(sh.w, sh.h);
    ellipse(ZERO_VAL, ZERO_VAL, d, d);
  } else if (sh.kind === ONE_VAL) {
    beginShape();
    vertex(-hw, -hh);
    vertex(hw * 0.45, -hh);
    vertex(hw * 0.45, -hh * 0.35);
    vertex(hw, -hh * 0.35);
    vertex(hw, hh);
    vertex(-hw, hh);
    endShape(CLOSE);
  } else if (sh.kind === TWO_VAL) {
    beginShape();
    vertex(-hw, -hh * 0.2);
    vertex(ZERO_VAL, -hh * 0.75);
    vertex(hw, -hh * 0.2);
    vertex(hw, hh * 0.4);
    vertex(ZERO_VAL, -hh * 0.12);
    vertex(-hw, hh * 0.4);
    endShape(CLOSE);
  } else {
    triangle(-hw, -hh, hw, -hh, -hw, hh);
  }
  pop();
}

function drawHalftoneShape(sh, colHex, ox, oy, screenAngleDeg, dotRadius) {
  noStroke();
  fill(colHex);
  let pad = max(sh.w, sh.h) * 0.65;
  let xMin = sh.x - pad;
  let xMax = sh.x + pad;
  let yMin = sh.y - pad;
  let yMax = sh.y + pad;

  let ang = radians(screenAngleDeg);
  let ca = cos(ang);
  let sa = sin(ang);
  let d = dotRadius * TWO_VAL;

  for (let gx = xMin; gx <= xMax; gx += DOT_SPACING) {
    for (let gy = yMin; gy <= yMax; gy += DOT_SPACING) {
      let rx = (gx - sh.x) * ca - (gy - sh.y) * sa + sh.x;
      let ry = (gx - sh.x) * sa + (gy - sh.y) * ca + sh.y;
      if (pointInShape(rx, ry, sh)) {
        ellipse(rx + ox, ry + oy, d, d);
      }
    }
  }
}

function drawRegistrationMarks(colHex) {
  stroke(colHex);
  strokeWeight(ONE_VAL);
  noFill();
  let marks = [
    { x: PADDING + 16, y: PADDING + 16 },
    { x: width - PADDING - 16, y: PADDING + 16 },
    { x: PADDING + 16, y: height - PADDING - 16 },
    { x: width - PADDING - 16, y: height - PADDING - 16 }
  ];
  for (let i = ZERO_VAL; i < marks.length; i++) {
    let m = marks[i];
    line(m.x - REG_MARK_SIZE, m.y, m.x + REG_MARK_SIZE, m.y);
    line(m.x, m.y - REG_MARK_SIZE, m.x, m.y + REG_MARK_SIZE);
    ellipse(m.x, m.y, REG_MARK_SIZE * 0.9, REG_MARK_SIZE * 0.9);
  }
}

function draw() {
  let pal = getActivePalette();
  let bwMode = PALETTE_INDEX === BW_INDEX;
  background(pal.paper);

  scrollYOffset += SCROLL_SPEED;
  if (scrollYOffset >= BAND_HEIGHT) {
    scrollYOffset -= BAND_HEIGHT;
    bands.shift();
    bands.push(createBand(bandSeq));
    bandSeq++;
  }

  // Strictly flat 3-ink sinusoidal registration drifts (zero alpha/blending)
  let drifts = [
    {
      col: pal.ink1,
      dx: sin(frameCount * DRIFT_FREQ_1) * DRIFT_AMP_X,
      dy: cos(frameCount * DRIFT_FREQ_1 * 0.8) * DRIFT_AMP_Y,
      angle: 15,
      dotR: DOT_RADIUS_LARGE
    },
    {
      col: pal.ink2,
      dx: cos(frameCount * DRIFT_FREQ_2) * DRIFT_AMP_X,
      dy: sin(frameCount * DRIFT_FREQ_2 * 0.9) * DRIFT_AMP_Y,
      angle: 45,
      dotR: DOT_RADIUS_MED
    },
    {
      col: pal.ink3,
      dx: sin(frameCount * DRIFT_FREQ_3 + 1.4) * DRIFT_AMP_X,
      dy: cos(frameCount * DRIFT_FREQ_3 + 0.7) * DRIFT_AMP_Y,
      angle: 75,
      dotR: DOT_RADIUS_SMALL
    }
  ];

  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(PADDING, PADDING, width - PADDING * TWO_VAL, height - PADDING * TWO_VAL);
  drawingContext.clip();

  if (SHOW_GRID) {
    stroke(pal.ink3);
    strokeWeight(0.5);
    for (let x = PADDING; x <= width - PADDING; x += GRID_STEP) {
      line(x, PADDING, x, height - PADDING);
    }
    for (let y = PADDING; y <= height - PADDING; y += GRID_STEP) {
      line(PADDING, y, width - PADDING, y);
    }
  }

  // Render strictly 3 ink passes: Pass 0 (ink1), Pass 1 (ink2), Pass 2 (ink3)
  for (let pass = ZERO_VAL; pass < 3; pass++) {
    let dr = drifts[pass];
    for (let b = ZERO_VAL; b < bands.length; b++) {
      let band = bands[b];
      let baseY = PADDING + b * BAND_HEIGHT - scrollYOffset;
      if (baseY > height - PADDING + BAND_HEIGHT || baseY < PADDING - BAND_HEIGHT * TWO_VAL) continue;

      push();
      translate(ZERO_VAL, baseY);

      // Subtle flat band rule in ink3
      if (pass === TWO_VAL) {
        stroke(dr.col);
        strokeWeight(ONE_VAL);
        line(PADDING, ZERO_VAL, width - PADDING, ZERO_VAL);
      }

      for (let s = ZERO_VAL; s < band.shapes.length; s++) {
        let sh = band.shapes[s];
        if (sh.inkSlot === pass) {
          if (sh.isSolid && !bwMode) {
            drawSolidShape(sh, dr.col, dr.dx, dr.dy);
          } else {
            drawHalftoneShape(sh, dr.col, dr.dx, dr.dy, dr.angle, dr.dotR);
          }
        }
      }
      pop();
    }
  }

  drawRegistrationMarks(pal.ink3);
  drawingContext.restore();

  // Sharp outer press sheet frame
  noFill();
  stroke(pal.ink3);
  strokeWeight(SHAPE_STROKE_WEIGHT);
  rect(PADDING, PADDING, width - PADDING * TWO_VAL, height - PADDING * TWO_VAL);

  if (SAVE_FRAMES) {
    saveCanvas("frames/" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > ZERO_VAL && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}
