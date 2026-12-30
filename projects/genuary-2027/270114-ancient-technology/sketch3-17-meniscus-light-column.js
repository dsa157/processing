/**
 * Sketch 3-17: Meniscus Light Column
 * Contemporary glowing abstract artwork inspired by the Egyptian Nilometer.
 * A tall centered column framed by wide dark margins fills with accumulating
 * hairline horizontal light bars encoding centuries of seasonal flood surges.
 * Constraint: strictly horizontal luminous lines — all depth, shimmer, and
 * volume emerge purely from line weight, spacing, and alpha breaks.
 *
 * Version: 2026.12.30.13.58.17
 */

// --- Global Parameters ---
const SEED = 20270317; // default: 20270317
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
const TECH_SUMMARY = "The Egyptian Nilometer measured annual Nile flood levels along submerged steps to predict harvests and set taxes."; // default: brief ancient tech explanation

// Nilometer horizontal light strata parameters
const STRATA_DENSITIES = [78, 128, 190]; // default: [78, 128, 190]
let DENSITY_INDEX = 1; // default: 1
const COL_WIDTH_RATIO = 0.44; // default: 0.44
const COL_HEIGHT_RATIO = 0.84; // default: 0.84
const BREATHE_SPEED = 0.022; // default: 0.022
const GLOW_LEVELS = [0.65, 1.0, 1.4]; // default: [0.65, 1.0, 1.4]
let GLOW_INDEX = 1; // default: 1
let TIDE_BIAS = 0.0; // default: 0.0
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, deepTrough, midWater, warmCrest, boneGold]
const PALETTES = [
  // 0: Abyssal Teal & Bone Gold
  ["#04080B", "#0E4C5E", "#1BB5B2", "#E8C57B", "#FFF6DD"],
  // 1: Midnight Slate & Warm Ivory
  ["#06070C", "#2A3E6B", "#5A8DC9", "#E5B488", "#FFF3E6"],
  // 2: Deep Obsidian & Seafoam Amber
  ["#040908", "#0F5447", "#38E09B", "#F2BD5C", "#FFF9E5"],
  // 3: Velvet Dusk & Rose Copper
  ["#090508", "#4A2140", "#A64B6B", "#F2A56B", "#FFEAD9"],
  // 4: Void Indigo & Glacier Gold
  ["#05060F", "#232F7A", "#6898FF", "#E8D2A0", "#FFFFFF"],
  // 5: Grayscale
  ["#080808", "#3D3D3D", "#8F8F8F", "#D9D9D9", "#FFFFFF"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let strata = [];
let flowPhase = 0;
let dragStartY = 0;
let dragStartBias = 0;
let isDragging = false;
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
    trough: INVERT_BG ? raw[2] : raw[1],
    mid: INVERT_BG ? raw[1] : raw[2],
    crest: INVERT_BG ? raw[0] : raw[3],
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

function mixRgb(c1, c2, t) {
  const k = constrain(t, 0, 1);
  return [
    Math.round(lerp(c1[0], c2[0], k)),
    Math.round(lerp(c1[1], c2[1], k)),
    Math.round(lerp(c1[2], c2[2], k))
  ];
}

function initStrata() {
  strata = [];
  const count = STRATA_DENSITIES[DENSITY_INDEX];
  for (let i = 0; i < count; i++) {
    const u = i / max(1, count - 1);
    // Simulate archival centuries of seasonal flood surge envelopes
    const surgeA = noise(u * 4.2 + 1.3);
    const surgeB = 0.5 + 0.5 * sin(u * TWO_PI * 5.0 + noise(u * 9.0) * 1.8);
    const energy = constrain(0.18 + surgeA * 0.52 + surgeB * 0.42, 0.08, 1.0);
    // Alpha breaks along each line create luminous shimmer without vertical shapes
    const segCount = 1 + Math.floor(random(3.4));
    const segments = [];
    if (segCount === 1) {
      segments.push({ start: 0, end: 1 });
    } else {
      let cursor = 0;
      for (let s = 0; s < segCount; s++) {
        const span = random(0.16, 0.54);
        const end = min(1, cursor + span);
        if (end - cursor > 0.04) {
          segments.push({ start: cursor, end: end });
        }
        cursor = end + random(0.02, 0.075);
        if (cursor >= 0.96) break;
      }
      if (segments.length === 0) segments.push({ start: 0, end: 1 });
    }

    strata.push({
      u: u,
      energy: energy,
      widthScale: random(0.68, 1.04) * (0.62 + 0.48 * energy),
      weight: 0.7 + pow(energy, 1.5) * 2.5,
      phaseOff: random(TWO_PI),
      speedMul: random(0.7, 1.35),
      segments: segments,
      isMajorCrest: energy > 0.82 && random() < 0.65
    });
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

  initStrata();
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
  dragStartBias = TIDE_BIAS;
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  TIDE_BIAS = constrain(dragStartBias + (dragStartY - mouseY) / (height * 0.6), -0.45, 0.45);
}

function mouseReleased() {
  isDragging = false;
}

function mouseWheel(event) {
  if (!isOnCanvas(event)) return;
  TIDE_BIAS = constrain(TIDE_BIAS - event.delta * 0.0007, -0.45, 0.45);
  return false;
}

function drawHorizontalBackdrop(pal, glow) {
  const bgRgb = hexRgb(pal.bg);
  const troughRgb = hexRgb(pal.trough);
  const crestRgb = hexRgb(pal.crest);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  // Strictly horizontal atmospheric band gradient (zero circles or blobs)
  const ctx = drawingContext;
  const gVert = ctx.createLinearGradient(0, 0, 0, height);
  gVert.addColorStop(0, "rgba(" + crestRgb[0] + "," + crestRgb[1] + "," + crestRgb[2] + "," + (0.055 * glow) + ")");
  gVert.addColorStop(0.38, "rgba(" + troughRgb[0] + "," + troughRgb[1] + "," + troughRgb[2] + "," + (0.14 * glow) + ")");
  gVert.addColorStop(0.75, "rgba(" + troughRgb[0] + "," + troughRgb[1] + "," + troughRgb[2] + "," + (0.08 * glow) + ")");
  gVert.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gVert;
  ctx.fillRect(0, 0, width, height);
}

function draw() {
  if (!IS_PAUSED) {
    flowPhase += BREATHE_SPEED;
  }

  const pal = getPal();
  const troughRgb = hexRgb(pal.trough);
  const midRgb = hexRgb(pal.mid);
  const crestRgb = hexRgb(pal.crest);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawHorizontalBackdrop(pal, glow);

  const isTall = height > width * 1.25;
  const colW = width * (isTall ? 0.62 : COL_WIDTH_RATIO);
  const colH = height * COL_HEIGHT_RATIO;
  const topY = (height - colH) * 0.5;
  const centerX = width * 0.5;

  // Traveling slow meniscus wave sweeping vertically through the strata
  const crestWavePos = (((flowPhase * 0.11 + TIDE_BIAS + 10) % 1.0) + 1.0) % 1.0;

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }
  strokeCap(SQUARE);

  // Subtle ambient horizon echoes strictly as whisper-thin horizontal hairlines
  for (let hIdx = 0; hIdx < 24; hIdx++) {
    const hu = (hIdx + 0.5) / 24;
    const hy = topY + hu * colH;
    const span = width * (0.68 + 0.24 * sin(hu * PI));
    const echoAlpha = isPureBW ? 28 : constrain((10 + 16 * sin(flowPhase + hu * 5.0)) * glow, 0, 255);
    stroke(isPureBW ? 255 : troughRgb[0], isPureBW ? 255 : troughRgb[1], isPureBW ? 255 : troughRgb[2], echoAlpha);
    strokeWeight(0.8);
    line(centerX - span * 0.5, hy, centerX + span * 0.5, hy);
  }

  // Main accumulating horizontal strata column
  for (let i = 0; i < strata.length; i++) {
    const st = strata[i];
    const y = topY + st.u * colH;

    // Breathing opacity ripples modulated by traveling flood surge wave
    const distToWave = abs(st.u - crestWavePos);
    const wrapDist = min(distToWave, 1 - distToWave);
    const surgeBoost = exp(-(wrapDist * wrapDist) / 0.011);
    const breathe = 0.6 + 0.4 * sin(flowPhase * 1.45 * st.speedMul + st.phaseOff - st.u * 7.5);
    const lum = constrain(st.energy * (0.48 + 0.52 * breathe) + surgeBoost * 0.65 + TIDE_BIAS * 0.3, 0.06, 1.35);

    const halfW = colW * 0.5 * st.widthScale * (0.88 + 0.14 * sin(st.u * PI) + surgeBoost * 0.16);
    const leftX = centerX - halfW;
    const rightX = centerX + halfW;

    let bandRgb;
    if (lum < 0.55) {
      bandRgb = mixRgb(troughRgb, midRgb, lum / 0.55);
    } else if (lum < 0.92) {
      bandRgb = mixRgb(midRgb, crestRgb, (lum - 0.55) / 0.37);
    } else {
      bandRgb = mixRgb(crestRgb, hiRgb, (lum - 0.92) / 0.43);
    }

    const activeWeight = st.weight * (0.85 + surgeBoost * 0.9);
    const baseAlpha = constrain(lum * 195 * glow, 0, 255);

    for (let s = 0; s < st.segments.length; s++) {
      const seg = st.segments[s];
      // Gentle horizontal shimmer breathing along break boundaries
      const jitter = sin(flowPhase * 0.9 + st.phaseOff + s * 2.1) * 0.018;
      const sx1 = lerp(leftX, rightX, constrain(seg.start + jitter, 0, 0.95));
      const sx2 = lerp(leftX, rightX, constrain(seg.end + jitter, 0.05, 1));
      if (sx2 - sx1 < 3) continue;

      if (!isPureBW) {
        // Multi-pass strictly horizontal additive glow halo
        stroke(bandRgb[0], bandRgb[1], bandRgb[2], constrain(baseAlpha * 0.18, 0, 255));
        strokeWeight(activeWeight * 5.6);
        line(sx1 - 10, y, sx2 + 10, y);

        stroke(bandRgb[0], bandRgb[1], bandRgb[2], constrain(baseAlpha * 0.44, 0, 255));
        strokeWeight(activeWeight * 2.2);
        line(sx1 - 3, y, sx2 + 3, y);
      }

      // Crisp incandescent horizontal filament core
      const coreRgb = (st.isMajorCrest || surgeBoost > 0.45) ? hiRgb : bandRgb;
      stroke(isPureBW ? 255 : coreRgb[0], isPureBW ? 255 : coreRgb[1], isPureBW ? 255 : coreRgb[2], isPureBW ? (lum > 0.45 ? 255 : 110) : constrain(baseAlpha * 1.15, 0, 255));
      strokeWeight(max(0.7, activeWeight * 0.85));
      line(sx1, y, sx2, y);
    }
  }

  // Razor-sharp horizontal meniscus highlight gliding over the current flood crest
  const meniscusY = topY + crestWavePos * colH;
  const menW = colW * 1.24;
  if (!isPureBW) {
    stroke(crestRgb[0], crestRgb[1], crestRgb[2], constrain(62 * glow, 0, 255));
    strokeWeight(14);
    line(centerX - menW * 0.54, meniscusY, centerX + menW * 0.54, meniscusY);
    stroke(crestRgb[0], crestRgb[1], crestRgb[2], constrain(145 * glow, 0, 255));
    strokeWeight(3.8);
    line(centerX - menW * 0.5, meniscusY, centerX + menW * 0.5, meniscusY);
  }
  stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], 245);
  strokeWeight(1.25);
  line(centerX - menW * 0.48, meniscusY, centerX + menW * 0.48, meniscusY);

  strokeCap(ROUND);
  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-17-meniscus-light-column-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Drag vert/wheel : Shift flood surge tide",
    "Space           : Pause / resume",
    "D               : Strata density (78/128/190)",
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
  fill(14, 20, 22, 240);
  rect(boxX, boxY, boxW, boxH, 6);
  noFill();
  stroke(232, 197, 123, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(232, 197, 123);
  textSize(13);
  text("Canvas & Keyboard Controls", boxX + padX, yPos);
  yPos += titleH + 4;

  if (descLines.length > 0) {
    fill(208, 210, 202);
    textSize(10.5);
    for (let i = 0; i < descLines.length; i++) {
      text(descLines[i], boxX + padX, yPos);
      yPos += descLineH;
    }
    yPos += 6;
  }

  stroke(232, 197, 123, 80);
  strokeWeight(0.9);
  line(boxX + padX, yPos, boxX + boxW - padX, yPos);
  yPos += 10;

  noStroke();
  fill(240, 236, 226);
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
  } else if (key === "d" || key === "D") {
    DENSITY_INDEX = (DENSITY_INDEX + 1) % STRATA_DENSITIES.length;
    initStrata();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    randomSeed(SEED);
    noiseSeed(SEED);
    TIDE_BIAS = 0.0;
    DENSITY_INDEX = 1;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    initStrata();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
