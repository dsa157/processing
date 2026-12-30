/**
 * Sketch 3-19: Luminous Bead Polyrhythm
 * Contemporary glowing abstract artwork inspired by the Soroban abacus.
 * Vertical translucent light lanes are bisected across the upper third by a
 * razor-bright horizontal energy bar. Glowing spherical glass orbs slide along
 * prime-cycle modular counters, snapping into diagonal Op-Art light waves.
 * Constraint: zero overlapping beads — each orb slides strictly inside its
 * own vertical lane with enforced vertical clearance.
 *
 * Version: 2026.12.30.13.58.19
 */

// --- Global Parameters ---
const SEED = 20270319; // default: 20270319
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
const TECH_SUMMARY = "The Japanese soroban abacus encodes base-10 arithmetic with sliding heaven and earth beads separated by a reckoning bar."; // default: brief ancient tech explanation

// Soroban polyrhythm parameters
const LANE_OPTIONS = [9, 13, 17]; // default: [9, 13, 17]
let LANE_INDEX = 1; // default: 1
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]; // default: prime cycle moduli
const BEAM_RATIO = 0.34; // default: 0.34
const EARTH_BEADS = 4; // default: 4
const GLOW_LEVELS = [0.65, 1.0, 1.4]; // default: [0.65, 1.0, 1.4]
let GLOW_INDEX = 1; // default: 1
let TEMPO_SCALE = 1.0; // default: 1.0
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, activeBeam, glassOrb, carryFlare, highlight]
const PALETTES = [
  // 0: Obsidian Glass & Cyan/Amber
  ["#05070D", "#3CEBFF", "#4C8CFF", "#FF9F5A", "#F4FDFF"],
  // 1: Deep Void & Electric Rose/Gold
  ["#08040B", "#FF5C93", "#9F4BFF", "#FFD166", "#FFF5FA"],
  // 2: Abyssal Pine & Neon Mint
  ["#040A08", "#5CFFAE", "#1AB5A4", "#FFE066", "#EDFFF6"],
  // 3: Midnight Cobalt & Liquid Peach
  ["#050610", "#7EC8FF", "#3F51B5", "#FF9E80", "#FFFFFF"],
  // 4: Smoked Slate & Ultraviolet Pearl
  ["#07070C", "#C084FC", "#6366F1", "#38BDF8", "#F8F4FF"],
  // 5: Grayscale
  ["#090909", "#D8D8D8", "#888888", "#FFFFFF", "#F7F7F7"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let lanes = [];
let carryWave = -10;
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
    beam: INVERT_BG ? raw[2] : raw[1],
    orb: INVERT_BG ? raw[0] : raw[2],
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

function initLanes() {
  lanes = [];
  const count = LANE_OPTIONS[LANE_INDEX];
  for (let i = 0; i < count; i++) {
    const mod = PRIMES[i % PRIMES.length];
    lanes.push({
      idx: i,
      mod: mod,
      counter: Math.floor(random(10)),
      heavenTarget: 0,
      heavenPos: 0,
      earthTarget: 0,
      earthPos: 0,
      flash: 0
    });
  }
  carryWave = -10;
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

  initLanes();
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
  carryWave = 0;
}

function updateSimulation() {
  simTick += 1.0 * TEMPO_SCALE;
  if (carryWave >= -2) {
    carryWave += 0.42 * TEMPO_SCALE;
    if (carryWave > lanes.length + 5) carryWave = -10;
  }

  for (let i = 0; i < lanes.length; i++) {
    const ln = lanes[i];
    // Prime-cycle modular arithmetic counters drive crisp polyrhythmic snaps
    const cycleLen = 14 + (ln.mod % 19) * 2.2;
    const beatHit = Math.floor(simTick / cycleLen) !== Math.floor((simTick - TEMPO_SCALE) / cycleLen);
    const waveHit = abs(carryWave - i) < 0.35;

    if (beatHit || waveHit) {
      ln.counter = (ln.counter + 1) % 10;
      ln.heavenTarget = ln.counter >= 5 ? 1 : 0;
      ln.earthTarget = ln.counter % 5;
      ln.flash = waveHit ? 1.0 : (ln.counter === 0 ? 0.95 : 0.42);
    }

    // Snap smoothly inside each vertical lane (never overlaps siblings)
    ln.heavenPos = lerp(ln.heavenPos, ln.heavenTarget, 0.24);
    ln.earthPos = lerp(ln.earthPos, ln.earthTarget, 0.26);
    ln.flash *= 0.91;
  }
}

function drawBackdrop(pal, glow) {
  const bgRgb = hexRgb(pal.bg);
  const beamRgb = hexRgb(pal.beam);
  const orbRgb = hexRgb(pal.orb);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  const ctx = drawingContext;
  const beamY = height * BEAM_RATIO;
  const gBand = ctx.createLinearGradient(0, beamY - height * 0.28, 0, beamY + height * 0.34);
  gBand.addColorStop(0, "rgba(0,0,0,0)");
  gBand.addColorStop(0.45, "rgba(" + orbRgb[0] + "," + orbRgb[1] + "," + orbRgb[2] + "," + (0.12 * glow) + ")");
  gBand.addColorStop(0.55, "rgba(" + beamRgb[0] + "," + beamRgb[1] + "," + beamRgb[2] + "," + (0.18 * glow) + ")");
  gBand.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gBand;
  ctx.fillRect(0, 0, width, height);
}

function drawGlassBead(x, y, radius, isActive, flash, pal, glow) {
  const beamRgb = hexRgb(pal.beam);
  const orbRgb = hexRgb(pal.orb);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  if (isPureBW) {
    if (isActive || flash > 0.35) {
      noStroke();
      fill(255);
      ellipse(x, y, radius * 1.92, radius * 1.92);
    } else {
      noFill();
      stroke(255);
      strokeWeight(1.5);
      ellipse(x, y, radius * 1.88, radius * 1.88);
    }
    return;
  }

  const ctx = drawingContext;
  const energy = constrain((isActive ? 0.85 : 0.25) + flash * 0.85, 0, 1.5);
  const baseRgb = flash > 0.45 ? accRgb : (isActive ? beamRgb : orbRgb);

  // Outer additive glow halo
  const haloR = radius * (1.8 + 0.9 * energy);
  const gHalo = ctx.createRadialGradient(x, y, radius * 0.2, x, y, haloR);
  gHalo.addColorStop(0, "rgba(" + baseRgb[0] + "," + baseRgb[1] + "," + baseRgb[2] + "," + constrain(0.46 * energy * glow, 0, 1) + ")");
  gHalo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gHalo;
  ctx.beginPath();
  ctx.arc(x, y, haloR, 0, TWO_PI);
  ctx.fill();

  // Translucent glass sphere core (size strictly < lane spacing / 2 so zero overlap)
  const gBody = ctx.createRadialGradient(x - radius * 0.32, y - radius * 0.32, radius * 0.08, x, y, radius);
  gBody.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain((0.45 + 0.5 * energy) * glow, 0, 1) + ")");
  gBody.addColorStop(0.5, "rgba(" + baseRgb[0] + "," + baseRgb[1] + "," + baseRgb[2] + "," + constrain((0.28 + 0.45 * energy) * glow, 0, 1) + ")");
  gBody.addColorStop(1, "rgba(" + orbRgb[0] + "," + orbRgb[1] + "," + orbRgb[2] + "," + constrain(0.08 * glow, 0, 1) + ")");
  ctx.fillStyle = gBody;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TWO_PI);
  ctx.fill();

  noFill();
  stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain((85 + 150 * energy) * glow, 0, 255));
  strokeWeight(1.0 + 0.6 * min(1, energy));
  ellipse(x, y, radius * 1.98, radius * 1.98);
}

