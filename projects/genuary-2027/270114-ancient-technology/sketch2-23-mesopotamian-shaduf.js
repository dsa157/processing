/**
 * Sketch 2-23: Mesopotamian Shaduf Counterbalance Lever
 * Stark side-elevation silhouette of a river-lifting shaduf spanning a sunken
 * dark river band and a raised pale irrigation shelf. Cyclic kinematics drive
 * steady dip, heavy pause, swift counterbalanced lift, horizontal swing, and
 * discrete blue water drops cascading into the upper channel over straw-paper
 * texture.
 *
 * Version: 2026.12.30.13.39.23
 */

// --- Global Parameters ---
let SEED = 2323; // default: 2323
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
const TECH_SUMMARY = "The shaduf paired a counterweighted wooden lever with a bucket to lift river water efficiently to raised canals."; // brief explanation shown in help menu

let CYCLE_FRAMES = 220; // default: 220
let BEAM_LONG_RATIO = 0.36; // default: 0.36
let BEAM_SHORT_RATIO = 0.165; // default: 0.165
let ROPE_LEN_RATIO = 0.22; // default: 0.22
let MAX_DROPS = 90; // default: 90
let STRAW_COUNT = 240; // default: 240
let GRAVITY = 0.28; // default: 0.28
let ANGLE_DIP = 0.56; // default: 0.56
let ANGLE_LIFT = -0.36; // default: -0.36
let ANGLE_POUR = -0.22; // default: -0.22

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
// Order: [paperBg, silhouetteInk, waterBlue, clayAccent, shelfTone]
let PALETTES = [
  // 0: Tigris Straw & Basalt (Kuler)
  ["#ECE2CC", "#1F1B17", "#3A6E8C", "#A86643", "#CFC0A3"],
  // 1: Euphrates Dawn & Mudbrick (Kuler)
  ["#F0E6D6", "#2A2018", "#487482", "#B85C3A", "#D6C5AE"],
  // 2: Uruk Slate & Lapis (Kuler)
  ["#E6E3DC", "#1D2024", "#2B567A", "#9E7854", "#C9C3B6"],
  // 3: Babylon Ochre & Teal (Kuler)
  ["#EFE5CF", "#261E14", "#2F6F73", "#B5733A", "#D4C29E"],
  // 4: Nineveh Sand & Charcoal (Kuler)
  ["#F2ECE0", "#181818", "#50788A", "#A85648", "#D9D0BE"],
  // 5: Grayscale
  ["#EAEAEA", "#171717", "#666666", "#424242", "#CFCFCF"],
  // 6: Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#FFFFFF"]
];

let strawFibers = [];
let drops = [];
let canalRipples = [];
let mediaRecorder = null;
let recordedChunks = [];
let mobileListenerBound = false;

function getTargetDimensions() {
  let isMobile = false;
  try {
    isMobile = localStorage.getItem("cc_mobile_view") === "true" || window.__CC_MOBILE_VIEW === true;
  } catch (err) {
    isMobile = window.__CC_MOBILE_VIEW === true;
  }
  if (isMobile) {
    return { w: 450, h: 800 };
  }
  return {
    w: Math.min(windowWidth, MAX_WIDTH),
    h: Math.min(windowHeight, MAX_HEIGHT)
  };
}

function getPaletteColors() {
  let pal = PALETTES[PALETTE_INDEX % PALETTES.length];
  let isBW = PALETTE_INDEX === 6;
  return {
    bg: INVERT_BG ? pal[1] : pal[0],
    ink: INVERT_BG ? pal[0] : pal[1],
    water: INVERT_BG ? (isBW ? pal[0] : "#6BA8C9") : pal[2],
    clay: INVERT_BG ? (isBW ? pal[0] : pal[3]) : pal[3],
    shelf: INVERT_BG ? (isBW ? pal[1] : "#352E26") : pal[4]
  };
}

function buildStrawTexture() {
  strawFibers = [];
  for (let i = 0; i < STRAW_COUNT; i++) {
    let ang = random(-0.35, 0.35);
    strawFibers.push({
      x: random(0, 1),
      y: random(0, 1),
      len: random(6, 22),
      ang: ang,
      wt: random(0.6, 1.3),
      alpha: random(22, 58)
    });
  }
}

