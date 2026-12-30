/**
 * Sketch 2-9: Greek Fire Siphon Fluid Jet
 * Description: Byzantine pressurized siphon jetting ballistic amber arcs
 *   through a buoyant thermal curl smoke field with extreme asymmetrical
 *   corner tension and burst-and-decay pressure cycles.
 * Version: 2026.12.30.13.39.09
 */

// --- Global Parameters ---
let SEED = 27011409; // default: 27011409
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
const TECH_SUMMARY = "Byzantine siphons pressurized and projected incendiary Greek fire from bronze nozzles across naval engagements."; // brief explanation shown in help menu

// Siphon & fluid simulation parameters
let NOZZLE_X_RATIO = 0.14; // default: 0.14
let NOZZLE_Y_RATIO = 0.80; // default: 0.80
let BASE_JET_ANGLE = -0.66; // default: -0.66
let MAX_JET_PARTICLES = 420; // default: 420
let MAX_SMOKE_PARTICLES = 220; // default: 220
let JET_SPAWN_PER_FRAME = 14; // default: 14
let JET_SPEED_MIN = 8.2; // default: 8.2
let JET_SPEED_MAX = 13.8; // default: 13.8
let JET_SPREAD_RAD = 0.085; // default: 0.085
let JET_GRAVITY = 0.175; // default: 0.175
let JET_DRAG = 0.992; // default: 0.992
let SMOKE_BUOYANCY = 0.045; // default: 0.045
let CURL_NOISE_SCALE = 0.0065; // default: 0.0065
let CURL_STRENGTH = 0.18; // default: 0.18
let PRESSURE_CYCLE_FRAMES = 140; // default: 140
let PARCHMENT_SPECKS = 1400; // default: 1400
let GRID_STEP_PX = 48; // default: 48

// 7 Palettes: 5 Adobe Kuler-inspired, 1 Grayscale, 1 Pure Black & White
const PALETTES = [
  // 0: Parchment, Burnished Amber & Soot
  { bg: "#ECE3D3", fg: "#211B18", accent1: "#D96B27", accent2: "#8E4B23", muted: "#C2B49E" },
  // 1: Byzantine Gold & Charcoal
  { bg: "#E8E0CF", fg: "#1D1B1A", accent1: "#C97D28", accent2: "#99341F", muted: "#BEB29B" },
  // 2: Nocturnal Aegean Blaze
  { bg: "#171412", fg: "#E6DAC6", accent1: "#F29436", accent2: "#B83B1F", muted: "#3A312C" },
  // 3: Aged Vellum & Naphtha Ember
  { bg: "#F0E9DC", fg: "#282220", accent1: "#CE5523", accent2: "#A67C46", muted: "#CBC1B0" },
  // 4: Sea Smoke & Copper Bronze
  { bg: "#E5E2DB", fg: "#22262A", accent1: "#CC6A2C", accent2: "#5F6B75", muted: "#BCB7AD" },
  // 5: Grayscale
  { bg: "#EAEAEA", fg: "#1E1E1E", accent1: "#585858", accent2: "#8C8C8C", muted: "#CCCCCC" },
  // 6: Pure Black & White
  { bg: "#FFFFFF", fg: "#000000", accent1: "#000000", accent2: "#000000", muted: "#FFFFFF" }
];

// --- Runtime State ---
let cnv;
let bgLayer = null;
let mediaRecorder = null;
let recordedChunks = [];
let isMobileView = false;
let isPaused = false;

let jetParticles = [];
let smokeParticles = [];
let manualPressureBoost = 0;
let pressureLevel = 0.7;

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

function isDarkColor(hexStr) {
  const rgb = hexToRgbValues(hexStr);
  return (rgb.r * 0.299 + rgb.g * 0.587 + rgb.b * 0.114) < 120;
}

function buildBackgroundLayer() {
  const pal = getActivePalette();
  const fgRgb = hexToRgbValues(pal.fg);
  const mutedRgb = hexToRgbValues(pal.muted);

  bgLayer = createGraphics(width, height);
  bgLayer.pixelDensity(1);
  bgLayer.background(pal.bg);

  randomSeed(SEED);
  bgLayer.noStroke();
  for (let i = 0; i < PARCHMENT_SPECKS; i++) {
    const sx = random(width);
    const sy = random(height);
    const sz = random(0.6, 2.0);
    if (random() < 0.6) {
      bgLayer.fill(mutedRgb.r, mutedRgb.g, mutedRgb.b, random(10, 28));
    } else {
      bgLayer.fill(fgRgb.r, fgRgb.g, fgRgb.b, random(5, 16));
    }
    bgLayer.rect(sx, sy, sz, sz);
  }
}

function resetSimulation() {
  randomSeed(SEED);
  noiseSeed(SEED);
  buildBackgroundLayer();
  jetParticles = [];
  smokeParticles = [];
  manualPressureBoost = 0;
  pressureLevel = 0.7;
}

