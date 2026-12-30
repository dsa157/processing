/**
 * Sketch 2-17: Medieval Trebuchet Counterweight Trajectory
 * Description: Rigid-body pivoting counterweight lever arm launching glowing
 *   dotted parabolic stone arcs with palimpsest ballistics accumulation across
 *   expansive sky space.
 * Version: 2026.12.30.13.39.17
 */

// --- Global Parameters ---
let SEED = 27011417; // default: 27011417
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
const TECH_SUMMARY = "Counterweight trebuchets converted a heavy falling mass into whip-like lever torque launching distant stone arcs."; // brief explanation shown in help menu

// Trebuchet Mechanics Parameters
let GROUND_Y_RATIO = 0.84; // default: 0.84
let PIVOT_X_RATIO = 0.16; // default: 0.16
let PIVOT_HEIGHT_RATIO = 0.17; // default: 0.17
let SHORT_ARM_RATIO = 0.06; // default: 0.06
let LONG_ARM_RATIO = 0.185; // default: 0.185
let COCKED_ANGLE = 2.38; // default: 2.38
let RELEASE_ANGLE_MIN = -0.78; // default: -0.78
let RELEASE_ANGLE_MAX = -0.34; // default: -0.34
let OVER_SWING_ANGLE = -1.25; // default: -1.25
let GRAVITY_WORLD = 0.24; // default: 0.24
let ARM_DRIVE_TORQUE = 0.0115; // default: 0.0115
let ARM_RESTORE_SPRING = 0.022; // default: 0.022
let ARM_DAMPING = 0.88; // default: 0.88
let LAUNCH_SPEED_MIN = 8.4; // default: 8.4
let LAUNCH_SPEED_MAX = 13.8; // default: 13.8
let WEIGHT_BLOCK_W = 24; // default: 24
let WEIGHT_BLOCK_H = 30; // default: 30
let SLING_LEN_RATIO = 0.07; // default: 0.07

// Cycle & Palimpsest Parameters
let TENSE_PAUSE_FRAMES = 28; // default: 28
let RESET_PAUSE_FRAMES = 34; // default: 34
let MAX_TRAIL_HISTORY = 14; // default: 14
let TRAIL_DOT_STEP = 2; // default: 2
let MAX_STONE_STEPS = 240; // default: 240
let SKY_TICK_STEP = 48; // default: 48
let SKY_GRID_ALPHA = 38; // default: 38
let HORIZON_ALPHA = 120; // default: 120
let STONE_RADIUS = 3.8; // default: 3.8
let HELP_BG_ALPHA = 232; // default: 232
let HELP_WIDTH = 340; // default: 340
let HELP_PAD = 18; // default: 18

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
const PALETTES = [
  // 0: 19th-Century Ballistics Plate
  { bg: "#EDE6D5", fg: "#26282B", accent1: "#B4532E", accent2: "#4B6777", muted: "#C9BFA9" },
  // 1: Dusk Siege Ink & Amber
  { bg: "#1D222C", fg: "#E4DAC6", accent1: "#D98A3E", accent2: "#6F889B", muted: "#363F4D" },
  // 2: Parchment, Iron & Vermilion
  { bg: "#F2EDE1", fg: "#21262D", accent1: "#9F3B32", accent2: "#5C6F68", muted: "#CFC6B4" },
  // 3: Limestone Keep & Slate
  { bg: "#E5E2D9", fg: "#2D3338", accent1: "#8C6839", accent2: "#486578", muted: "#C1BDB0" },
  // 4: Blueprint Indigo & Chalk
  { bg: "#1F2E40", fg: "#E2E6EC", accent1: "#D69E54", accent2: "#7BA3B8", muted: "#354B63" },
  // 5: Grayscale
  { bg: "#EAEAEA", fg: "#222222", accent1: "#555555", accent2: "#828282", muted: "#CCCCCC" },
  // 6: Pure Black & White
  { bg: "#FFFFFF", fg: "#000000", accent1: "#000000", accent2: "#000000", muted: "#FFFFFF" }
];

