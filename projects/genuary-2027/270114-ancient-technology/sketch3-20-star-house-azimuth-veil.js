/**
 * Sketch 3-20: Star-House Azimuth Veil
 * Contemporary glowing abstract artwork inspired by the Polynesian star compass.
 * Drifting celestial vectors pass through an off-axis azimuthal equidistant
 * projection shifted low-left, leaving a luminous palimpsest of silver-cyan
 * and warm peach star arcs rising from a quiet horizon into indigo-black space.
 * Zero labels, zero compass ticks — expansive curved movement and rising ember flares.
 *
 * Version: 2026.12.30.13.58.20
 */

// --- Global Parameters ---
const SEED = 20270320; // default: 20270320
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
const TECH_SUMMARY = "Polynesian navigators memorized the rising and setting azimuth houses of stars to steer vast ocean voyages without instruments."; // default: brief ancient tech explanation

// Star-house azimuth projection parameters
const STAR_COUNT = 110; // default: 110
const TRAIL_FADE_ALPHA = 12; // default: 12
const ROT_SPEED_BASE = 0.0042; // default: 0.0042
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: [0.65, 1.0, 1.45]
let GLOW_INDEX = 1; // default: 1
let AZIMUTH_OFFSET = 0.0; // default: 0.0
let LATITUDE_TILT = 0.36; // default: 0.36
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, silverCyan, deepIndigo, warmPeach, highlight]
const PALETTES = [
  // 0: Indigo Zenith & Silver-Peach
  ["#03060E", "#7BE3FF", "#203B8A", "#FFB08A", "#F4FBFF"],
  // 1: Deep Abyss & Bioluminescent Pearl
  ["#04090D", "#4FFFD6", "#145A6E", "#FFCB77", "#EDFFF9"],
  // 2: Velvet Night & Rose Aurora
  ["#07040C", "#B49BFF", "#442885", "#FF8FB1", "#FFF4FA"],
  // 3: Midnight Ocean & Liquid Gold
  ["#04060B", "#6BBFFF", "#1B3B78", "#FFD166", "#FFFFFF"],
  // 4: Obsidian Dusk & Glacier Coral
  ["#060509", "#9EE6FF", "#37427A", "#FF8B6A", "#FFFFFF"],
  // 5: Grayscale
  ["#070707", "#DCDCDC", "#5A5A5A", "#FFFFFF", "#F7F7F7"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let trailGfx = null;
let stars = [];
let flares = [];
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragStartAz = 0;
let dragStartTilt = 0.36;
let simTick = 0;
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

function initTrailBuffer() {
  trailGfx = createGraphics(width, height);
  const pal = getPal();
  const bgRgb = hexRgb(pal.bg);
  trailGfx.background(bgRgb[0], bgRgb[1], bgRgb[2]);
}

function initStars() {
  stars = [];
  flares = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    const isWarm = random() < 0.36;
    stars.push({
      ra: random(TWO_PI),
      dec: random(-0.75, 1.38),
      rate: ROT_SPEED_BASE * (0.86 + random(0.32)),
      size: random(1.0, 2.8),
      tint: isWarm ? 1 : 0,
      prevX: null,
      prevY: null,
      wasUp: false
    });
  }
}

function projectStar(st) {
  // Azimuthal equidistant projection shifted low-left for asymmetric dome balance
  const originX = width * 0.24;
  const originY = height * 0.80;
  const domeR = max(width, height) * 0.92;

  const ha = st.ra + AZIMUTH_OFFSET;
  const sinAlt = sin(st.dec) * sin(LATITUDE_TILT) + cos(st.dec) * cos(LATITUDE_TILT) * cos(ha);
  const alt = asin(constrain(sinAlt, -1, 1));
  if (alt < 0) return { up: false, x: 0, y: 0, alt: alt };

  const denom = max(0.001, cos(alt) * cos(LATITUDE_TILT));
  const cosAz = constrain((sin(st.dec) - sin(alt) * sin(LATITUDE_TILT)) / denom, -1, 1);
  let az = acos(cosAz);
  if (sin(ha) > 0) az = TWO_PI - az;

  const rho = (HALF_PI - alt) / HALF_PI * domeR;
  // Bias upward-right across vast dark zenith space
  const x = originX + cos(az - 0.82) * rho;
  const y = originY - sin(az - 0.82) * rho * 0.92;
  return { up: true, x: x, y: y, alt: alt };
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

  initTrailBuffer();
  initStars();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    initTrailBuffer();
    for (let i = 0; i < stars.length; i++) {
      stars[i].prevX = null;
      stars[i].prevY = null;
    }
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  initTrailBuffer();
  for (let i = 0; i < stars.length; i++) {
    stars[i].prevX = null;
    stars[i].prevY = null;
  }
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
  dragStartX = mouseX;
  dragStartY = mouseY;
  dragStartAz = AZIMUTH_OFFSET;
  dragStartTilt = LATITUDE_TILT;
  flares.push({
    x: mouseX,
    y: mouseY,
    life: 1.0,
    maxR: 54,
    tint: random() < 0.5 ? 1 : 0
  });
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  AZIMUTH_OFFSET = dragStartAz + (mouseX - dragStartX) * 0.004;
  LATITUDE_TILT = constrain(dragStartTilt + (dragStartY - mouseY) * 0.0022, 0.08, 0.92);
}

function mouseReleased() {
  isDragging = false;
}

function updateTrailLayer(pal, glow) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  // Uncleared soft palimpsest decay so curved star ribbons lengthen gracefully
  trailGfx.noStroke();
  trailGfx.fill(bgRgb[0], bgRgb[1], bgRgb[2], isPureBW ? 22 : TRAIL_FADE_ALPHA);
  trailGfx.rect(0, 0, width, height);

  if (!isPureBW && !INVERT_BG) {
    trailGfx.blendMode(ADD);
  }

  for (let i = 0; i < stars.length; i++) {
    const st = stars[i];
    st.ra += st.rate;
    const p = projectStar(st);

    if (p.up && st.wasUp && st.prevX !== null) {
      const segD = dist(st.prevX, st.prevY, p.x, p.y);
      if (segD < 80) {
        const altFade = pow(sin(constrain(p.alt / HALF_PI, 0, 1) * PI * 0.85 + 0.1), 0.7);
        const rgb = st.tint === 0 ? aRgb : accRgb;

        if (!isPureBW) {
          trailGfx.stroke(rgb[0], rgb[1], rgb[2], constrain(32 * altFade * glow, 0, 255));
          trailGfx.strokeWeight(st.size * 3.8);
          trailGfx.line(st.prevX, st.prevY, p.x, p.y);

          trailGfx.stroke(rgb[0], rgb[1], rgb[2], constrain(115 * altFade * glow, 0, 255));
          trailGfx.strokeWeight(st.size * 1.35);
          trailGfx.line(st.prevX, st.prevY, p.x, p.y);
        }

        trailGfx.stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain(195 * altFade * glow, 0, 255));
        trailGfx.strokeWeight(max(0.7, st.size * 0.55));
        trailGfx.line(st.prevX, st.prevY, p.x, p.y);
      }
    }

    // Horizon emergence flare when a star rises above the invisible dome rim
    if (p.up && !st.wasUp && p.x > -40 && p.x < width + 40 && p.y > -40 && p.y < height + 40) {
      flares.push({
        x: p.x,
        y: p.y,
        life: 1.0,
        maxR: 26 + random(24),
        tint: st.tint
      });
    }

    st.prevX = p.up ? p.x : null;
    st.prevY = p.up ? p.y : null;
    st.wasUp = p.up;
  }

  trailGfx.blendMode(BLEND);
}

