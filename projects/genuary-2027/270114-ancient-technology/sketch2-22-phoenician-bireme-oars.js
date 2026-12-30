/**
 * Sketch 2-22: Phoenician Bireme Oar-Phase Kinematics
 * Sleek horizontal top-down hull silhouette cutting across a wide textured
 * sea-blue field with two staggered tiers of articulated oars driven by
 * phase-shifted elliptical stroke cycles traveling from stern to bow. Each
 * blade dip spawns expanding V-shaped wake ripples rendered in thin pale bone
 * arcs over indigo wash, blending crisp rhythm and forward movement.
 *
 * Version: 2026.12.30.13.39.22
 */

// --- Global Parameters ---
let SEED = 2222; // default: 2222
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
const TECH_SUMMARY = "Phoenician biremes stacked two staggered banks of rowers to boost speed and thrust without lengthening the hull."; // brief explanation shown in help menu

let UPPER_OARS_PER_SIDE = 9; // default: 9
let LOWER_OARS_PER_SIDE = 8; // default: 8
let HULL_LENGTH_RATIO = 0.62; // default: 0.62
let HULL_BEAM_RATIO = 0.115; // default: 0.115
let OAR_PHASE_STEP = 0.42; // default: 0.42
let TIER_PHASE_OFFSET = 1.55; // default: 1.55
let STROKE_SPEED = 0.055; // default: 0.055
let OAR_REACH_RATIO = 0.165; // default: 0.165
let OAR_SWEEP_RAD = 0.46; // default: 0.46
let WAKE_LIFETIME = 72; // default: 72
let WAKE_DRIFT_SPEED = 1.85; // default: 1.85
let SEA_WASH_LINES = 140; // default: 140
let MAX_WAKE_RIPPLES = 260; // default: 260
let BOW_WAKE_COUNT = 22; // default: 22

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure B&W
// Order: [seaBg, hullDark, boneHighlight, bronzeAccent, midWash]
let PALETTES = [
  // 0: Mediterranean Indigo & Bone (Kuler)
  ["#193047", "#111B24", "#ECE4D0", "#C48A47", "#2B4D6A"],
  // 1: Aegean Dusk & Cedar (Kuler)
  ["#1E2D3D", "#2E1C14", "#F2E6D0", "#C96A3A", "#344C63"],
  // 2: Tyrian Slate & Ivory (Kuler)
  ["#222638", "#14141C", "#F0E9DC", "#A65363", "#3B405E"],
  // 3: Levantine Teal & Sand (Kuler)
  ["#173B3E", "#19211F", "#EFE6D2", "#C79C57", "#2B5B5E"],
  // 4: Dawn Sea & Ochre (Kuler)
  ["#2D4252", "#1C1A18", "#F4EFE6", "#D48452", "#476072"],
  // 5: Grayscale
  ["#2B2B2B", "#101010", "#EDEDED", "#9A9A9A", "#4A4A4A"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

let oars = [];
let ripples = [];
let washLines = [];
let mediaRecorder = null;
let recordedChunks = [];
let mobileListenerBound = false;
let simTime = 0;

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
    bg: INVERT_BG ? pal[2] : pal[0],
    hull: INVERT_BG ? pal[0] : pal[1],
    bone: INVERT_BG ? pal[1] : pal[2],
    accent: INVERT_BG ? (isBW ? pal[0] : pal[3]) : pal[3],
    wash: INVERT_BG ? (isBW ? pal[2] : pal[4]) : pal[4]
  };
}

function buildSeaWash() {
  washLines = [];
  for (let i = 0; i < SEA_WASH_LINES; i++) {
    washLines.push({
      y: random(0, 1),
      x: random(0, 1),
      len: random(0.08, 0.34),
      wt: random(0.8, 2.8),
      spd: random(0.5, 1.5),
      alpha: random(18, 52)
    });
  }
}