// --- Runtime State ---
let cnv;
let isMobileView = false;
let isPaused = false;
let mediaRecorder = null;
let recordedChunks = [];

let armAngle = COCKED_ANGLE;
let armVel = 0;
let releaseAngle = -0.58;
let launchSpeed = 11.2;
let phase = "tense"; // tense | firing | settling | resetting
let phaseFrames = 0;

let activeStone = null;
let activePath = [];
let trajectoryHistory = [];
let impactMarks = [];
let queuedTarget = null;

const HELP_LINES = [
  "Click canvas : Launch toward cursor",
  "R            : Reseed & clear plate",
  "C            : Clear trajectory history",
  "Space        : Pause / resume",
  "P            : Cycle palette",
  "I            : Invert background",
  "G            : Toggle range grid",
  "S            : Save PNG frame",
  "? / H        : Toggle this help",
  "Esc          : Close help"
];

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

function hexToRgbValues(hexStr) {
  const clean = hexStr.replace("#", "");
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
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
    w: Math.max(240, Math.min(windowWidth, MAX_WIDTH)),
    h: Math.max(240, Math.min(windowHeight, MAX_HEIGHT))
  };
}

function getGeometry() {
  const groundY = height * GROUND_Y_RATIO;
  const pivotX = Math.max(PADDING + 62, width * PIVOT_X_RATIO);
  const scaleRef = Math.min(width, height);
  const pivotY = groundY - scaleRef * PIVOT_HEIGHT_RATIO;
  const shortArm = scaleRef * SHORT_ARM_RATIO;
  const longArm = scaleRef * LONG_ARM_RATIO;
  const slingLen = scaleRef * SLING_LEN_RATIO;
  return { groundY, pivotX, pivotY, shortArm, longArm, slingLen };
}

function armEndpoints(geom, ang) {
  const cwX = geom.pivotX + Math.cos(ang) * geom.shortArm;
  const cwY = geom.pivotY + Math.sin(ang) * geom.shortArm;
  const tipX = geom.pivotX - Math.cos(ang) * geom.longArm;
  const tipY = geom.pivotY - Math.sin(ang) * geom.longArm;
  return { cwX, cwY, tipX, tipY };
}

function chooseNextShot() {
  if (queuedTarget !== null) {
    releaseAngle = queuedTarget.releaseAngle;
    launchSpeed = queuedTarget.speed;
    queuedTarget = null;
  } else {
    releaseAngle = random(RELEASE_ANGLE_MIN, RELEASE_ANGLE_MAX);
    const maxScale = isMobileView ? 0.72 : 1.0;
    launchSpeed = random(LAUNCH_SPEED_MIN * maxScale, LAUNCH_SPEED_MAX * maxScale);
  }
  armAngle = COCKED_ANGLE;
  armVel = 0;
  phase = "tense";
  phaseFrames = 0;
  activeStone = null;
  activePath = [];
}

function releaseProjectile(geom) {
  const pts = armEndpoints(geom, armAngle);
  const launchElev = map(releaseAngle, RELEASE_ANGLE_MIN, RELEASE_ANGLE_MAX, 0.92, 0.56);
  const vx = Math.cos(launchElev) * launchSpeed;
  const vy = -Math.sin(launchElev) * launchSpeed;

  activeStone = {
    x: pts.tipX + Math.cos(launchElev) * 12,
    y: pts.tipY - Math.sin(launchElev) * 8,
    vx,
    vy,
    speed: launchSpeed,
    steps: 0
  };
  activePath = [{ x: activeStone.x, y: activeStone.y }];
}

function storeCompletedArc() {
  if (activePath.length < 3) {
    return;
  }
  trajectoryHistory.push({
    pts: activePath.slice(),
    speedNorm: constrain(map(launchSpeed, LAUNCH_SPEED_MIN * 0.65, LAUNCH_SPEED_MAX, 0, 1), 0, 1),
    angle: releaseAngle
  });
  if (trajectoryHistory.length > MAX_TRAIL_HISTORY) {
    trajectoryHistory.shift();
  }
}