function draw() {
  if (!IS_PAUSED) {
    updateSimulation();
  }

  const pal = getPal();
  const beamRgb = hexRgb(pal.beam);
  const orbRgb = hexRgb(pal.orb);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawBackdrop(pal, glow);

  const count = lanes.length;
  const sideMargin = width * (height > width * 1.25 ? 0.09 : 0.11);
  const topMargin = height * 0.09;
  const bottomMargin = height * 0.91;
  const beamY = height * BEAM_RATIO;
  const spanW = width - sideMargin * 2;
  const laneGap = spanW / max(1, count - 1);

  // Enforce strict zero-overlap clearance horizontally and vertically
  const beadR = min(laneGap * 0.34, (bottomMargin - beamY) * 0.068, (beamY - topMargin) * 0.145);
  const stepY = beadR * 2.28;
  const heavenGap = max(beadR * 1.6, (beamY - topMargin - beadR * 3.0) * 0.68);
  const earthTravel = max(beadR * 1.8, bottomMargin - beamY - stepY * (EARTH_BEADS - 1) - beadR * 3.2);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  // Vertical translucent lane hairlines
  for (let i = 0; i < count; i++) {
    const ln = lanes[i];
    const x = sideMargin + i * laneGap;
    stroke(
      isPureBW ? 255 : lerp(orbRgb[0], beamRgb[0], ln.flash),
      isPureBW ? 255 : lerp(orbRgb[1], beamRgb[1], ln.flash),
      isPureBW ? 255 : lerp(orbRgb[2], beamRgb[2], ln.flash),
      isPureBW ? 115 : constrain((42 + 125 * ln.flash) * glow, 0, 255)
    );
    strokeWeight(1.0 + ln.flash * 1.4);
    line(x, topMargin, x, bottomMargin);
  }

  // Razor-bright horizontal reckoning energy bar bisecting upper third
  const barLeft = sideMargin - beadR * 1.4;
  const barRight = sideMargin + spanW + beadR * 1.4;
  if (!isPureBW) {
    stroke(beamRgb[0], beamRgb[1], beamRgb[2], constrain(52 * glow, 0, 255));
    strokeWeight(15);
    line(barLeft, beamY, barRight, beamY);
    stroke(beamRgb[0], beamRgb[1], beamRgb[2], constrain(145 * glow, 0, 255));
    strokeWeight(4.2);
    line(barLeft, beamY, barRight, beamY);
  }
  stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], 245);
  strokeWeight(1.4);
  line(barLeft, beamY, barRight, beamY);

  // Draw beads strictly inside their own vertical lane with zero overlap
  for (let i = 0; i < count; i++) {
    const ln = lanes[i];
    const x = sideMargin + i * laneGap;

    // 1 Heaven bead (above bar)
    const hY = lerp(topMargin + beadR * 1.35, beamY - beadR * 1.65, ln.heavenPos);
    const hRestY = beamY - beadR * 1.65 - heavenGap * (1 - ln.heavenPos);
    const safeHeavenY = constrain(min(hY, hRestY), topMargin + beadR, beamY - beadR * 1.45);
    drawGlassBead(x, safeHeavenY, beadR, ln.heavenTarget > 0.5, ln.flash, pal, glow);

    // 4 Earth beads (below bar) — each positioned with guaranteed stepY >= 2.28 * beadR clearance
    for (let eIdx = 0; eIdx < EARTH_BEADS; eIdx++) {
      // Smooth continuous shift keeping strict index order from top to bottom
      const activeFactor = constrain(ln.earthPos - eIdx, 0, 1);
      const yUp = beamY + beadR * 1.65 + eIdx * stepY;
      const yDown = yUp + earthTravel;
      const by = lerp(yDown, yUp, activeFactor);
      drawGlassBead(x, by, beadR, eIdx < ln.earthTarget, ln.flash * (eIdx < ln.earthTarget ? 1.0 : 0.25), pal, glow);
    }
  }

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-19-luminous-bead-polyrhythm-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click canvas    : Sweep diagonal carry wave",
    "Space           : Pause / resume",
    "P               : Lane count (9/13/17)",
    "F               : Tempo (slow/mid/fast)",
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
  fill(16, 18, 26, 240);
  rect(boxX, boxY, boxW, boxH, 6);
  noFill();
  stroke(60, 235, 255, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(60, 235, 255);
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

  stroke(60, 235, 255, 80);
  strokeWeight(0.9);
  line(boxX + padX, yPos, boxX + boxW - padX, yPos);
  yPos += 10;

  noStroke();
  fill(238, 240, 244);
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
    LANE_INDEX = (LANE_INDEX + 1) % LANE_OPTIONS.length;
    initLanes();
  } else if (key === "f" || key === "F") {
    TEMPO_SCALE = TEMPO_SCALE < 0.85 ? 1.0 : (TEMPO_SCALE < 1.35 ? 1.55 : 0.6);
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    randomSeed(SEED);
    noiseSeed(SEED);
    LANE_INDEX = 1;
    TEMPO_SCALE = 1.0;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    initLanes();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
