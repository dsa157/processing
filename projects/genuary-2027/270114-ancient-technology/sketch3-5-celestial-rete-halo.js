/**
 * Sketch 3-5: Celestial Rete Halo (after Islamic Astrolabe)
 * Pure contemporary glowing abstract artwork inspired by the stereographic
 * projection rings of an Islamic astrolabe. Tilted celestial latitudes
 * invert into delicate overlapping rings of liquid brass and cobalt light
 * suspended off-center, while the outer ecliptic rete rotates glacially
 * against fixed horizon arcs. Tiny glowing star-pointer sparks orbit exact
 * ecliptic intersections. Zero diagrams or labels.
 *
 * Version: 2026.12.30.13.58.05
 */

// --- Global Parameters ---
const SEED = 20270305; // default: 20270305
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
let INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const RECORD_VIDEO = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
let PALETTE_INDEX = 0; // default: 0
const SHOW_GRID = false; // default: false
let SHOW_HELP = false; // default: false
const TECH_SUMMARY = "The Islamic astrolabe used stereographic projection plates and a rotating star-pointer rete to solve celestial time."; // default: 1-sentence summary

const LAT_PRESETS = [24, 38, 52, 66]; // default: 24, 38, 52, 66 deg projection latitude
let LAT_PRESET_INDEX = 1; // default: 1 (38 deg)
const RETE_ROT_SPEED = 0.0045; // default: 0.0045 rad/frame
const ALMUCANTAR_COUNT = 8; // default: 8 altitude circles
const STAR_COUNT = 16; // default: 16 orbiting star-pointer sparks
const AMBIENT_STARS = 90; // default: 90 background dust stars
const OFFSET_X_RATIO = 0.05; // default: 0.05
const OFFSET_Y_RATIO = -0.04; // default: -0.04
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: Subtle, Radiant, Supernova
let GLOW_INDEX = 1; // default: 1
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, liquidBrass, cobaltRing, starFlare, ivoryCore]
const PALETTES = [
  // 0: Midnight Indigo, Liquid Brass & Cobalt
  ["#040610", "#F5C469", "#3B7BFF", "#6CF0FF", "#FFF9EC"],
  // 1: Deep Sapphire, Rose Gold & Cyan
  ["#040712", "#FF9A8B", "#2D6CDF", "#7DF9FF", "#FFF3F0"],
  // 2: Velvet Obsidian, Pale Amber & Violet
  ["#07040F", "#FFD166", "#7A4DFF", "#5CE1E6", "#FFF8E1"],
  // 3: Carbon Emerald, Burnished Gold & Mint
  ["#040B0A", "#E9C46A", "#1E9E89", "#80FFDB", "#F4FFF9"],
  // 4: Smoked Garnet, Silver & Coral
  ["#0A0407", "#F2E9E4", "#C94C6D", "#FFBE76", "#FFFFFF"],
  // 5: Grayscale
  ["#0A0A0A", "#E0E0E0", "#737373", "#FFFFFF", "#F5F5F5"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let reteAngle = 0;
let starPointers = [];
let bgStars = [];
let flares = [];
let isDragging = false;
let dragStartY = 0;
let customLat = 38;
let mediaRecorder = null;
let recordedChunks = [];

function getTargetSize() {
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

function getPal() {
  const raw = PALETTES[PALETTE_INDEX % PALETTES.length];
  return {
    bg: INVERT_BG ? raw[4] : raw[0],
    a: INVERT_BG ? raw[2] : raw[1],
    b: INVERT_BG ? raw[0] : raw[2],
    acc: INVERT_BG ? raw[3] : raw[3],
    hi: INVERT_BG ? raw[0] : raw[4]
  };
}

function hexRgb(hexStr) {
  const clean = hexStr.replace("#", "");
  return [
    parseInt(clean.substring(0, 2), 16),
    parseInt(clean.substring(2, 4), 16),
    parseInt(clean.substring(4, 6), 16)
  ];
}

function initStars() {
  starPointers = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    starPointers.push({
      ang: (i / STAR_COUNT) * TWO_PI + random(-0.18, 0.18),
      radFrac: random(0.28, 0.94),
      size: random(2.2, 4.8),
      phaseOff: random(TWO_PI),
      speed: random(0.7, 1.35)
    });
  }
  bgStars = [];
  for (let j = 0; j < AMBIENT_STARS; j++) {
    bgStars.push({
      x: random(1),
      y: random(1),
      size: random(0.9, 2.5),
      phaseOff: random(TWO_PI)
    });
  }
}

function spawnFlare(x, y) {
  flares.push({ x: x, y: y, r: 4, life: 1.0, decay: 0.025 });
  if (flares.length > 24) flares.shift();
}

function startRecorder() {
  if (!RECORD_VIDEO) return;
  try {
    const cnv = document.querySelector("canvas");
    if (!cnv || typeof cnv.captureStream !== "function" || typeof MediaRecorder === "undefined") return;
    const stream = cnv.captureStream(ANIMATION_SPEED);
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    mediaRecorder.start();
  } catch (err) {
    mediaRecorder = null;
  }
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  window.__CC_MAX_FRAMES = MAX_FRAMES;

  const sz = getTargetSize();
  createCanvas(sz.w, sz.h);
  frameRate(ANIMATION_SPEED);
  customLat = LAT_PRESETS[LAT_PRESET_INDEX];

  initStars();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  redraw();
}

function isOnCanvas(ev) {
  const inside = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  if (!ev || !ev.target) return inside;
  return ev.target.tagName === "CANVAS" && inside;
}

function mousePressed(event) {
  if (!isOnCanvas(event)) return;
  isDragging = true;
  dragStartY = mouseY;
  const cx = width * (0.5 + OFFSET_X_RATIO);
  const cy = height * (0.5 + OFFSET_Y_RATIO);
  spawnFlare(mouseX - cx, mouseY - cy);
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  const dy = dragStartY - mouseY;
  customLat = constrain(customLat + dy * 0.12, 16, 76);
  dragStartY = mouseY;
}

function mouseReleased() {
  isDragging = false;
}

function drawGlowRing(cx, cy, r, colRgb, hiRgb, alphaBase, weightBase, glow, isPureBW) {
  if (r <= 1) return;
  noFill();
  if (isPureBW) {
    stroke(255, 255, 255, constrain(alphaBase * 240, 0, 255));
    strokeWeight(weightBase);
    ellipse(cx, cy, r * 2, r * 2);
    return;
  }
  stroke(colRgb[0], colRgb[1], colRgb[2], constrain(alphaBase * 48 * glow, 0, 255));
  strokeWeight(weightBase * 5.8);
  ellipse(cx, cy, r * 2, r * 2);

  stroke(colRgb[0], colRgb[1], colRgb[2], constrain(alphaBase * 125 * glow, 0, 255));
  strokeWeight(weightBase * 2.1);
  ellipse(cx, cy, r * 2, r * 2);

  stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain(alphaBase * 215 * glow, 0, 255));
  strokeWeight(weightBase * 0.85);
  ellipse(cx, cy, r * 2, r * 2);
}

function drawBloomStar(x, y, rad, colRgb, hiRgb, alphaVal, isPureBW) {
  if (isPureBW) {
    noStroke();
    fill(255, 255, 255, 240);
    ellipse(x, y, rad * 0.35, rad * 0.35);
    return;
  }
  const ctx = drawingContext;
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(alphaVal, 0, 1) + ")");
  g.addColorStop(0.3, "rgba(" + colRgb[0] + "," + colRgb[1] + "," + colRgb[2] + "," + constrain(alphaVal * 0.55, 0, 1) + ")");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, TWO_PI);
  ctx.fill();
}