function clearHistory() {
  trajectoryHistory = [];
  impactMarks = [];
  activePath = [];
  activeStone = null;
}

function drawSkyGrid(geom, pal) {
  const fgRgb = hexToRgbValues(pal.fg);
  const mutRgb = hexToRgbValues(pal.muted);

  if (SHOW_GRID) {
    stroke(fgRgb.r, fgRgb.g, fgRgb.b, SKY_GRID_ALPHA);
    strokeWeight(0.8);
    for (let x = geom.pivotX; x < width - PADDING * 0.5; x += SKY_TICK_STEP) {
      line(x, PADDING, x, geom.groundY);
    }
    for (let y = geom.groundY - SKY_TICK_STEP; y > PADDING * 0.5; y -= SKY_TICK_STEP) {
      line(PADDING, y, width - PADDING, y);
    }
  }

  // Horizon calibration line & range ticks
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, HORIZON_ALPHA);
  strokeWeight(1.4);
  line(PADDING * 0.7, geom.groundY, width - PADDING * 0.7, geom.groundY);

  stroke(mutRgb.r, mutRgb.g, mutRgb.b, 145);
  strokeWeight(1);
  for (let x = geom.pivotX; x < width - PADDING * 0.8; x += SKY_TICK_STEP) {
    const tickH = (Math.round((x - geom.pivotX) / SKY_TICK_STEP) % 2 === 0) ? 9 : 5;
    line(x, geom.groundY, x, geom.groundY + tickH);
  }

  // Subtle vertical elevation scale on right edge
  const rulerX = width - PADDING * 0.85;
  line(rulerX, PADDING, rulerX, geom.groundY);
  for (let y = geom.groundY; y >= PADDING; y -= SKY_TICK_STEP) {
    line(rulerX - 5, y, rulerX, y);
  }
}

function drawPalimpsestTrajectories(pal) {
  const fgRgb = hexToRgbValues(pal.fg);
  const a1Rgb = hexToRgbValues(pal.accent1);
  const a2Rgb = hexToRgbValues(pal.accent2);

  noFill();
  for (let t = 0; t < trajectoryHistory.length; t++) {
    const tr = trajectoryHistory[t];
    const ageRatio = (t + 1) / trajectoryHistory.length;
    const ink = t % 2 === 0 ? a2Rgb : fgRgb;
    const alpha = Math.round(28 + ageRatio * 96);
    const sw = 0.75 + tr.speedNorm * 1.15;

    stroke(ink.r, ink.g, ink.b, alpha);
    strokeWeight(sw);
    beginShape();
    for (let i = 0; i < tr.pts.length; i++) {
      vertex(tr.pts[i].x, tr.pts[i].y);
    }
    endShape();

    // Fine ballistics dots along arc
    noStroke();
    fill(a1Rgb.r, a1Rgb.g, a1Rgb.b, Math.round(alpha * 0.65));
    for (let i = 0; i < tr.pts.length; i += TRAIL_DOT_STEP * 3) {
      ellipse(tr.pts[i].x, tr.pts[i].y, 2.2, 2.2);
    }
    noFill();
  }

  // Impact tick marks along ground
  for (let m = 0; m < impactMarks.length; m++) {
    const im = impactMarks[m];
    const alpha = Math.round(60 + ((m + 1) / Math.max(1, impactMarks.length)) * 150);
    stroke(a1Rgb.r, a1Rgb.g, a1Rgb.b, alpha);
    strokeWeight(1.2);
    line(im.x, im.y - 4, im.x, im.y + 4);
    noStroke();
    fill(a1Rgb.r, a1Rgb.g, a1Rgb.b, alpha * 0.6);
    ellipse(im.x, im.y, 4.5, 2.2);
    noFill();
  }
}

