/**
 * Sketch 2-6: Chinese South-Pointing Chariot Differential
 * Description: Heading-preserving differential gear pathfinder keeping a single
 *   bronze pointer locked dead south across an uncleared rice-paper palimpsest
 *   of meandering wheel tracks and vermilion direction ticks.
 * Version: 2026.12.30.13.39.06
 */

// --- Global Parameters ---
let SEED = 27011406; // default: 27011406
let MAX_WIDTH = 800; // default: 800
let MAX_HEIGHT = 800; // default: 800
let PADDING = 40; // default: 40
let INVERT_BG = false; // default: false
let MAX_FRAMES = 900; // default: 900
let SAVE_FRAMES = false; // default: false
let RECORD_VIDEO = false; // default: false
let ANIMATION_SPEED = 30; // default: 30
let PALETTE_INDEX = 0; // default: 0
let SHOW_GRID = false; // default: false
let SHOW_HELP = false; // default: false
const TECH_SUMMARY = "China's south-pointing chariot used differential gearing to keep a carved figure aimed south regardless of turns."; // brief explanation shown in help menu

// Chariot & differential parameters
let WHEEL_TRACK_PX = 24; // default: 24
let CHARIOT_SPEED = 1.65; // default: 1.65
let TURN_NOISE_SCALE = 0.008; // default: 0.008
let TURN_RATE_MAX = 0.042; // default: 0.042
let EDGE_STEER_STRENGTH = 0.075; // default: 0.075
let TICK_INTERVAL_PX = 22; // default: 22
let TICK_LENGTH_PX = 7; // default: 7
let POINTER_LEN_PX = 34; // default: 34
let TRACK_BASE_ALPHA = 115; // default: 115
let TRACK_BASE_WEIGHT = 1.45; // default: 1.45
let DRY_INK_THRESHOLD = 0.022; // default: 0.022
let PAPER_GRAIN_COUNT = 2400; // default: 2400
let PAPER_FIBER_COUNT = 160; // default: 160
let INSET_RADIUS_PX = 44; // default: 44
let GEAR_TEETH_COUNT = 12; // default: 12
let GRID_STEP_PX = 50; // default: 50

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
const PALETTES = [
  // 0: Rice Paper, Bronze & Vermilion
  { bg: "#F2EADF", fg: "#25211D", accent1: "#B63A2A", accent2: "#8F6A34", muted: "#C9BDA9" },
  // 1: Song Ink & Aged Silk
  { bg: "#EAE2D0", fg: "#1E2428", accent1: "#A8422D", accent2: "#4A6670", muted: "#C2B8A3" },
  // 2: Han Lacquer & Jade
  { bg: "#ECE6DC", fg: "#211C1B", accent1: "#9C2F24", accent2: "#3B6B5C", muted: "#C5BEB2" },
  // 3: Bamboo Scroll & Ochre
  { bg: "#E9E3D3", fg: "#2C2923", accent1: "#C0562B", accent2: "#997B3D", muted: "#BEB59F" },
  // 4: Night Scroll & Gilt
  { bg: "#1B1E22", fg: "#E4D9C5", accent1: "#D1533E", accent2: "#C49A52", muted: "#383F48" },
  // 5: Grayscale
  { bg: "#ECECEC", fg: "#202020", accent1: "#555555", accent2: "#808080", muted: "#CCCCCC" },
  // 6: Pure Black & White
  { bg: "#FFFFFF", fg: "#000000", accent1: "#000000", accent2: "#000000", muted: "#FFFFFF" }
];

// --- Runtime State ---
let cnv;
let paperLayer = null;
let trackLayer = null;
let mediaRecorder = null;
let recordedChunks = [];
let isMobileView = false;
let isPaused = false;

let chariotX = 0;
let chariotY = 0;
let heading = 0;
let prevLeftX = 0;
let prevLeftY = 0;
let prevRightX = 0;
let prevRightY = 0;
let diffAngle = 0;
let leftWheelRot = 0;
let rightWheelRot = 0;
let distSinceTick = 0;
let noiseCursor = 0;
let lastTurnRate = 0;