function draw() {
  const pal = getPal();
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  if (!IS_PAUSED) {
    simTick += 1;
    updateTrailLayer(pal, glow);
  }

  image(trailGfx, 0, 0);

  // Volumetric low-left horizon bloom (no labels, no compass ticks)
  if (!isPureBW) {
    const ctx = drawingContext;
    ctx.save();
    ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

    const gOrigin = ctx.createRadialGradient(width * 0.24, height * 0.80, 6, width * 0.24, height * 0.80, max(width, height) * 0.65);
    gOrigin.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + constrain(0.16 * glow, 0, 1) + ")");
    gOrigin.addColorStop(0.45, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + constrain(0.18 * glow, 0, 1) + ")");
    gOrigin.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gOrigin;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Rising ember flares at star horizon emergence points
  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }
  const ctx = drawingContext;
  for (let i = flares.length - 1; i >= 0; i--) {
    const fl = flares[i];
    if (!IS_PAUSED) {
      fl.life -= 0.024;
    }
    if (fl.life <= 0) {
      flares.splice(i, 1);
      continue;
    }
    const rgb = fl.tint === 0 ? aRgb : accRgb;
    if (isPureBW) {
      noFill();
      stroke(255, 255, 255, 220 * fl.life);
      strokeWeight(1.4);
      ellipse(fl.x, fl.y, fl.maxR * (1 - fl.life * 0.55), fl.maxR * (1 - fl.life * 0.55));
    } else {
      const rBloom = fl.maxR * (1.2 - fl.life * 0.4);
      const grad = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, rBloom);
      grad.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(0.75 * fl.life * glow, 0, 1) + ")");
      grad.addColorStop(0.35, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + constrain(0.38 * fl.life * glow, 0, 1) + ")");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, rBloom, 0, TWO_PI);
      ctx.fill();
    }
  }
  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-20-star-house-azimuth-veil-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Drag canvas     : Shift azimuth & tilt",
    "Click canvas    : Emit star-house flare",
    "Space           : Pause / resume",
    "B               : Glow level (low/mid/high)",
    "C               : Cycle 7 palettes",
    "I               : Invert background",
    "R               : Clear & reset sky",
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
  fill(12, 16, 26, 240);
  rect(boxX, boxY, boxW, boxH, 6);
  noFill();
  stroke(123, 227, 255, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(123, 227, 255);
  textSize(13);
  text("Canvas & Keyboard Controls", boxX + padX, yPos);
  yPos += titleH + 4;

  if (descLines.length > 0) {
    fill(208, 214, 224);
    textSize(10.5);
    for (let i = 0; i < descLines.length; i++) {
      text(descLines[i], boxX + padX, yPos);
      yPos += descLineH;
    }
    yPos += 6;
  }

  stroke(123, 227, 255, 80);
  strokeWeight(0.9);
  line(boxX + padX, yPos, boxX + boxW - padX, yPos);
  yPos += 10;

  noStroke();
  fill(238, 242, 246);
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
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
    initTrailBuffer();
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
    initTrailBuffer();
  } else if (key === "r" || key === "R") {
    randomSeed(SEED);
    noiseSeed(SEED);
    AZIMUTH_OFFSET = 0.0;
    LATITUDE_TILT = 0.36;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    initTrailBuffer();
    initStars();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