function drawBackdrop(pal, cx, cy, glow) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  const ctx = drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const g1 = ctx.createRadialGradient(cx, cy, 8, cx, cy, max(width, height) * 0.62);
  g1.addColorStop(0, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.32 * glow) + ")");
  g1.addColorStop(0.5, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.09 * glow) + ")");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function draw() {
  if (!IS_PAUSED) {
    reteAngle += RETE_ROT_SPEED;
  }

  const pal = getPal();
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  const cx = width * (0.5 + OFFSET_X_RATIO);
  const cy = height * (0.5 + OFFSET_Y_RATIO);
  const R = (min(width, height) - PADDING * 2) * 0.44;
  const latRad = radians(customLat);

  drawBackdrop(pal, cx, cy, glow);

  // Subtle background dust stars
  noStroke();
  for (let i = 0; i < bgStars.length; i++) {
    const bs = bgStars[i];
    const tw = 0.35 + 0.65 * sin(frameCount * 0.04 + bs.phaseOff);
    fill(
      isPureBW ? 255 : hiRgb[0],
      isPureBW ? 255 : hiRgb[1],
      isPureBW ? 255 : hiRgb[2],
      constrain(tw * 110 * glow, 0, 255)
    );
    ellipse(bs.x * width, bs.y * height, bs.size, bs.size);
  }

  push();
  translate(cx, cy);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  // Fixed stereographic horizon / almucantar circles (true circle inversion)
  for (let i = 0; i < ALMUCANTAR_COUNT; i++) {
    const altDeg = (i / (ALMUCANTAR_COUNT - 1)) * 76;
    const altRad = radians(altDeg);
    const denom = sin(latRad) + sin(altRad);
    if (abs(denom) < 0.08) continue;
    const yC = (R * cos(latRad)) / denom;
    const rad = (R * cos(altRad)) / denom;
    if (rad > R * 1.65) continue;
    const alphaEnv = map(i, 0, ALMUCANTAR_COUNT - 1, 0.42, 0.92);
    drawGlowRing(0, yC * 0.42, rad * 0.82, bRgb, hiRgb, alphaEnv * 0.55, 1.0, glow, isPureBW);
  }

  // Subtle outer stereographic boundary ring
  drawGlowRing(0, 0, R, bRgb, hiRgb, 0.72, 1.25, glow, isPureBW);

  // Rotating ecliptic rete sphere (liquid brass halo)
  push();
  rotate(reteAngle);

  const ecliR = R * 0.72;
  const ecliOffY = -R * 0.24 * cos(latRad);
  drawGlowRing(0, ecliOffY, ecliR, aRgb, hiRgb, 0.95, 1.45, glow, isPureBW);
  drawGlowRing(0, ecliOffY, ecliR * 0.76, aRgb, hiRgb, 0.42, 0.9, glow, isPureBW);

  // Trailing soft echo ring behind rotating ecliptic
  push();
  rotate(-0.14);
  drawGlowRing(0, ecliOffY, ecliR, bRgb, accRgb, 0.28, 0.85, glow, isPureBW);
  pop();

  // Delicate curved star-pointer arcs & glowing orbiting sparks
  for (let i = 0; i < starPointers.length; i++) {
    const sp = starPointers[i];
    const ang = sp.ang + sin(reteAngle * sp.speed + sp.phaseOff) * 0.06;
    const sx = cos(ang) * ecliR * sp.radFrac;
    const sy = ecliOffY + sin(ang) * ecliR * sp.radFrac;
    const pulse = 0.58 + 0.42 * sin(frameCount * 0.06 + sp.phaseOff);

    drawBloomStar(sx, sy, (11 + sp.size * 3.4) * pulse * glow, i % 3 === 0 ? accRgb : aRgb, hiRgb, 0.78 * pulse * glow, isPureBW);
  }

  pop();

  // Central luminous pivot core
  drawBloomStar(0, 0, 26 * glow, aRgb, hiRgb, 0.82 * glow, isPureBW);

  // Interactive click flares
  for (let i = flares.length - 1; i >= 0; i--) {
    const fl = flares[i];
    if (!IS_PAUSED) {
      fl.r += 2.6;
      fl.life -= fl.decay;
    }
    if (fl.life <= 0) {
      flares.splice(i, 1);
      continue;
    }
    drawGlowRing(fl.x, fl.y, fl.r, accRgb, hiRgb, fl.life * 0.85, 1.0, glow, isPureBW);
  }

  blendMode(BLEND);
  pop();

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-5-celestial-rete-halo-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click canvas    : Emit ecliptic star flare",
    "Drag vertically : Tilt stereographic latitude",
    "Space           : Pause / resume",
    "P               : Latitude preset (24/38/52/66°)",
    "B               : Glow level (low/mid/high)",
    "C               : Cycle 7 palettes",
    "I               : Invert background",
    "R               : Reset defaults",
    "? or H / Esc    : Toggle / close help"
  ];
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
  const activeTag = document.activeElement && document.activeElement.tagName
    ? document.activeElement.tagName.toLowerCase()
    : "";
  if (activeTag === "input" || activeTag === "select" || activeTag === "textarea") return;

  if (key === "?" || key === "h" || key === "H") {
    SHOW_HELP = !SHOW_HELP;
  } else if (keyCode === ESCAPE && SHOW_HELP) {
    SHOW_HELP = false;
  } else if (key === " ") {
    IS_PAUSED = !IS_PAUSED;
    return false;
  } else if (key === "p" || key === "P") {
    LAT_PRESET_INDEX = (LAT_PRESET_INDEX + 1) % LAT_PRESETS.length;
    customLat = LAT_PRESETS[LAT_PRESET_INDEX];
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    LAT_PRESET_INDEX = 1;
    customLat = LAT_PRESETS[LAT_PRESET_INDEX];
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    reteAngle = 0;
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