function getActivePalette() {
  const idx = ((PALETTE_INDEX % PALETTES.length) + PALETTES.length) % PALETTES.length;
  const p = PALETTES[idx];
  if (!INVERT_BG) {
    return p;
  }
  return {
    bg: p.fg,
    fg: p.bg,
    accent1: p.accent2,
    accent2: p.accent1,
    muted: p.muted
  };
}

function detectMobileView() {
  try {
    return localStorage.getItem("cc_mobile_view") === "true" || window.__CC_MOBILE_VIEW === true;
  } catch (err) {
    return window.__CC_MOBILE_VIEW === true;
  }
}

function getCanvasSize() {
  isMobileView = detectMobileView();
  if (isMobileView) {
    return { w: 450, h: 800 };
  }
  return {
    w: Math.max(200, Math.min(windowWidth, MAX_WIDTH)),
    h: Math.max(200, Math.min(windowHeight, MAX_HEIGHT))
  };
}

function hexToRgbValues(hexStr) {
  const clean = hexStr.replace("#", "");
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

function buildPaperLayer() {
  const pal = getActivePalette();
  const fgRgb = hexToRgbValues(pal.fg);
  const mutedRgb = hexToRgbValues(pal.muted);

  paperLayer = createGraphics(width, height);
  paperLayer.pixelDensity(1);
  paperLayer.background(pal.bg);

  randomSeed(SEED);
  noiseSeed(SEED);

  // Fine mineral grain stipple
  paperLayer.noStroke();
  for (let i = 0; i < PAPER_GRAIN_COUNT; i++) {
    const gx = random(width);
    const gy = random(height);
    const gs = random(0.6, 1.8);
    const alphaVal = random(8, 26);
    if (random() < 0.55) {
      paperLayer.fill(mutedRgb.r, mutedRgb.g, mutedRgb.b, alphaVal);
    } else {
      paperLayer.fill(fgRgb.r, fgRgb.g, fgRgb.b, alphaVal * 0.45);
    }
    paperLayer.rect(gx, gy, gs, gs);
  }

  // Subtle horizontal and vertical rice-paper fibers
  for (let i = 0; i < PAPER_FIBER_COUNT; i++) {
    const fx = random(width);
    const fy = random(height);
    const flen = random(18, 85);
    const fAng = random() < 0.72 ? random(-0.08, 0.08) : HALF_PI + random(-0.08, 0.08);
    paperLayer.stroke(mutedRgb.r, mutedRgb.g, mutedRgb.b, random(18, 42));
    paperLayer.strokeWeight(random(0.4, 0.9));
    paperLayer.line(fx, fy, fx + Math.cos(fAng) * flen, fy + Math.sin(fAng) * flen);
  }

  // Scroll framing hairlines
  paperLayer.noFill();
  paperLayer.stroke(fgRgb.r, fgRgb.g, fgRgb.b, 38);
  paperLayer.strokeWeight(0.8);
  paperLayer.rect(PADDING * 0.65, PADDING * 0.65, width - PADDING * 1.3, height - PADDING * 1.3);
}

function resetChariot() {
  randomSeed(SEED);
  noiseSeed(SEED);
  buildPaperLayer();

  trackLayer = createGraphics(width, height);
  trackLayer.pixelDensity(1);
  trackLayer.clear();

  chariotX = width * 0.34;
  chariotY = height * 0.24;
  heading = 0.28;
  diffAngle = HALF_PI - heading;
  leftWheelRot = 0;
  rightWheelRot = 0;
  distSinceTick = 0;
  noiseCursor = random(10, 100);
  lastTurnRate = 0;

  const perpX = -Math.sin(heading) * (WHEEL_TRACK_PX * 0.5);
  const perpY = Math.cos(heading) * (WHEEL_TRACK_PX * 0.5);
  prevLeftX = chariotX + perpX;
  prevLeftY = chariotY + perpY;
  prevRightX = chariotX - perpX;
  prevRightY = chariotY - perpY;
}

function stepChariot() {
  noiseCursor += TURN_NOISE_SCALE;
  const nVal = noise(noiseCursor) - 0.5;
  const waveBias = Math.sin(frameCount * 0.017) * 0.35;
  let desiredTurn = (nVal * 2.0 + waveBias) * TURN_RATE_MAX;

  // Soft boundary steering to keep meandering inside scroll margins
  const margin = PADDING + WHEEL_TRACK_PX * 2.2;
  const cx = width * 0.5;
  const cy = height * 0.5;
  if (
    chariotX < margin ||
    chariotX > width - margin ||
    chariotY < margin ||
    chariotY > height - margin
  ) {
    const toCenter = Math.atan2(cy - chariotY, cx - chariotX);
    let angDiff = toCenter - heading;
    while (angDiff > PI) angDiff -= TWO_PI;
    while (angDiff < -PI) angDiff += TWO_PI;
    desiredTurn += constrain(angDiff, -1, 1) * EDGE_STEER_STRENGTH;
  }

  lastTurnRate = desiredTurn;
  heading += desiredTurn;

  chariotX += Math.cos(heading) * CHARIOT_SPEED;
  chariotY += Math.sin(heading) * CHARIOT_SPEED;

  const perpX = -Math.sin(heading) * (WHEEL_TRACK_PX * 0.5);
  const perpY = Math.cos(heading) * (WHEEL_TRACK_PX * 0.5);
  const leftX = chariotX + perpX;
  const leftY = chariotY + perpY;
  const rightX = chariotX - perpX;
  const rightY = chariotY - perpY;

  // Exact wheel travel distances drive the paired differential gear equation
  const dLeft = dist(prevLeftX, prevLeftY, leftX, leftY);
  const dRight = dist(prevRightX, prevRightY, rightX, rightY);
  const turnSign = desiredTurn >= 0 ? 1 : -1;
  const diffDelta = turnSign * (Math.abs(dRight - dLeft) / WHEEL_TRACK_PX);

  // Differential counters every turn so world pointer stays locked dead south (PI/2)
  diffAngle -= diffDelta;
  // Lock tiny floating drift strictly to the differential invariant
  const worldPointer = heading + diffAngle;
  diffAngle += (HALF_PI - worldPointer) * 0.08;

  leftWheelRot += dLeft * 0.14;
  rightWheelRot += dRight * 0.14;

  // Stamp uncleared wheel tracks onto palimpsest layer with curvature dry-ink breakup
  const pal = getActivePalette();
  const fgRgb = hexToRgbValues(pal.fg);
  const acc1Rgb = hexToRgbValues(pal.accent1);
  const curvNorm = constrain(Math.abs(desiredTurn) / DRY_INK_THRESHOLD, 0, 1);

  const trackAlpha = lerp(TRACK_BASE_ALPHA * 0.92, TRACK_BASE_ALPHA * 0.48, curvNorm);
  const trackWeight = lerp(TRACK_BASE_WEIGHT, TRACK_BASE_WEIGHT * 0.65, curvNorm);
  const skipLeft = curvNorm > 0.65 && frameCount % 3 === 0;
  const skipRight = curvNorm > 0.65 && frameCount % 4 === 1;

  trackLayer.stroke(fgRgb.r, fgRgb.g, fgRgb.b, trackAlpha);
  trackLayer.strokeWeight(trackWeight);
  if (!skipLeft) {
    trackLayer.line(prevLeftX, prevLeftY, leftX, leftY);
  }
  if (!skipRight) {
    trackLayer.line(prevRightX, prevRightY, rightX, rightY);
  }

  // Vermilion south-reference ticks along path
  distSinceTick += CHARIOT_SPEED;
  if (distSinceTick >= TICK_INTERVAL_PX) {
    distSinceTick -= TICK_INTERVAL_PX;
    trackLayer.stroke(acc1Rgb.r, acc1Rgb.g, acc1Rgb.b, 145);
    trackLayer.strokeWeight(0.95);
    trackLayer.line(chariotX, chariotY, chariotX, chariotY + TICK_LENGTH_PX);

    // Subtle centerline carriage dot
    trackLayer.noStroke();
    trackLayer.fill(fgRgb.r, fgRgb.g, fgRgb.b, 70);
    trackLayer.ellipse(chariotX, chariotY, 2.2, 2.2);
  }

  prevLeftX = leftX;
  prevLeftY = leftY;
  prevRightX = rightX;
  prevRightY = rightY;
}

function drawGridOverlay(pal) {
  if (!SHOW_GRID) {
    return;
  }
  const fgRgb = hexToRgbValues(pal.fg);
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 35);
  strokeWeight(0.6);
  for (let x = PADDING; x <= width - PADDING; x += GRID_STEP_PX) {
    line(x, PADDING, x, height - PADDING);
  }
  for (let y = PADDING; y <= height - PADDING; y += GRID_STEP_PX) {
    line(PADDING, y, width - PADDING, y);
  }
}

