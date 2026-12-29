/**
 * Sweep-Line Horizon Hulls
 * Brainstorm ID: 1-10
 * Horizontal Suprematist scroll where orbiting invisible anchor points
 * are wrapped every frame by Andrew's monotone chain convex hull solver,
 * creating monumental paper-cut polygons, satellite triangles, and
 * hairline tension vectors across extreme negative space.
 * Version: 2026.12.29.16.15.00
 */

// --- Determinism ---
let SEED = 1010; // Default: 1010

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
  // Suprematist Construct
  ["#F2EDE4", "#1A1A1A", "#C83226", "#D9A434", "#2E4B73", "#8E8A82"],
  // Desert Modernism
  ["#F5EFE6", "#2B2118", "#C85A32", "#E2A748", "#4F6D6E", "#A69888"],
  // Nordic Ochre
  ["#ECEEE9", "#1E252B", "#B95835", "#D4B46A", "#466378", "#8C9694"],
  // Botanical Ink
  ["#F0ECE3", "#1A221D", "#9B3D2F", "#6B8E6E", "#2C4F5A", "#A89E8E"],
  // Evening Mineral
  ["#EAE6DF", "#1F1D2B", "#D15349", "#E5B25D", "#3D5A80", "#8D8B99"],
  // Grayscale
  ["#EAEAEA", "#181818", "#444444", "#737373", "#A3A3A3", "#C8C8C8"],
  // Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#FFFFFF", "#000000", "#000000"]
];

// --- Sketch Parameters ---
let SCROLL_SPEED = 1.15; // Default: 1.15
let CLUSTER_COUNT = 7; // Default: 7
let CLUSTER_MIN_POINTS = 5; // Default: 5
let CLUSTER_MAX_POINTS = 9; // Default: 9
let CLUSTER_MIN_RADIUS = 52; // Default: 52
let CLUSTER_MAX_RADIUS = 135; // Default: 135
let ORBIT_SPEED_MIN = 0.004; // Default: 0.004
let ORBIT_SPEED_MAX = 0.015; // Default: 0.015
let SATELLITE_COUNT_MIN = 1; // Default: 1
let SATELLITE_COUNT_MAX = 3; // Default: 3
let SATELLITE_DIST_MIN = 1.15; // Default: 1.15
let SATELLITE_DIST_MAX = 1.75; // Default: 1.75
let SATELLITE_SIZE_MIN = 12; // Default: 12
let SATELLITE_SIZE_MAX = 30; // Default: 30
let TENSION_LINE_WEIGHT = 1.0; // Default: 1.0
let HULL_STROKE_WEIGHT = 1.2; // Default: 1.2
let HORIZON_RATIO = 0.54; // Default: 0.54
let HORIZON_WEIGHT = 0.9; // Default: 0.9
let SPAWN_MARGIN = 220; // Default: 220
let GRAIN_DOT_COUNT = 1400; // Default: 1400
let GRAIN_ALPHA = 18; // Default: 18
let GRID_STEP = 60; // Default: 60
let SHADOW_OFFSET_X = 7; // Default: 7
let SHADOW_OFFSET_Y = 8; // Default: 8
let SHADOW_ALPHA = 28; // Default: 28
let ORBIT_RADIUS_FACTOR_MIN = 0.35; // Default: 0.35
let ORBIT_RADIUS_FACTOR_MAX = 1.0; // Default: 1.0
let CLUSTER_Y_MIN_FACTOR = 0.22; // Default: 0.22
let CLUSTER_Y_MAX_FACTOR = 0.78; // Default: 0.78
let ACCENT_BAR_LEN_MIN = 28; // Default: 28
let ACCENT_BAR_LEN_MAX = 85; // Default: 85
let ACCENT_BAR_THICK = 3.5; // Default: 3.5
let TWO_PI_VAL = 6.283185307179586; // Default: 6.283185307179586
let MIN_HULL_VERTICES = 3; // Default: 3
let ZERO_VAL = 0; // Default: 0
let ONE_VAL = 1; // Default: 1
let HALF_VAL = 0.5; // Default: 0.5
let TWO_VAL = 2; // Default: 2
let COLOR_START_INDEX = 2; // Default: 2
let SWEEP_TICK_SPACING = 120; // Default: 120
let SWEEP_TICK_HEIGHT = 10; // Default: 10
let SHADOW_BLEND_WEIGHT = 0.5; // Default: 0.5
let OUTLINE_ONLY_BW_INDEX = 6; // Default: 6