function initRecorder() {
  if (!RECORD_VIDEO || typeof MediaRecorder === "undefined") return;
  try {
    let canvasEl = document.querySelector("canvas");
    if (!canvasEl || typeof canvasEl.captureStream !== "function") return;
    let stream = canvasEl.captureStream(ANIMATION_SPEED);
    let mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream, { mimeType: mime });
    mediaRecorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    mediaRecorder.onstop = function () {
      let blob = new Blob(recordedChunks, { type: mime });
      let url = URL.createObjectURL(blob);
      let link = document.createElement("a");
      link.href = url;
      link.download = "sketch2-23-mesopotamian-shaduf.webm";
      link.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    };
    mediaRecorder.start();
  } catch (err) {
    mediaRecorder = null;
  }
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  frameRate(ANIMATION_SPEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  let dims = getTargetDimensions();
  createCanvas(dims.w, dims.h);
  pixelDensity(1);
  buildStrawTexture();
  drops = [];
  canalRipples = [];

  if (!mobileListenerBound) {
    mobileListenerBound = true;
    window.addEventListener("mobileviewchange", function () {
      let nextDims = getTargetDimensions();
      resizeCanvas(nextDims.w, nextDims.h);
    });
  }

  initRecorder();
}

function windowResized() {
  let dims = getTargetDimensions();
  resizeCanvas(dims.w, dims.h);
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
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    if (!isLooping()) redraw();
  }
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - pow(-2 * x + 2, 3) / 2;
}

// Compute crisp 5-phase shaduf kinematics
function evaluateCycle(phase) {
  let ang = 0;
  let fillLevel = 0;
  let pouring = false;
  let ropeSway = 0;
  let bucketShiftX = 0;

  if (phase < 0.22) {
    // 1. Steady dip downward into river
    let u = easeInOutCubic(phase / 0.22);
    ang = lerp(ANGLE_POUR, ANGLE_DIP, u);
    fillLevel = 0;
    ropeSway = sin(u * PI) * 0.06;
  } else if (phase < 0.36) {
    // 2. Heavy pause submerging & filling bucket
    let u = (phase - 0.22) / 0.14;
    ang = ANGLE_DIP + sin(u * PI) * 0.025;
    fillLevel = u;
    ropeSway = 0;
  } else if (phase < 0.56) {
    // 3. Swift counterbalanced lift
    let u = easeInOutCubic((phase - 0.36) / 0.20);
    ang = lerp(ANGLE_DIP, ANGLE_LIFT, u);
    fillLevel = 1.0;
    ropeSway = -sin(u * PI) * 0.09;
  } else if (phase < 0.72) {
    // 4. Horizontal swing over upper irrigation shelf
    let u = easeInOutCubic((phase - 0.56) / 0.16);
    ang = lerp(ANGLE_LIFT, ANGLE_POUR, u);
    fillLevel = 1.0;
    bucketShiftX = -sin(u * HALF_PI) * 0.26;
    ropeSway = sin(u * PI) * 0.05;
  } else {
    // 5. Discrete water-drop pour cascading into upper channel
    let u = (phase - 0.72) / 0.28;
    ang = ANGLE_POUR + sin(u * PI) * 0.03;
    fillLevel = max(0, 1.0 - u * 1.15);
    pouring = u < 0.85;
    bucketShiftX = -0.26 * (1.0 - easeInOutCubic(max(0, (u - 0.7) / 0.3)));
  }

  return {
    ang: ang,
    fillLevel: fillLevel,
    pouring: pouring,
    ropeSway: ropeSway,
    bucketShiftX: bucketShiftX
  };
}

function drawStrawPaper(cols) {
  if (PALETTE_INDEX === 6) return;
  for (let i = 0; i < strawFibers.length; i++) {
    let f = strawFibers[i];
    let fc = color(cols.clay);
    fc.setAlpha(f.alpha);
    stroke(fc);
    strokeWeight(f.wt);
    let sx = f.x * width;
    let sy = f.y * height;
    line(sx, sy, sx + cos(f.ang) * f.len, sy + sin(f.ang) * f.len);
  }
}