function drawChariotBody(pal) {
  const fgRgb = hexToRgbValues(pal.fg);
  const acc1Rgb = hexToRgbValues(pal.accent1);
  const acc2Rgb = hexToRgbValues(pal.accent2);
  const bgRgb = hexToRgbValues(pal.bg);

  push();
  translate(chariotX, chariotY);

  // Subtle drop shadow
  noStroke();
  fill(fgRgb.r, fgRgb.g, fgRgb.b, 28);
  ellipse(2, 4, WHEEL_TRACK_PX + 14, WHEEL_TRACK_PX + 10);

  // Rotating chassis frame
  push();
  rotate(heading);

  // Axle beam
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 235);
  strokeWeight(2.4);
  line(0, -WHEEL_TRACK_PX * 0.56, 0, WHEEL_TRACK_PX * 0.56);

  // Left & Right wheels with spoke tick
  fill(bgRgb.r, bgRgb.g, bgRgb.b, 220);
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 240);
  strokeWeight(1.8);
  rectMode(CENTER);
  rect(0, -WHEEL_TRACK_PX * 0.52, 18, 4.4, 1);
  rect(0, WHEEL_TRACK_PX * 0.52, 18, 4.4, 1);

  // Wheel rotation ticks
  stroke(acc1Rgb.r, acc1Rgb.g, acc1Rgb.b, 210);
  strokeWeight(1.2);
  const lTick = Math.sin(leftWheelRot) * 6.5;
  const rTick = Math.sin(rightWheelRot) * 6.5;
  line(lTick, -WHEEL_TRACK_PX * 0.52 - 2.4, lTick, -WHEEL_TRACK_PX * 0.52 + 2.4);
  line(rTick, WHEEL_TRACK_PX * 0.52 - 2.4, rTick, WHEEL_TRACK_PX * 0.52 + 2.4);

  // Minimalist carriage platform
  fill(bgRgb.r, bgRgb.g, bgRgb.b, 235);
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 220);
  strokeWeight(1.2);
  rect(-2, 0, 22, WHEEL_TRACK_PX * 0.72, 2);

  // Forward hitch tongue
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 180);
  strokeWeight(1.4);
  line(9, 0, 19, 0);
  pop();

  // Differential gear turret & bronze pointer (always aims dead south: PI/2)
  push();
  rotate(heading + diffAngle);

  // Bronze turntable disk
  fill(acc2Rgb.r, acc2Rgb.g, acc2Rgb.b, 230);
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 220);
  strokeWeight(1.0);
  ellipse(0, 0, 12, 12);

  // Pointer spear shaft
  stroke(acc2Rgb.r, acc2Rgb.g, acc2Rgb.b, 255);
  strokeWeight(2.5);
  line(-8, 0, POINTER_LEN_PX, 0);

  // Vermilion pointer head
  fill(acc1Rgb.r, acc1Rgb.g, acc1Rgb.b, 245);
  noStroke();
  beginShape();
  vertex(POINTER_LEN_PX + 7, 0);
  vertex(POINTER_LEN_PX - 5, -4.5);
  vertex(POINTER_LEN_PX - 2, 0);
  vertex(POINTER_LEN_PX - 5, 4.5);
  endShape(CLOSE);

  // Fine calibration notch on tail
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 220);
  strokeWeight(1.1);
  line(-8, -3, -8, 3);
  pop();

  pop();
}