// --- Runtime State ---
let clusters = [];
let grainLayer = null;
let scrollOffset = 0;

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

function onPaletteChange() {
  buildGrainLayer();
}

function getActivePalette() {
  let pal = PALETTES[PALETTE_INDEX];
  let bgHex = INVERT_BG ? pal[1] : pal[0];
  let inkHex = INVERT_BG ? pal[0] : pal[1];
  return {
    bg: bgHex,
    ink: inkHex,
    accents: pal.slice(COLOR_START_INDEX)
  };
}

function buildGrainLayer() {
  if (width <= ZERO_VAL || height <= ZERO_VAL) return;
  grainLayer = createGraphics(width, height);
  grainLayer.clear();
  grainLayer.noStroke();
  let active = getActivePalette();
  let inkCol = color(active.ink);
  for (let i = ZERO_VAL; i < GRAIN_DOT_COUNT; i++) {
    let gx = random(width);
    let gy = random(height);
    let gs = random(ONE_VAL, TWO_VAL);
    grainLayer.fill(red(inkCol), green(inkCol), blue(inkCol), GRAIN_ALPHA);
    grainLayer.rect(gx, gy, gs, gs);
  }
}

function createCluster(spawnX, slotIndex) {
  let usableH = max(CLUSTER_MAX_RADIUS, height - PADDING * TWO_VAL);
  let yMin = PADDING + usableH * CLUSTER_Y_MIN_FACTOR;
  let yMax = PADDING + usableH * CLUSTER_Y_MAX_FACTOR;
  let baseRadius = random(CLUSTER_MIN_RADIUS, CLUSTER_MAX_RADIUS);
  let ptCount = floor(random(CLUSTER_MIN_POINTS, CLUSTER_MAX_POINTS + ONE_VAL));
  let speedFactor = map(baseRadius, CLUSTER_MIN_RADIUS, CLUSTER_MAX_RADIUS, 1.25, 0.72);
  let pts = [];
  for (let i = ZERO_VAL; i < ptCount; i++) {
    let baseAngle = (i / ptCount) * TWO_PI_VAL + random(-0.25, 0.25);
    let rx = baseRadius * random(ORBIT_RADIUS_FACTOR_MIN, ORBIT_RADIUS_FACTOR_MAX);
    let ry = baseRadius * random(ORBIT_RADIUS_FACTOR_MIN, ORBIT_RADIUS_FACTOR_MAX) * random(0.55, 1.1);
    let orbitSpeed = random(ORBIT_SPEED_MIN, ORBIT_SPEED_MAX) * (random() < HALF_VAL ? ONE_VAL : -ONE_VAL);
    pts.push({
      angle: baseAngle,
      rx: rx,
      ry: ry,
      speed: orbitSpeed,
      wobblePhase: random(TWO_PI_VAL),
      wobbleAmp: random(0.08, 0.22)
    });
  }

  let satCount = floor(random(SATELLITE_COUNT_MIN, SATELLITE_COUNT_MAX + ONE_VAL));
  let satellites = [];
  for (let s = ZERO_VAL; s < satCount; s++) {
    satellites.push({
      angle: random(TWO_PI_VAL),
      dist: baseRadius * random(SATELLITE_DIST_MIN, SATELLITE_DIST_MAX),
      size: random(SATELLITE_SIZE_MIN, SATELLITE_SIZE_MAX),
      spin: random(0.002, 0.01) * (random() < HALF_VAL ? ONE_VAL : -ONE_VAL),
      rot: random(TWO_PI_VAL),
      colorOffset: floor(random(4)),
      barLen: random(ACCENT_BAR_LEN_MIN, ACCENT_BAR_LEN_MAX),
      hasBar: random() < 0.55
    });
  }

  return {
    x: spawnX,
    y: random(yMin, yMax),
    baseRadius: baseRadius,
    speedFactor: speedFactor,
    tilt: random(-0.35, 0.35),
    pts: pts,
    satellites: satellites,
    colorIndex: (slotIndex + floor(random(4))) % 4,
    anchorIndex: floor(random(ptCount)),
    isHollow: random() < 0.24
  };
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);
  scrollOffset = ZERO_VAL;
  clusters = [];

  let spanW = width + SPAWN_MARGIN * TWO_VAL;
  let spacing = spanW / CLUSTER_COUNT;
  for (let i = ZERO_VAL; i < CLUSTER_COUNT; i++) {
    let cx = -SPAWN_MARGIN + i * spacing + random(-spacing * 0.2, spacing * 0.2);
    clusters.push(createCluster(cx, i));
  }

  buildGrainLayer();
}