function getNozzleTip() {
  const bx = width * NOZZLE_X_RATIO;
  const by = height * NOZZLE_Y_RATIO;
  const len = 48;
  return {
    bx,
    by,
    tipX: bx + Math.cos(BASE_JET_ANGLE) * len,
    tipY: by + Math.sin(BASE_JET_ANGLE) * len
  };
}

function spawnJetParticle(tipX, tipY) {
  if (jetParticles.length >= MAX_JET_PARTICLES) {
    jetParticles.shift();
  }
  const spd = lerp(JET_SPEED_MIN, JET_SPEED_MAX, pressureLevel) * random(0.86, 1.14);
  const ang = BASE_JET_ANGLE + random(-JET_SPREAD_RAD, JET_SPREAD_RAD);
  jetParticles.push({
    x: tipX,
    y: tipY,
    px: tipX,
    py: tipY,
    vx: Math.cos(ang) * spd,
    vy: Math.sin(ang) * spd,
    life: 1.0,
    decay: random(0.014, 0.028),
    heat: random(0.75, 1.0),
    size: random(3.5, 9.5)
  });
}

function spawnSmokePlume(x, y, vx, vy) {
  if (smokeParticles.length >= MAX_SMOKE_PARTICLES) {
    smokeParticles.shift();
  }
  smokeParticles.push({
    x,
    y,
    vx: vx * 0.22 + random(-0.4, 0.4),
    vy: vy * 0.12 - random(0.3, 1.1),
    radius: random(16, 36),
    life: 1.0,
    decay: random(0.008, 0.018),
    tint: random(0.3, 1.0)
  });
}