function drawGearDiagramInset(pal) {
  const fgRgb = hexToRgbValues(pal.fg);
  const acc1Rgb = hexToRgbValues(pal.accent1);
  const acc2Rgb = hexToRgbValues(pal.accent2);
  const bgRgb = hexToRgbValues(pal.bg);

  const ix = width - PADDING - INSET_RADIUS_PX - 12;
  const iy = PADDING + INSET_RADIUS_PX + 12;

  push();
  translate(ix, iy);

  // Subtle parchment backing circle
  fill(bgRgb.r, bgRgb.g, bgRgb.b, 225);
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 95);
  strokeWeight(0.9);
  ellipse(0, 0, INSET_RADIUS_PX * 2, INSET_RADIUS_PX * 2);

  // Left & right differential gear rings
  const gR = INSET_RADIUS_PX * 0.34;
  drawSimpleGear(-gR * 0.95, 0, gR, leftWheelRot * 0.65, fgRgb, 130);
  drawSimpleGear(gR * 0.95, 0, gR, -rightWheelRot * 0.65, fgRgb, 130);

  // Compass south lock arrow
  stroke(acc1Rgb.r, acc1Rgb.g, acc1Rgb.b, 220);
  strokeWeight(1.5);
  line(0, -INSET_RADIUS_PX * 0.72, 0, INSET_RADIUS_PX * 0.72);
  fill(acc1Rgb.r, acc1Rgb.g, acc1Rgb.b, 220);
  noStroke();
  triangle(0, INSET_RADIUS_PX * 0.84, -4, INSET_RADIUS_PX * 0.66, 4, INSET_RADIUS_PX * 0.66);

  // Heading indicator tick on rim
  const hx = Math.cos(heading) * (INSET_RADIUS_PX - 3);
  const hy = Math.sin(heading) * (INSET_RADIUS_PX - 3);
  stroke(acc2Rgb.r, acc2Rgb.g, acc2Rgb.b, 220);
  strokeWeight(2.2);
  line(hx * 0.78, hy * 0.78, hx, hy);

  // Cardinal S label
  noStroke();
  fill(acc1Rgb.r, acc1Rgb.g, acc1Rgb.b, 230);
  textAlign(CENTER, CENTER);
  textSize(9);
  textStyle(BOLD);
  text("S", 0, INSET_RADIUS_PX + 10);

  pop();
}