function drawActiveTrajectory(pal) {
  if (activePath.length < 2) {
    return;
  }
  const a1Rgb = hexToRgbValues(pal.accent1);
  const fgRgb = hexToRgbValues(pal.fg);

  noFill();
  stroke(a1Rgb.r, a1Rgb.g, a1Rgb.b, 205);
  strokeWeight(1.8);
  beginShape();
  for (let i = 0; i < activePath.length; i++) {
    vertex(activePath[i].x, activePath[i].y);
  }
  endShape();

  // Glowing dotted interval ticks
  noStroke();
  for (let i = 0; i < activePath.length; i += TRAIL_DOT_STEP) {
    const fade = i / activePath.length;
    fill(a1Rgb.r, a1Rgb.g, a1Rgb.b, 85 + fade * 155);
    ellipse(activePath[i].x, activePath[i].y, 2.4 + fade * 1.6, 2.4 + fade * 1.6);
  }

  if (activeStone) {
    // Stone halo & solid body
    fill(a1Rgb.r, a1Rgb.g, a1Rgb.b, 65);
    ellipse(activeStone.x, activeStone.y, STONE_RADIUS * 4.5, STONE_RADIUS * 4.5);
    fill(fgRgb.r, fgRgb.g, fgRgb.b, 245);
    ellipse(activeStone.x, activeStone.y, STONE_RADIUS * 2, STONE_RADIUS * 2);
  }
}

function drawTrebuchet(geom, pal) {
  const fgRgb = hexToRgbValues(pal.fg);
  const a1Rgb = hexToRgbValues(pal.accent1);
  const mutRgb = hexToRgbValues(pal.muted);
  const pts = armEndpoints(geom, armAngle);

  // Timber A-frame base
  const baseHalf = geom.longArm * 0.44;
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 235);
  strokeWeight(3.4);
  line(geom.pivotX - baseHalf, geom.groundY, geom.pivotX + baseHalf, geom.groundY);
  line(geom.pivotX - baseHalf * 0.78, geom.groundY, geom.pivotX, geom.pivotY);
  line(geom.pivotX + baseHalf * 0.78, geom.groundY, geom.pivotX, geom.pivotY);

  // Cross-bracing
  strokeWeight(1.8);
  line(geom.pivotX - baseHalf * 0.46, geom.groundY - (geom.groundY - geom.pivotY) * 0.42, geom.pivotX + baseHalf * 0.46, geom.groundY - (geom.groundY - geom.pivotY) * 0.42);

  // Throwing arm beam
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 250);
  strokeWeight(4.2);
  line(pts.cwX, pts.cwY, pts.tipX, pts.tipY);

  // Counterweight vertical hanger & stone basket
  const boxTopY = pts.cwY + 14;
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 220);
  strokeWeight(1.8);
  line(pts.cwX, pts.cwY, pts.cwX, boxTopY);

  fill(fgRgb.r, fgRgb.g, fgRgb.b, 240);
  stroke(mutRgb.r, mutRgb.g, mutRgb.b, 140);
  strokeWeight(1);
  rectMode(CORNER);
  rect(pts.cwX - WEIGHT_BLOCK_W * 0.5, boxTopY, WEIGHT_BLOCK_W, WEIGHT_BLOCK_H, 2);

  // Brass counterweight band
  stroke(a1Rgb.r, a1Rgb.g, a1Rgb.b, 210);
  strokeWeight(2);
  line(pts.cwX - WEIGHT_BLOCK_W * 0.45, boxTopY + WEIGHT_BLOCK_H * 0.5, pts.cwX + WEIGHT_BLOCK_W * 0.45, boxTopY + WEIGHT_BLOCK_H * 0.5);

  // Sling & resting pouch before release
  if (!activeStone && (phase === "tense" || phase === "firing")) {
    const slingAngle = armAngle + 1.15;
    const pouchX = pts.tipX + Math.cos(slingAngle) * geom.slingLen;
    const pouchY = pts.tipY + Math.sin(slingAngle) * geom.slingLen;
    stroke(a1Rgb.r, a1Rgb.g, a1Rgb.b, 195);
    strokeWeight(1.3);
    line(pts.tipX, pts.tipY, pouchX, pouchY);
    noStroke();
    fill(a1Rgb.r, a1Rgb.g, a1Rgb.b, 245);
    ellipse(pouchX, pouchY, STONE_RADIUS * 2, STONE_RADIUS * 2);
  }

  // Pivot axle cap
  fill(a1Rgb.r, a1Rgb.g, a1Rgb.b, 255);
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 255);
  strokeWeight(1.5);
  ellipse(geom.pivotX, geom.pivotY, 10, 10);
}