function stepFluid() {
  manualPressureBoost *= 0.94;
  const phase = (frameCount % PRESSURE_CYCLE_FRAMES) / PRESSURE_CYCLE_FRAMES;
  const pumpWave = phase < 0.28 ? Math.sin((phase / 0.28) * HALF_PI) : Math.pow(1 - (phase - 0.28) / 0.72, 1.5);
  pressureLevel = constrain(0.32 + pumpWave * 0.68 + manualPressureBoost, 0.22, 1.25);

  const nozzle = getNozzleTip();
  const spawnCount = Math.max(2, Math.round(JET_SPAWN_PER_FRAME * pressureLevel));
  for (let i = 0; i < spawnCount; i++) {
    spawnJetParticle(nozzle.tipX, nozzle.tipY);
  }

  // Update ballistic amber jet particles
  for (let i = jetParticles.length - 1; i >= 0; i--) {
    const p = jetParticles[i];
    p.px = p.x;
    p.py = p.y;
    p.vx *= JET_DRAG;
    p.vy = p.vy * JET_DRAG + JET_GRAVITY;
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;
    p.heat = Math.max(0, p.heat - p.decay * 1.1);

    if (p.life < 0.42 && random() < 0.16) {
      spawnSmokePlume(p.x, p.y, p.vx, p.vy);
    }
    if (p.life <= 0 || p.x > width + 80 || p.y > height + 80) {
      if (random() < 0.35) {
        spawnSmokePlume(p.x, p.y, p.vx, p.vy);
      }
      jetParticles.splice(i, 1);
    }
  }

  // Update buoyant thermal curl smoke field
  const t = frameCount * 0.008;
  for (let i = smokeParticles.length - 1; i >= 0; i--) {
    const s = smokeParticles[i];
    const eps = 0.04;
    const n1 = noise(s.x * CURL_NOISE_SCALE, s.y * CURL_NOISE_SCALE + eps, t);
    const n2 = noise(s.x * CURL_NOISE_SCALE, s.y * CURL_NOISE_SCALE - eps, t);
    const n3 = noise(s.x * CURL_NOISE_SCALE + eps, s.y * CURL_NOISE_SCALE, t);
    const n4 = noise(s.x * CURL_NOISE_SCALE - eps, s.y * CURL_NOISE_SCALE, t);
    const curlX = (n1 - n2) / (2 * eps);
    const curlY = -(n3 - n4) / (2 * eps);

    s.vx = s.vx * 0.96 + curlX * CURL_STRENGTH * 0.25 + 0.02;
    s.vy = s.vy * 0.96 + curlY * CURL_STRENGTH * 0.25 - SMOKE_BUOYANCY;
    s.x += s.vx;
    s.y += s.vy;
    s.radius += 0.48;
    s.life -= s.decay;

    if (s.life <= 0 || s.y < -100 || s.x > width + 120) {
      smokeParticles.splice(i, 1);
    }
  }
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

function drawSmokeLayer(pal) {
  const fgRgb = hexToRgbValues(pal.fg);
  const mutedRgb = hexToRgbValues(pal.muted);
  const darkBg = isDarkColor(pal.bg);

  push();
  blendMode(darkBg ? SCREEN : MULTIPLY);
  noStroke();
  for (let i = 0; i < smokeParticles.length; i++) {
    const s = smokeParticles[i];
    const alphaVal = s.life * (darkBg ? 26 : 34);
    if (s.tint > 0.5) {
      fill(fgRgb.r, fgRgb.g, fgRgb.b, alphaVal * 0.85);
    } else {
      fill(mutedRgb.r, mutedRgb.g, mutedRgb.b, alphaVal * 1.15);
    }
    ellipse(s.x, s.y, s.radius * 2, s.radius * 1.65);
  }
  blendMode(BLEND);
  pop();
}

function drawJetLayer(pal) {
  const acc1Rgb = hexToRgbValues(pal.accent1);
  const acc2Rgb = hexToRgbValues(pal.accent2);
  const fgRgb = hexToRgbValues(pal.fg);
  const darkBg = isDarkColor(pal.bg);

  // Main glazed amber arcs
  push();
  blendMode(darkBg ? ADD : BLEND);
  for (let i = 0; i < jetParticles.length; i++) {
    const p = jetParticles[i];
    const r = lerp(acc2Rgb.r, acc1Rgb.r, p.heat);
    const g = lerp(acc2Rgb.g, acc1Rgb.g, p.heat);
    const b = lerp(acc2Rgb.b, acc1Rgb.b, p.heat);

    stroke(r, g, b, p.life * (darkBg ? 150 : 190));
    strokeWeight(p.size * (0.45 + p.life * 0.65));
    line(p.px, p.py, p.x, p.y);

    // Hot inner ember core
    if (p.heat > 0.35) {
      stroke(255, 226, 165, p.life * (darkBg ? 185 : 140));
      strokeWeight(Math.max(1.0, p.size * 0.28 * p.life));
      line(p.px, p.py, p.x, p.y);
    }
  }
  blendMode(BLEND);
  pop();

  // Spent soot ember specks
  noStroke();
  for (let i = 0; i < jetParticles.length; i++) {
    const p = jetParticles[i];
    if (p.heat < 0.35) {
      fill(fgRgb.r, fgRgb.g, fgRgb.b, p.life * 130);
      ellipse(p.x, p.y, 2.2, 2.2);
    }
  }
}

function drawSiphonNozzle(pal) {
  const fgRgb = hexToRgbValues(pal.fg);
  const acc2Rgb = hexToRgbValues(pal.accent2);
  const nozzle = getNozzleTip();

  push();
  translate(nozzle.bx, nozzle.by);

  // Anchor bronze reservoir silhouette in lower-left corner
  noStroke();
  fill(fgRgb.r, fgRgb.g, fgRgb.b, 240);
  rect(-74, -18, 66, 98, 4);
  fill(acc2Rgb.r, acc2Rgb.g, acc2Rgb.b, 140);
  rect(-66, -10, 12, 82);

  // Pressure gauge arc ticks near nozzle base
  noFill();
  stroke(fgRgb.r, fgRgb.g, fgRgb.b, 120);
  strokeWeight(1.1);
  arc(0, 0, 56, 56, BASE_JET_ANGLE - 0.55, BASE_JET_ANGLE + 0.55);

  const pTickAng = lerp(BASE_JET_ANGLE + 0.45, BASE_JET_ANGLE - 0.45, constrain(pressureLevel, 0, 1));
  stroke(acc2Rgb.r, acc2Rgb.g, acc2Rgb.b, 240);
  strokeWeight(2);
  line(
    Math.cos(pTickAng) * 24,
    Math.sin(pTickAng) * 24,
    Math.cos(pTickAng) * 34,
    Math.sin(pTickAng) * 34
  );

  // Pressurized siphon barrel
  rotate(BASE_JET_ANGLE);
  fill(fgRgb.r, fgRgb.g, fgRgb.b, 248);
  noStroke();
  beginShape();
  vertex(-22, -13);
  vertex(44, -6);
  vertex(50, -9);
  vertex(50, 9);
  vertex(44, 6);
  vertex(-22, 13);
  endShape(CLOSE);

  // Collar bands
  fill(acc2Rgb.r, acc2Rgb.g, acc2Rgb.b, 210);
  rect(8, -10, 5, 20);
  rect(32, -8, 4, 16);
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
    resetSimulation();
  });

  resetSimulation();
  startRecordingIfEnabled();
}

function windowResized() {
  const nextSz = getCanvasSize();
  if (nextSz.w !== width || nextSz.h !== height) {
    resizeCanvas(nextSz.w, nextSz.h);
    resetSimulation();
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
    manualPressureBoost = 0.65;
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
    resetSimulation();
  } else if (key === "p" || key === "P") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    buildBackgroundLayer();
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    buildBackgroundLayer();
  } else if (key === "g" || key === "G") {
    SHOW_GRID = !SHOW_GRID;
  }
}

function draw() {
  const pal = getActivePalette();

  if (!isPaused) {
    stepFluid();
  }

  image(bgLayer, 0, 0);
  drawGridOverlay(pal);
  drawSmokeLayer(pal);
  drawJetLayer(pal);
  drawSiphonNozzle(pal);

  drawHelpOverlay();
  if (SAVE_FRAMES) {
    saveCanvas("sketch2-9-greek-fire-siphon-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}