function drawSimpleGear(gx, gy, radius, ang, rgbVal, alphaVal) {
  push();
  translate(gx, gy);
  rotate(ang);
  noFill();
  stroke(rgbVal.r, rgbVal.g, rgbVal.b, alphaVal);
  strokeWeight(0.95);
  ellipse(0, 0, radius * 1.68, radius * 1.68);
  ellipse(0, 0, radius * 0.42, radius * 0.42);
  for (let i = 0; i < GEAR_TEETH_COUNT; i++) {
    const a = (TWO_PI * i) / GEAR_TEETH_COUNT;
    line(
      Math.cos(a) * radius * 0.84,
      Math.sin(a) * radius * 0.84,
      Math.cos(a) * radius * 1.04,
      Math.sin(a) * radius * 1.04
    );
  }
  pop();
}

function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = ["Click canvas : Cycle 7 palettes","? or H       : Toggle help menu","Esc          : Close help menu"];
  push();
  resetMatrix();
  blendMode(BLEND);
  rectMode(CORNER);
  textAlign(LEFT, TOP);
  textFont("monospace");
  textStyle(NORMAL);
  if (typeof drawingContext !== "undefined" && drawingContext && typeof drawingContext.setLineDash === "function") {
    drawingContext.setLineDash([]);
  }

  const padX = 16;
  const padY = 14;
  const boxW = Math.min(390, Math.max(240, width - 36));
  const innerW = boxW - padX * 2;
  const titleH = 20;
  const descLineH = 15;
  const ctrlLineH = 19;

  // Word-wrap TECH_SUMMARY using live canvas font metrics
  textSize(10.5);
  const descWords = (typeof TECH_SUMMARY === "string" ? TECH_SUMMARY : "").split(/\s+/).filter(Boolean);
  const descLines = [];
  let curLine = "";
  for (let i = 0; i < descWords.length; i++) {
    const test = curLine ? curLine + " " + descWords[i] : descWords[i];
    if (textWidth(test) > innerW && curLine) {
      descLines.push(curLine);
      curLine = descWords[i];
    } else {
      curLine = test;
    }
  }
  if (curLine) descLines.push(curLine);

  const descBlockH = descLines.length > 0 ? descLines.length * descLineH + 10 : 0;
  const boxH = padY * 2 + titleH + 6 + descBlockH + 8 + ctrlLines.length * ctrlLineH;
  const boxX = (width - boxW) * 0.5;
  const boxY = Math.max(12, (height - boxH) * 0.5);

  noStroke();
  fill(18, 18, 16, 238);
  rect(boxX, boxY, boxW, boxH, 6);
  noFill();
  stroke(201, 162, 95, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(201, 162, 95);
  textSize(13);
  text("Canvas & Keyboard Controls", boxX + padX, yPos);
  yPos += titleH + 4;

  if (descLines.length > 0) {
    fill(204, 198, 184);
    textSize(10.5);
    for (let i = 0; i < descLines.length; i++) {
      text(descLines[i], boxX + padX, yPos);
      yPos += descLineH;
    }
    yPos += 6;
  }

  stroke(201, 162, 95, 75);
  strokeWeight(0.9);
  line(boxX + padX, yPos, boxX + boxW - padX, yPos);
  yPos += 10;

  noStroke();
  fill(236, 232, 224);
  textSize(11);
  for (let i = 0; i < ctrlLines.length; i++) {
    text(ctrlLines[i], boxX + padX, yPos);
    yPos += ctrlLineH;
  }
  pop();
}

