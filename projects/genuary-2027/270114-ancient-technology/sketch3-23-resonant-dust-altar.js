/**
 * Sketch 3-23: Resonant Dust Altar
 * Pure contemporary glowing abstract artwork inspired by megalithic Chladni
 * standing-wave resonance. Thousands of luminous micro-particles scatter into
 * swirling incandescent clouds before crystallizing spontaneously along exact
 * 2D Chladni harmonic nodal curves as integer modes (m, n) step rhythmically.
 *
 * Version: 2026.12.30.13.58.23
 */

// --- Global Parameters ---
const SEED = 20270323; // default: 20270323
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
const TECH_SUMMARY = "Resonating stone chambers and vibrating plates organize fine dust into symmetrical Chladni standing-wave nodal figures."; // default: concise tech summary

// Chladni standing-wave parameters
const PARTICLE_COUNT = 1900; // default: 1900
const HARMONIC_MODES = [
  [1, 3],
  [2, 5],
  [3, 4],
  [3, 7],
  [4, 5],
  [2, 7],
  [5, 8]
]; // default: integer (m, n) pairs
let MODE_INDEX = 0; // default: 0
const MODE_HOLD_FRAMES = 220; // default: 220
const GLOW_LEVELS = [0.65, 1.0, 1.4]; // default: [0.65, 1.0, 1.4]
let GLOW_INDEX = 1; // default: 1
const STEP_SIZE = 0.008; // default: 0.008
const SCATTER_IMPULSE = 0.028; // default: 0.028
const DAMPING = 0.88; // default: 0.88
const PARTICLE_SIZE_MIN = 1.2; // default: 1.2
const PARTICLE_SIZE_MAX = 3.2; // default: 3.2
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, nodalCore, deepField, glowAccent, highlight]
const PALETTES = [
  // 0: Astral Cyan & Warm Ivory
  ["#04070D", "#4FF2E6", "#163B6B", "#FF7F6B", "#F2FFFC"],
  // 1: Molten Amber & Indigo
  ["#06040C", "#FFC857", "#3A236E", "#FF5C8A", "#FFF5DB"],
  // 2: Biolume Mint & Cobalt
  ["#040909", "#9EFF9E", "#125E66", "#58A6FF", "#F0FFF0"],
  // 3: Rose Quartz & Ultraviolet
  ["#080409", "#FF8AC9", "#4A1E66", "#7AF2FF", "#FFEAF5"],
  // 4: Solar Coral & Slate Gold
  ["#080506", "#FF8A5B", "#522536", "#FFE082", "#FFF3EB"],
  // 5: Grayscale
  ["#090909", "#DCDCDC", "#6A6A6A", "#B5B5B5", "#FFFFFF"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let grains = [];
let framesInMode = 0;
let agitation = 0;
let shockwaveR = 0;
let shockwaveAlpha = 0;
let mediaRecorder = null;
let recordedChunks = [];

function getTargetSize() {
  let isMobile = false;
  try {
    isMobile = localStorage.getItem("cc_mobile_view") === "true" || window.__CC_MOBILE_VIEW === true;
  } catch (err) {
    isMobile = window.__CC_MOBILE_VIEW === true;
  }
  if (isMobile) return { w: 450, h: 800 };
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
    acc: raw[3],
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

function initGrains() {
  grains = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    grains.push({
      x: random(-0.92, 0.92),
      y: random(-0.92, 0.92),
      vx: 0,
      vy: 0,
      sz: random(PARTICLE_SIZE_MIN, PARTICLE_SIZE_MAX),
      seedOff: random(TWO_PI),
      energy: 0
    });
  }
}

function chladniVal(x, y, m, n) {
  return Math.cos(n * PI * x) * Math.cos(m * PI * y) - Math.cos(m * PI * x) * Math.cos(n * PI * y);
}

function triggerModeStep(nextIdx) {
  MODE_INDEX = nextIdx % HARMONIC_MODES.length;
  framesInMode = 0;
  agitation = 1.0;
  shockwaveR = 0.02;
  shockwaveAlpha = 1.0;
  for (let i = 0; i < grains.length; i++) {
    const g = grains[i];
    const ang = Math.atan2(g.y, g.x) + random(-1.2, 1.2);
    const kick = SCATTER_IMPULSE * random(0.4, 1.45);
    g.vx += Math.cos(ang) * kick;
    g.vy += Math.sin(ang) * kick;
  }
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

  initGrains();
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
  triggerModeStep(MODE_INDEX + 1);
}

function mouseDragged(event) {
  if (!isOnCanvas(event)) return;
  const fieldHalf = min(width, height) * 0.44;
  const nx = (mouseX - width * 0.5) / fieldHalf;
  const ny = (mouseY - height * 0.5) / fieldHalf;
  for (let i = 0; i < grains.length; i++) {
    const g = grains[i];
    const dx = g.x - nx;
    const dy = g.y - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 < 0.08 && d2 > 0.0001) {
      const inv = 0.008 / Math.sqrt(d2);
      g.vx += dx * inv;
      g.vy += dy * inv;
    }
  }
}

function mixRgb(c1, c2, t) {
  const k = constrain(t, 0, 1);
  return [
    Math.round(lerp(c1[0], c2[0], k)),
    Math.round(lerp(c1[1], c2[1], k)),
    Math.round(lerp(c1[2], c2[2], k))
  ];
}

function draw() {
  const pal = getPal();
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  // Soft motion trail fade creates incandescent cloud streaks during transitions
  if (isPureBW) {
    background(bgRgb[0], bgRgb[1], bgRgb[2]);
  } else {
    noStroke();
    fill(bgRgb[0], bgRgb[1], bgRgb[2], INVERT_BG ? 255 : 44);
    rect(0, 0, width, height);
  }

  const mode = HARMONIC_MODES[MODE_INDEX];
  const m = mode[0];
  const n = mode[1];
  const fieldHalf = min(width, height) * 0.44;
  const cx = width * 0.5;
  const cy = height * 0.5;

  if (!IS_PAUSED) {
    framesInMode++;
    if (framesInMode >= MODE_HOLD_FRAMES) {
      triggerModeStep(MODE_INDEX + 1);
    }
    agitation *= 0.962;
    shockwaveR += 0.032;
    shockwaveAlpha *= 0.92;
  }

  // Atmospheric volumetric center bloom
  if (!isPureBW) {
    const ctx = drawingContext;
    ctx.save();
    ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";
    const bgBloom = ctx.createRadialGradient(cx, cy, 4, cx, cy, fieldHalf * 1.45);
    bgBloom.addColorStop(0, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + ((0.06 + agitation * 0.14) * glow) + ")");
    bgBloom.addColorStop(0.55, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.025 * glow) + ")");
    bgBloom.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bgBloom;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Expanding acoustic shockwave halo on mode shift
  if (shockwaveAlpha > 0.04 && !isPureBW) {
    push();
    if (!INVERT_BG) blendMode(ADD);
    noFill();
    stroke(accRgb[0], accRgb[1], accRgb[2], shockwaveAlpha * 145 * glow);
    strokeWeight(2.5);
    ellipse(cx, cy, shockwaveR * fieldHalf * 2.2, shockwaveR * fieldHalf * 2.2);
    blendMode(BLEND);
    pop();
  }

  // Update & render luminous Chladni particles
  if (!isPureBW && !INVERT_BG) blendMode(ADD);
  noStroke();

  const eps = 0.012;
  for (let i = 0; i < grains.length; i++) {
    const g = grains[i];
    const val = chladniVal(g.x, g.y, m, n);
    const absVal = Math.abs(val);

    if (!IS_PAUSED) {
      // Numerical gradient of |f(x, y)| drives grains smoothly onto nodal lines (f = 0)
      const dxp = Math.abs(chladniVal(g.x + eps, g.y, m, n));
      const dxm = Math.abs(chladniVal(g.x - eps, g.y, m, n));
      const dyp = Math.abs(chladniVal(g.x, g.y + eps, m, n));
      const dym = Math.abs(chladniVal(g.x, g.y - eps, m, n));

      const gradX = (dxp - dxm) / (2 * eps);
      const gradY = (dyp - dym) / (2 * eps);

      const jitter = (0.0005 + agitation * 0.0085) * (absVal + 0.15);
      g.vx += -gradX * STEP_SIZE * 0.16 + Math.cos(frameCount * 0.11 + g.seedOff) * jitter;
      g.vy += -gradY * STEP_SIZE * 0.16 + Math.sin(frameCount * 0.13 + g.seedOff) * jitter;

      g.vx *= DAMPING;
      g.vy *= DAMPING;
      g.x += g.vx;
      g.y += g.vy;

      // Softly contain grains inside borderless square field
      if (g.x < -0.96 || g.x > 0.96) {
        g.x = constrain(g.x, -0.96, 0.96);
        g.vx *= -0.5;
      }
      if (g.y < -0.96 || g.y > 0.96) {
        g.y = constrain(g.y, -0.96, 0.96);
        g.vy *= -0.5;
      }

      g.energy = constrain(1 - absVal * 1.45, 0, 1);
    }

    const px = cx + g.x * fieldHalf;
    const py = cy + g.y * fieldHalf;

    if (isPureBW) {
      fill(INVERT_BG ? 0 : 255, g.energy > 0.55 ? 240 : 120);
      ellipse(px, py, g.sz, g.sz);
    } else {
      const cRgb = g.energy > 0.72
        ? mixRgb(aRgb, hiRgb, (g.energy - 0.72) / 0.28)
        : mixRgb(accRgb, aRgb, g.energy / 0.72);
      const baseA = (38 + g.energy * 165) * glow;
      fill(cRgb[0], cRgb[1], cRgb[2], constrain(baseA * 0.28, 0, 110));
      ellipse(px, py, g.sz * 3.1, g.sz * 3.1);
      fill(cRgb[0], cRgb[1], cRgb[2], constrain(baseA, 0, 255));
      ellipse(px, py, g.sz, g.sz);
    }
  }
  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-23-resonant-dust-altar-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click        : Acoustic pulse & next mode",
    "Drag         : Perturb resonant dust",
    "M            : Step harmonic mode (m, n)",
    "B            : Glow level (low/mid/high)",
    "C            : Cycle 7 palettes",
    "I            : Invert background",
    "Space        : Pause / resume resonance",
    "R            : Re-scatter dust cloud",
    "? or H / Esc : Toggle / close help"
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
  stroke(79, 242, 230, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(79, 242, 230);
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

  stroke(79, 242, 230, 75);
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
  } else if (key === "m" || key === "M") {
    triggerModeStep(MODE_INDEX + 1);
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    initGrains();
    triggerModeStep(0);
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