function drawTerrainAndCanals(cols, riverTopY, shelfTopY, canalBottomY, pivotX) {
  let innerL = PADDING;
  let innerR = width - PADDING;
  let innerB = height - PADDING;

  // River bank slope and sunken water band on the right
  let bankSplitX = pivotX + (innerR - pivotX) * 0.14;
  noStroke();
  fill(cols.water);
  rect(bankSplitX, riverTopY, innerR - bankSplitX, innerB - riverTopY);

  // Subtle horizontal river ripple lines
  let rc = color(cols.bg);
  rc.setAlpha(PALETTE_INDEX === 6 ? 0 : 90);
  stroke(rc);
  strokeWeight(1);
  for (let i = 0; i < 4; i++) {
    let ry = riverTopY + 14 + i * 16;
    if (ry < innerB - 6) {
      let shift = sin(frameCount * 0.04 + i * 1.7) * 14;
      line(bankSplitX + 20 + shift, ry, innerR - 30 + shift * 0.4, ry);
    }
  }

  // Raised mudbrick shelf on the left with stepped canal tier
  let canalLeft = innerL + (bankSplitX - innerL) * 0.16;
  let canalRight = bankSplitX - (bankSplitX - innerL) * 0.24;

  noStroke();
  fill(cols.shelf);
  beginShape();
  vertex(innerL, shelfTopY);
  vertex(canalLeft, shelfTopY);
  vertex(canalLeft, canalBottomY);
  vertex(canalRight, canalBottomY);
  vertex(canalRight, shelfTopY);
  vertex(bankSplitX, shelfTopY);
  vertex(bankSplitX + 18, innerB);
  vertex(innerL, innerB);
  endShape(CLOSE);

  // Upper irrigation channel water level
  fill(cols.water);
  rect(canalLeft, canalBottomY - 18, canalRight - canalLeft, 18);

  // Bold architectural ground silhouette line
  stroke(cols.ink);
  strokeWeight(2.0);
  noFill();
  beginShape();
  vertex(innerL, shelfTopY);
  vertex(canalLeft, shelfTopY);
  vertex(canalLeft, canalBottomY);
  vertex(canalRight, canalBottomY);
  vertex(canalRight, shelfTopY);
  vertex(bankSplitX, shelfTopY);
  vertex(bankSplitX, riverTopY + 3);
  endShape();

  // Sunken earthen foundation below river
  fill(cols.ink);
  noStroke();
  beginShape();
  vertex(innerL, innerB - 24);
  vertex(bankSplitX + 22, innerB - 24);
  vertex(bankSplitX + 22, innerB);
  vertex(innerL, innerB);
  endShape(CLOSE);

  // Stepped mudbrick masonry ticks inside shelf
  let mc = color(cols.ink);
  mc.setAlpha(PALETTE_INDEX === 6 ? 120 : 65);
  stroke(mc);
  strokeWeight(0.9);
  for (let row = 0; row < 4; row++) {
    let my = shelfTopY + 26 + row * 28;
    if (my < innerB - 30) {
      line(innerL + 8, my, canalLeft - 6, my);
      line(canalRight + 6, my, bankSplitX - 6, my);
    }
  }

  return {
    canalLeft: canalLeft,
    canalRight: canalRight,
    canalWaterY: canalBottomY - 18
  };
}

function drawShaduf(cols, pivotX, pivotY, baseTopY, kin) {
  let span = width - PADDING * 2;
  let longLen = span * BEAM_LONG_RATIO;
  let shortLen = span * BEAM_SHORT_RATIO;
  let ropeLen = height * ROPE_LEN_RATIO;

  // Sturdy forked timber A-frame upright
  stroke(cols.ink);
  strokeWeight(8);
  strokeCap(SQUARE);
  line(pivotX - 18, baseTopY, pivotX - 2, pivotY);
  line(pivotX + 18, baseTopY, pivotX + 2, pivotY);
  strokeWeight(3);
  line(pivotX - 12, baseTopY - (baseTopY - pivotY) * 0.42, pivotX + 12, baseTopY - (baseTopY - pivotY) * 0.42);

  // Lever beam endpoints (long arm right toward river, short counterweight arm left)
  let tipRightX = pivotX + cos(kin.ang) * longLen;
  let tipRightY = pivotY + sin(kin.ang) * longLen;
  let tipLeftX = pivotX - cos(kin.ang) * shortLen;
  let tipLeftY = pivotY - sin(kin.ang) * shortLen;

  // Main tapered wooden beam
  stroke(cols.ink);
  strokeWeight(5.5);
  line(tipLeftX, tipLeftY, pivotX, pivotY);
  strokeWeight(3.6);
  line(pivotX, pivotY, tipRightX, tipRightY);

  // Counterweight clay mass on short left arm
  let cwW = 28;
  let cwH = 38;
  fill(cols.clay);
  stroke(cols.ink);
  strokeWeight(1.8);
  beginShape();
  vertex(tipLeftX - cwW * 0.45, tipLeftY - 6);
  vertex(tipLeftX + cwW * 0.45, tipLeftY - 6);
  vertex(tipLeftX + cwW * 0.62, tipLeftY + cwH * 0.68);
  vertex(tipLeftX, tipLeftY + cwH);
  vertex(tipLeftX - cwW * 0.62, tipLeftY + cwH * 0.68);
  endShape(CLOSE);

  // Suspended rope and bucket at tip of long arm
  let bucketX = tipRightX + sin(kin.ropeSway) * ropeLen + kin.bucketShiftX * longLen;
  let bucketY = tipRightY + cos(kin.ropeSway) * ropeLen;

  stroke(cols.ink);
  strokeWeight(1.6);
  line(tipRightX, tipRightY, bucketX, bucketY);

  // Bucket trapezoid silhouette (tilts during pour)
  let tilt = kin.pouring ? -0.62 : 0;
  push();
  translate(bucketX, bucketY + 12);
  rotate(tilt);
  fill(cols.ink);
  noStroke();
  beginShape();
  vertex(-12, -10);
  vertex(12, -10);
  vertex(8, 12);
  vertex(-8, 12);
  endShape(CLOSE);
  if (kin.fillLevel > 0.05) {
    fill(cols.water);
    let fh = 18 * kin.fillLevel;
    rect(-8.5, 10 - fh, 17, fh);
  }
  pop();

  // Pivot axle bolt
  fill(cols.bg);
  stroke(cols.ink);
  strokeWeight(2.2);
  circle(pivotX, pivotY, 11);

  return {
    tipX: bucketX + (kin.pouring ? -12 : 0),
    tipY: bucketY + 10
  };
}