function startRecordingIfEnabled() {
  if (!RECORD_VIDEO) {
    return;
  }
  try {
    if (cnv && cnv.elt && typeof cnv.elt.captureStream === "function" && typeof MediaRecorder !== "undefined") {
      const stream = cnv.elt.captureStream(ANIMATION_SPEED);
      mediaRecorder = new MediaRecorder(stream);
      recordedChunks = [];
      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunks.push(ev.data);
        }
      };
      mediaRecorder.start();
    }
  } catch (err) {
    // Ignore recording errors gracefully
  }
}

function setup() {
  const sz = getCanvasSize();
  cnv = createCanvas(sz.w, sz.h);
  frameRate(ANIMATION_SPEED);
  pixelDensity(Math.min(window.devicePixelRatio || 1, 2));

  window.__CC_MAX_FRAMES = MAX_FRAMES;

  randomSeed(SEED);
  noiseSeed(SEED);

  window.addEventListener("mobileviewchange", () => {
    const nextSz = getCanvasSize();
    resizeCanvas(nextSz.w, nextSz.h);
    resetChariot();
  });

  resetChariot();
  startRecordingIfEnabled();
}

function windowResized() {
  const nextSz = getCanvasSize();
  if (nextSz.w !== width || nextSz.h !== height) {
    resizeCanvas(nextSz.w, nextSz.h);
    resetChariot();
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
    SEED = Math.floor(Math.random() * 90000000) + 10000000;
    resetChariot();
  }
}

function keyPressed() {
  const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
  if (activeTag === "input" || activeTag === "select" || activeTag === "textarea") {
    return;
  }
  if (key === "?" || key === "h" || key === "H") {
    SHOW_HELP = !SHOW_HELP;
    return false;
  }
  if (keyCode === ESCAPE && SHOW_HELP) {
    SHOW_HELP = false;
    return false;
  }
  if (key === " ") {
    isPaused = !isPaused;
    return false;
  }
  if (key === "r" || key === "R") {
    resetChariot();
  } else if (key === "p" || key === "P") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    buildPaperLayer();
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    buildPaperLayer();
  } else if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
  }
}

function draw() {
  const pal = getActivePalette();

  if (!isPaused) {
    stepChariot();
  }

  image(paperLayer, 0, 0);
  image(trackLayer, 0, 0);
  drawGridOverlay(pal);
  drawChariotBody(pal);
  drawGearDiagramInset(pal);

  drawHelpOverlay();
  if (SAVE_FRAMES) {
    saveCanvas("sketch2-6-south-pointing-chariot-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}