function updateSimulation(geom) {
  phaseFrames++;

  if (phase === "tense") {
    // Micro tension jitter right before release
    armAngle = COCKED_ANGLE + Math.sin(phaseFrames * 0.9) * 0.004;
    if (phaseFrames >= TENSE_PAUSE_FRAMES) {
      phase = "firing";
      phaseFrames = 0;
    }
  } else if (phase === "firing") {
    // Heavy counterweight drops -> rapid angular acceleration
    armVel -= ARM_DRIVE_TORQUE * Math.max(0.35, Math.sin(Math.abs(armAngle) + 0.5));
    armAngle += armVel;
    if (armAngle <= releaseAngle && !activeStone) {
      releaseProjectile(geom);
    }
    if (armAngle <= OVER_SWING_ANGLE) {
      armAngle = OVER_SWING_ANGLE;
      armVel *= -0.25;
      phase = "settling";
      phaseFrames = 0;
    }
  } else if (phase === "settling") {
    const restAng = -0.06;
    const force = (restAng - armAngle) * ARM_RESTORE_SPRING;
    armVel = (armVel + force) * ARM_DAMPING;
    armAngle += armVel;

    if (!activeStone && phaseFrames >= RESET_PAUSE_FRAMES) {
      phase = "resetting";
      phaseFrames = 0;
    }
  } else if (phase === "resetting") {
    armAngle = lerp(armAngle, COCKED_ANGLE, 0.09);
    if (Math.abs(armAngle - COCKED_ANGLE) < 0.02) {
      chooseNextShot();
    }
  }

  if (activeStone) {
    activeStone.vy += GRAVITY_WORLD;
    activeStone.x += activeStone.vx;
    activeStone.y += activeStone.vy;
    activeStone.steps++;
    activePath.push({ x: activeStone.x, y: activeStone.y });

    const hitGround = activeStone.y >= geom.groundY;
    const outOfBounds = activeStone.x > width + 30 || activeStone.steps > MAX_STONE_STEPS;
    if (hitGround || outOfBounds) {
      if (hitGround) {
        const clampedX = Math.min(width - PADDING * 0.5, activeStone.x);
        impactMarks.push({ x: clampedX, y: geom.groundY });
        if (impactMarks.length > MAX_TRAIL_HISTORY) {
          impactMarks.shift();
        }
      }
      storeCompletedArc();
      activeStone = null;
      if (phase === "settling") {
        phaseFrames = Math.max(phaseFrames, RESET_PAUSE_FRAMES - 12);
      }
    }
  }
}

function setupVideoRecorder() {
  if (!RECORD_VIDEO || typeof MediaRecorder === "undefined") {
    return;
  }
  try {
    const canvasEl = cnv && cnv.elt ? cnv.elt : document.querySelector("canvas");
    if (!canvasEl || !canvasEl.captureStream) {
      return;
    }
    const stream = canvasEl.captureStream(ANIMATION_SPEED);
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    mediaRecorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) {
        recordedChunks.push(ev.data);
      }
    };
    mediaRecorder.onstop = function () {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sketch2-17-trebuchet-trajectory.webm";
      link.click();
      URL.revokeObjectURL(url);
    };
    mediaRecorder.start();
  } catch (err) {
    mediaRecorder = null;
  }
}

function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = HELP_LINES;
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