function crossProduct(o, a, b) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function computeConvexHull(rawPoints) {
  let pts = rawPoints.slice().sort(function (a, b) {
    return a.x === b.x ? a.y - b.y : a.x - b.x;
  });
  if (pts.length <= TWO_VAL) return pts;

  let lower = [];
  for (let i = ZERO_VAL; i < pts.length; i++) {
    while (lower.length >= TWO_VAL && crossProduct(lower[lower.length - TWO_VAL], lower[lower.length - ONE_VAL], pts[i]) <= ZERO_VAL) {
      lower.pop();
    }
    lower.push(pts[i]);
  }

  let upper = [];
  for (let j = pts.length - ONE_VAL; j >= ZERO_VAL; j--) {
    while (upper.length >= TWO_VAL && crossProduct(upper[upper.length - TWO_VAL], upper[upper.length - ONE_VAL], pts[j]) <= ZERO_VAL) {
      upper.pop();
    }
    upper.push(pts[j]);
  }

  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

function drawGridOverlay(inkHex) {
  if (!SHOW_GRID) return;
  let inkCol = color(inkHex);
  stroke(red(inkCol), green(inkCol), blue(inkCol), 38);
  strokeWeight(0.75);
  for (let x = PADDING; x <= width - PADDING; x += GRID_STEP) {
    line(x, PADDING, x, height - PADDING);
  }
  for (let y = PADDING; y <= height - PADDING; y += GRID_STEP) {
    line(PADDING, y, width - PADDING, y);
  }
}

function drawHorizonDatum(inkHex) {
  let hy = height * HORIZON_RATIO;
  let inkCol = color(inkHex);
  stroke(red(inkCol), green(inkCol), blue(inkCol), 140);
  strokeWeight(HORIZON_WEIGHT);
  line(PADDING, hy, width - PADDING, hy);

  let offset = scrollOffset % SWEEP_TICK_SPACING;
  for (let tx = width - PADDING - offset; tx >= PADDING; tx -= SWEEP_TICK_SPACING) {
    line(tx, hy - SWEEP_TICK_HEIGHT * HALF_VAL, tx, hy + SWEEP_TICK_HEIGHT * HALF_VAL);
  }
}

function draw() {
  let active = getActivePalette();
  background(active.bg);

  scrollOffset += SCROLL_SPEED;

  // Clip content cleanly inside padded frame
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(PADDING, PADDING, width - PADDING * TWO_VAL, height - PADDING * TWO_VAL);
  drawingContext.clip();

  drawGridOverlay(active.ink);
  drawHorizonDatum(active.ink);

  let inkCol = color(active.ink);
  let bwMode = PALETTE_INDEX === OUTLINE_ONLY_BW_INDEX;

  for (let i = ZERO_VAL; i < clusters.length; i++) {
    let cl = clusters[i];
    cl.x -= SCROLL_SPEED * cl.speedFactor;

    if (cl.x < -SPAWN_MARGIN) {
      let maxRight = width;
      for (let k = ZERO_VAL; k < clusters.length; k++) {
        if (clusters[k].x > maxRight) maxRight = clusters[k].x;
      }
      let nextX = max(width + SPAWN_MARGIN, maxRight + (width + SPAWN_MARGIN) / CLUSTER_COUNT * random(0.75, 1.15));
      clusters[i] = createCluster(nextX, i);
      cl = clusters[i];
    }

    let worldPts = [];
    let cosT = cos(cl.tilt);
    let sinT = sin(cl.tilt);
    for (let p = ZERO_VAL; p < cl.pts.length; p++) {
      let pt = cl.pts[p];
      pt.angle += pt.speed;
      let pulse = ONE_VAL + sin(frameCount * 0.02 + pt.wobblePhase) * pt.wobbleAmp;
      let lx = cos(pt.angle) * pt.rx * pulse;
      let ly = sin(pt.angle) * pt.ry * pulse;
      let wx = cl.x + lx * cosT - ly * sinT;
      let wy = cl.y + lx * sinT + ly * cosT;
      worldPts.push({ x: wx, y: wy });
    }

    let hull = computeConvexHull(worldPts);
    if (hull.length < MIN_HULL_VERTICES) continue;

    let fillHex = active.accents[cl.colorIndex % active.accents.length];
    let isBgMatch = fillHex.toLowerCase() === active.bg.toLowerCase();

    // Soft cast paper shadow
    if (!bwMode && !cl.isHollow) {
      noStroke();
      fill(red(inkCol), green(inkCol), blue(inkCol), SHADOW_ALPHA);
      beginShape();
      for (let h = ZERO_VAL; h < hull.length; h++) {
        vertex(hull[h].x + SHADOW_OFFSET_X, hull[h].y + SHADOW_OFFSET_Y);
      }
      endShape(CLOSE);
    }

    // Internal hairline triangulation radiating from anchor point
    let anchor = hull[cl.anchorIndex % hull.length];
    stroke(red(inkCol), green(inkCol), blue(inkCol), bwMode ? 255 : 110);
    strokeWeight(TENSION_LINE_WEIGHT * 0.8);
    if (cl.isHollow) {
      noFill();
    } else {
      fill(fillHex);
    }

    beginShape();
    for (let h = ZERO_VAL; h < hull.length; h++) {
      vertex(hull[h].x, hull[h].y);
    }
    endShape(CLOSE);

    // Subtle suprematist crease lines inside polygon
    stroke(
      isBgMatch || cl.isHollow ? red(inkCol) : 255,
      isBgMatch || cl.isHollow ? green(inkCol) : 255,
      isBgMatch || cl.isHollow ? blue(inkCol) : 255,
      bwMode ? 255 : 75
    );
    strokeWeight(TENSION_LINE_WEIGHT * 0.7);
    for (let h = ZERO_VAL; h < hull.length; h += TWO_VAL) {
      line(anchor.x, anchor.y, hull[h].x, hull[h].y);
    }

    // Crisp outer edge
    stroke(active.ink);
    strokeWeight(HULL_STROKE_WEIGHT);
    noFill();
    beginShape();
    for (let h = ZERO_VAL; h < hull.length; h++) {
      vertex(hull[h].x, hull[h].y);
    }
    endShape(CLOSE);

    // Satellites & tension vectors
    for (let s = ZERO_VAL; s < cl.satellites.length; s++) {
      let sat = cl.satellites[s];
      sat.angle += sat.spin;
      sat.rot += sat.spin * TWO_VAL;
      let sx = cl.x + cos(sat.angle) * sat.dist;
      let sy = cl.y + sin(sat.angle) * sat.dist * 0.78;
      let nearest = hull[s % hull.length];

      // Tension vector line connecting hull to satellite
      stroke(red(inkCol), green(inkCol), blue(inkCol), bwMode ? 255 : 170);
      strokeWeight(TENSION_LINE_WEIGHT);
      line(nearest.x, nearest.y, sx, sy);

      // Satellite sharp triangle
      let satHex = active.accents[(cl.colorIndex + sat.colorOffset + ONE_VAL) % active.accents.length];
      push();
      translate(sx, sy);
      rotate(sat.rot);
      fill(bwMode ? active.ink : satHex);
      stroke(active.ink);
      strokeWeight(ONE_VAL);
      triangle(
        -sat.size * HALF_VAL,
        sat.size * 0.42,
        sat.size * 0.65,
        ZERO_VAL,
        -sat.size * 0.25,
        -sat.size * 0.48
      );
      if (sat.hasBar) {
        noStroke();
        fill(active.ink);
        rect(-sat.barLen * HALF_VAL, sat.size * 0.65, sat.barLen, ACCENT_BAR_THICK);
      }
      pop();
    }
  }

  // Subtle matte paper grain overlay
  if (grainLayer && !bwMode) {
    image(grainLayer, ZERO_VAL, ZERO_VAL);
  }

  drawingContext.restore();

  // Outer museum border
  noFill();
  stroke(active.ink);
  strokeWeight(ONE_VAL);
  rect(PADDING, PADDING, width - PADDING * TWO_VAL, height - PADDING * TWO_VAL);

  if (SAVE_FRAMES) {
    saveCanvas("frames/" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > ZERO_VAL && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}