function updateAndDrawDrops(cols, spoutX, spoutY, canal, pouring) {
  if (pouring && frameCount % 2 === 0 && drops.length < MAX_DROPS) {
    drops.push({
      x: spoutX + random(-3, 3),
      y: spoutY + random(-2, 2),
      vx: random(-2.2, -0.7),
      vy: random(0.4, 1.8),
      sz: random(3.2, 6.0)
    });
  }

  noStroke();
  for (let i = drops.length - 1; i >= 0; i--) {
    let dr = drops[i];
    dr.vy += GRAVITY;
    dr.x += dr.vx;
    dr.y += dr.vy;

    if (dr.y >= canal.canalWaterY) {
      if (dr.x >= canal.canalLeft && dr.x <= canal.canalRight) {
        canalRipples.push({ x: dr.x, age: 0 });
      }
      drops.splice(i, 1);
      continue;
    }

    fill(cols.water);
    ellipse(dr.x, dr.y, dr.sz * 0.82, dr.sz * 1.35);
  }

  noFill();
  for (let i = canalRipples.length - 1; i >= 0; i--) {
    let rp = canalRipples[i];
    rp.age += 1;
    if (rp.age > 24) {
      canalRipples.splice(i, 1);
      continue;
    }
    let u = rp.age / 24;
    let rc = color(cols.bg);
    rc.setAlpha(PALETTE_INDEX === 6 ? 200 : (1 - u) * 190);
    stroke(rc);
    strokeWeight(1.2);
    let rw = 6 + u * 26;
    line(rp.x - rw * 0.5, canal.canalWaterY + 2, rp.x + rw * 0.5, canal.canalWaterY + 2);
  }
}

function drawElevationTicks(cols, riverTopY, shelfTopY) {
  let tc = color(cols.ink);
  tc.setAlpha(PALETTE_INDEX === 6 ? 180 : 105);
  stroke(tc);
  strokeWeight(0.9);
  noFill();
  rect(PADDING, PADDING, width - PADDING * 2, height - PADDING * 2);

  // Subtle vertical elevation scale on left margin
  let sx = PADDING + 10;
  line(sx, shelfTopY, sx, riverTopY);
  line(sx - 4, shelfTopY, sx + 4, shelfTopY);
  line(sx - 4, riverTopY, sx + 4, riverTopY);

  if (!SHOW_GRID) return;
  line(width * 0.5, PADDING, width * 0.5, height - PADDING);
  line(PADDING, height * 0.5, width - PADDING, height * 0.5);
}

function draw() {
  let cols = getPaletteColors();
  background(cols.bg);

  drawStrawPaper(cols);

  let innerH = height - PADDING * 2;
  let shelfTopY = PADDING + innerH * 0.64;
  let canalBottomY = shelfTopY + innerH * 0.11;
  let riverTopY = PADDING + innerH * 0.80;
  let pivotX = PADDING + (width - PADDING * 2) * 0.48;
  let pivotY = PADDING + innerH * 0.34;

  let phase = (frameCount % CYCLE_FRAMES) / CYCLE_FRAMES;
  let kin = evaluateCycle(phase);

  let canal = drawTerrainAndCanals(cols, riverTopY, shelfTopY, canalBottomY, pivotX);
  let bucketTip = drawShaduf(cols, pivotX, pivotY, shelfTopY, kin);
  updateAndDrawDrops(cols, bucketTip.tipX, bucketTip.tipY, canal, kin.pouring);
  drawElevationTicks(cols, riverTopY, shelfTopY);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-23-mesopotamian-shaduf-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    noLoop();
  }
}

function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = ["Click canvas : Cycle 7 palettes","G            : Toggle reference grid","? or H       : Toggle help menu","Esc          : Close help menu"];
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

function keyPressed() {
  let activeTag = document.activeElement && document.activeElement.tagName
    ? document.activeElement.tagName.toLowerCase()
    : "";
  if (activeTag === "input" || activeTag === "select" || activeTag === "textarea") return;
  if (key === "?" || key === "h" || key === "H") {
    SHOW_HELP = !SHOW_HELP;
    if (!isLooping()) redraw();
  } else if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
    if (!isLooping()) redraw();
  } else if (keyCode === ESCAPE && SHOW_HELP) {
    SHOW_HELP = false;
    if (!isLooping()) redraw();
  }
}