function seedInitialArcs() {
  const geom = getGeometry();
  const savedSpeed = launchSpeed;
  const savedAngle = releaseAngle;
  for (let k = 0; k < 4; k++) {
    releaseAngle = lerp(RELEASE_ANGLE_MIN, RELEASE_ANGLE_MAX, k / 3);
    const maxScale = isMobileView ? 0.72 : 1.0;
    launchSpeed = lerp(LAUNCH_SPEED_MIN * maxScale, LAUNCH_SPEED_MAX * maxScale, (k + 0.35) / 4);
    const elev = map(releaseAngle, RELEASE_ANGLE_MIN, RELEASE_ANGLE_MAX, 0.92, 0.56);
    const pts = armEndpoints(geom, releaseAngle);
    let sx = pts.tipX + Math.cos(elev) * 12;
    let sy = pts.tipY - Math.sin(elev) * 8;
    let svx = Math.cos(elev) * launchSpeed;
    let svy = -Math.sin(elev) * launchSpeed;
    const path = [{ x: sx, y: sy }];
    for (let s = 0; s < MAX_STONE_STEPS; s++) {
      svy += GRAVITY_WORLD;
      sx += svx;
      sy += svy;
      path.push({ x: sx, y: sy });
      if (sy >= geom.groundY || sx > width + 20) {
        if (sy >= geom.groundY) {
          impactMarks.push({ x: Math.min(width - PADDING * 0.5, sx), y: geom.groundY });
        }
        break;
      }
    }
    trajectoryHistory.push({
      pts: path,
      speedNorm: k / 3,
      angle: releaseAngle
    });
  }
  launchSpeed = savedSpeed;
  releaseAngle = savedAngle;
}

function setup() {
  const sz = getCanvasSize();
  cnv = createCanvas(sz.w, sz.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  noiseSeed(SEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  clearHistory();
  seedInitialArcs();
  chooseNextShot();
  setupVideoRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getCanvasSize();
    resizeCanvas(nextSz.w, nextSz.h);
    clearHistory();
    seedInitialArcs();
    chooseNextShot();
  });
}

function windowResized() {
  const sz = getCanvasSize();
  resizeCanvas(sz.w, sz.h);
  clearHistory();
  seedInitialArcs();
  chooseNextShot();
}

function draw() {
  const pal = getActivePalette();
  const geom = getGeometry();
  background(pal.bg);

  drawSkyGrid(geom, pal);
  drawPalimpsestTrajectories(pal);
  if (!isPaused) {
    updateSimulation(geom);
  }
  drawActiveTrajectory(pal);
  drawTrebuchet(geom, pal);
  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("frame_" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
    }
    noLoop();
  }
}

function mousePressed(event) {
  if (!event || !event.target || event.target.tagName !== "CANVAS") {
    return;
  }
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) {
    return;
  }
  if (SHOW_HELP) {
    return;
  }
  const distNorm = constrain(mouseX / width, 0.25, 0.98);
  const elevNorm = constrain(1 - mouseY / height, 0.15, 0.92);
  const maxScale = isMobileView ? 0.72 : 1.0;
  queuedTarget = {
    releaseAngle: lerp(RELEASE_ANGLE_MIN, RELEASE_ANGLE_MAX, 1 - elevNorm),
    speed: lerp(LAUNCH_SPEED_MIN * maxScale, LAUNCH_SPEED_MAX * maxScale, distNorm)
  };
  chooseNextShot();
  phase = "firing";
}

function keyPressed() {
  const activeTag = document.activeElement && document.activeElement.tagName
    ? document.activeElement.tagName.toLowerCase()
    : "";
  if (activeTag === "input" || activeTag === "select" || activeTag === "textarea") {
    return;
  }

  if (key === "?" || key === "h" || key === "H") {
    SHOW_HELP = !SHOW_HELP;
    return;
  }
  if (keyCode === ESCAPE && SHOW_HELP) {
    SHOW_HELP = false;
    return;
  }
  if (key === " ") {
    isPaused = !isPaused;
    return;
  }
  if (key === "r" || key === "R") {
    SEED = Math.floor(Math.random() * 90000000) + 10000000;
    randomSeed(SEED);
    noiseSeed(SEED);
    clearHistory();
    seedInitialArcs();
    chooseNextShot();
    return;
  }
  if (key === "c" || key === "C") {
    clearHistory();
    return;
  }
  if (key === "p" || key === "P") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    return;
  }
  if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    return;
  }
  if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
    return;
  }
  if (key === "s" || key === "S") {
    saveCanvas("sketch2-17-trebuchet-trajectory", "png");
  }
}