function buildOars() {
  oars = [];
  // Upper tier (thranite)
  for (let i = 0; i < UPPER_OARS_PER_SIDE; i++) {
    let t = (i + 0.5) / UPPER_OARS_PER_SIDE;
    let u = lerp(-0.34, 0.33, t);
    oars.push({ side: -1, tier: 1, u: u, idx: i, lastDip: false });
    oars.push({ side: 1, tier: 1, u: u, idx: i, lastDip: false });
  }
  // Lower tier (zygiite) staggered between upper oars
  for (let i = 0; i < LOWER_OARS_PER_SIDE; i++) {
    let t = (i + 0.5) / LOWER_OARS_PER_SIDE;
    let u = lerp(-0.29, 0.28, t);
    oars.push({ side: -1, tier: 0, u: u, idx: i, lastDip: false });
    oars.push({ side: 1, tier: 0, u: u, idx: i, lastDip: false });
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
      link.download = "sketch2-22-phoenician-bireme-oars.webm";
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
  buildSeaWash();
  buildOars();
  ripples = [];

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

function hullHalfBeam(u, beamMax) {
  // u in [-0.5, 0.5]: stern at -0.5, pointed bow at +0.5
  let n = u * 2.0; // -1..1
  if (n >= 0) {
    return beamMax * pow(max(0, 1.0 - n * n), 0.62);
  }
  return beamMax * pow(max(0, 1.0 - n * n), 0.78);
}

function drawSeaTexture(cols) {
  if (PALETTE_INDEX === 6) return;
  let offsetDrift = (simTime * 0.42) % 1.0;
  for (let i = 0; i < washLines.length; i++) {
    let wl = washLines[i];
    let c = color(cols.wash);
    c.setAlpha(wl.alpha);
    stroke(c);
    strokeWeight(wl.wt);
    let xNorm = (wl.x - offsetDrift * wl.spd) % 1.0;
    if (xNorm < 0) xNorm += 1.0;
    let sx = xNorm * width;
    let sy = wl.y * height;
    line(sx, sy, sx + wl.len * width, sy);
  }
}

function drawBowAndSternWakes(cols, cx, cy, hullLen, beamMax) {
  let bowX = cx + hullLen * 0.56;
  let sternX = cx - hullLen * 0.5;
  noFill();
  for (let i = 0; i < BOW_WAKE_COUNT; i++) {
    let prog = ((i / BOW_WAKE_COUNT) + (simTime * 0.008)) % 1.0;
    let spreadY = beamMax * 0.25 + prog * min(width, height) * 0.34;
    let backX = bowX - prog * hullLen * 1.15;
    let alphaVal = (1.0 - prog) * 115;
    let wc = color(cols.bone);
    wc.setAlpha(PALETTE_INDEX === 6 ? 180 : alphaVal);
    stroke(wc);
    strokeWeight(lerp(1.7, 0.5, prog));
    line(bowX - prog * 18, cy, backX, cy - spreadY);
    line(bowX - prog * 18, cy, backX, cy + spreadY);
  }

  // Stern disturbance ticks
  let sc = color(cols.bone);
  sc.setAlpha(PALETTE_INDEX === 6 ? 160 : 75);
  stroke(sc);
  strokeWeight(1.0);
  for (let i = 0; i < 6; i++) {
    let dx = (i * 18 + (simTime * 1.4) % 18);
    let halfH = beamMax * (0.28 - i * 0.032);
    line(sternX - dx, cy - halfH, sternX - dx - 10, cy - halfH * 0.85);
    line(sternX - dx, cy + halfH, sternX - dx - 10, cy + halfH * 0.85);
  }
}

function updateAndDrawRipples(cols) {
  noFill();
  for (let i = ripples.length - 1; i >= 0; i--) {
    let rp = ripples[i];
    rp.age += 1;
    rp.x -= WAKE_DRIFT_SPEED;
    if (rp.age >= WAKE_LIFETIME || rp.x < -80) {
      ripples.splice(i, 1);
      continue;
    }
    let norm = rp.age / WAKE_LIFETIME;
    let rad = 5 + norm * (rp.tier === 1 ? 46 : 36);
    let alphaVal = (1.0 - norm) * (rp.tier === 1 ? 155 : 105);
    let rc = color(cols.bone);
    rc.setAlpha(PALETTE_INDEX === 6 ? (norm < 0.7 ? 210 : 0) : alphaVal);
    stroke(rc);
    strokeWeight(lerp(1.5, 0.45, norm));

    // Expanding V-shaped wake arc drifting aft
    let arcSpan = 0.85;
    let centerAng = rp.side < 0 ? -HALF_PI - 0.18 : HALF_PI + 0.18;
    arc(rp.x, rp.y, rad * 2.1, rad * 1.35, centerAng - arcSpan, centerAng + arcSpan);
  }
}

function drawOars(cols, cx, cy, hullLen, beamMax) {
  let reachBase = min(width, height) * OAR_REACH_RATIO;
  for (let i = 0; i < oars.length; i++) {
    let oar = oars[i];
    // Wave travels from stern (-u) toward bow (+u)
    let phase = simTime * STROKE_SPEED - oar.u * 6.2 * OAR_PHASE_STEP - (oar.tier === 0 ? TIER_PHASE_OFFSET : 0);
    let sweep = cos(phase) * OAR_SWEEP_RAD;
    let dip = sin(phase); // > 0 means blade dipped in water
    let isDipped = dip > 0.12;

    let attachX = cx + oar.u * hullLen;
    let localBeam = hullHalfBeam(oar.u, beamMax);
    let attachY = cy + oar.side * (localBeam * (oar.tier === 1 ? 0.92 : 0.74));
    let len = reachBase * (oar.tier === 1 ? 1.08 : 0.84) * (0.94 + 0.12 * dip);

    let bladeX = attachX + sin(sweep) * len;
    let bladeY = attachY + oar.side * cos(sweep) * len;

    // Trigger ripple when blade enters water
    if (isDipped && !oar.lastDip && ripples.length < MAX_WAKE_RIPPLES) {
      ripples.push({
        x: bladeX,
        y: bladeY,
        side: oar.side,
        tier: oar.tier,
        age: 0
      });
    }
    oar.lastDip = isDipped;

    // Oar shaft
    let shaftCol = color(oar.tier === 1 ? cols.bone : cols.accent);
    shaftCol.setAlpha(PALETTE_INDEX === 6 ? 255 : (isDipped ? 235 : 155));
    stroke(shaftCol);
    strokeWeight(oar.tier === 1 ? 1.85 : 1.35);
    line(attachX, attachY, bladeX, bladeY);

    // Oar blade tip
    let bx1 = bladeX - sin(sweep) * 11;
    let by1 = bladeY - oar.side * cos(sweep) * 11;
    strokeWeight(oar.tier === 1 ? 4.2 : 3.2);
    line(bx1, by1, bladeX, bladeY);

    // Oarport pivot dot
    noStroke();
    fill(cols.accent);
    circle(attachX, attachY, oar.tier === 1 ? 3.2 : 2.6);
  }
}

function drawHull(cols, cx, cy, hullLen, beamMax) {
  let halfL = hullLen * 0.5;
  let steps = 40;

  // Outer hull silhouette
  fill(cols.hull);
  stroke(cols.bone);
  strokeWeight(1.5);
  beginShape();
  for (let i = 0; i <= steps; i++) {
    let u = lerp(-0.5, 0.5, i / steps);
    let hx = cx + u * hullLen;
    let hy = cy - hullHalfBeam(u, beamMax);
    vertex(hx, hy);
  }
  // Bronze ram extension at bow
  vertex(cx + halfL + beamMax * 0.62, cy);
  for (let i = steps; i >= 0; i--) {
    let u = lerp(-0.5, 0.5, i / steps);
    let hx = cx + u * hullLen;
    let hy = cy + hullHalfBeam(u, beamMax);
    vertex(hx, hy);
  }
  // Tapered sternpost curl
  vertex(cx - halfL - beamMax * 0.28, cy);
  endShape(CLOSE);

  // Bronze ram tip highlight
  noStroke();
  fill(cols.accent);
  triangle(
    cx + halfL * 0.94, cy - beamMax * 0.14,
    cx + halfL + beamMax * 0.62, cy,
    cx + halfL * 0.94, cy + beamMax * 0.14
  );

  // Deck center spine & thwarts
  let deckCol = color(cols.accent);
  deckCol.setAlpha(PALETTE_INDEX === 6 ? 255 : 175);
  stroke(deckCol);
  strokeWeight(1.2);
  line(cx - halfL * 0.88, cy, cx + halfL * 0.84, cy);

  let thwartCol = color(cols.bone);
  thwartCol.setAlpha(PALETTE_INDEX === 6 ? 180 : 95);
  stroke(thwartCol);
  strokeWeight(0.8);
  for (let i = 0; i < UPPER_OARS_PER_SIDE; i++) {
    let u = lerp(-0.34, 0.33, (i + 0.5) / UPPER_OARS_PER_SIDE);
    let tx = cx + u * hullLen;
    let hb = hullHalfBeam(u, beamMax) * 0.72;
    line(tx, cy - hb, tx, cy + hb);
  }

  // Mast step circle
  fill(cols.bg);
  stroke(cols.accent);
  strokeWeight(1.3);
  circle(cx + hullLen * 0.03, cy, beamMax * 0.34);

  // Twin steering oars (stern rudders)
  stroke(cols.bone);
  strokeWeight(1.8);
  line(cx - halfL * 0.78, cy - beamMax * 0.55, cx - halfL * 1.06, cy - beamMax * 0.95);
  line(cx - halfL * 0.78, cy + beamMax * 0.55, cx - halfL * 1.06, cy + beamMax * 0.95);
}

function drawFrameAndGrid(cols) {
  let fc = color(cols.bone);
  fc.setAlpha(PALETTE_INDEX === 6 ? 200 : 75);
  stroke(fc);
  strokeWeight(1);
  noFill();
  rect(PADDING, PADDING, width - PADDING * 2, height - PADDING * 2);

  if (!SHOW_GRID) return;
  line(PADDING, height * 0.5, width - PADDING, height * 0.5);
  line(width * 0.5, PADDING, width * 0.5, height - PADDING);
}

function draw() {
  simTime += 1;
  let cols = getPaletteColors();
  background(cols.bg);

  let cx = width * 0.5;
  let cy = height * 0.5;
  let hullLen = (width - PADDING * 2) * HULL_LENGTH_RATIO;
  let beamMax = min(width, height) * HULL_BEAM_RATIO * 0.5;

  drawSeaTexture(cols);
  drawBowAndSternWakes(cols, cx, cy, hullLen, beamMax);
  updateAndDrawRipples(cols);
  drawOars(cols, cx, cy, hullLen, beamMax);
  drawHull(cols, cx, cy, hullLen, beamMax);
  drawFrameAndGrid(cols);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-22-phoenician-bireme-oars-" + nf(frameCount, 4), "png");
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
