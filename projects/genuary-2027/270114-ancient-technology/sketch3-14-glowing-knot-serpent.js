/**
 * Sketch 3-14: Glowing Knot Serpent (Abstract)
 * Contemporary glowing abstract artwork inspired by Norse runestone knots.
 * Drawn strictly as ONE continuous unbroken glowing path with zero detached
 * shapes. A tall vertical Hamiltonian knot weaves over and under itself with
 * optical depth brightness modulation, chased by a white-hot luminous surge
 * leaving slowly decaying cyan-to-amber phosphorescence.
 *
 * Version: 2026.12.30.13.58.14
 */

// --- Global Parameters ---
const SEED = 20270314; // default: 20270314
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
const TECH_SUMMARY = "Norse runestones carved continuous interwoven serpent knots whose unbroken coils symbolized eternity and cosmic order."; // default: brief summary

// Continuous knot symmetry & glow parameters
const KNOT_PRESETS = [
  { p: 2, q: 5 },
  { p: 3, q: 4 },
  { p: 3, q: 5 },
  { p: 2, q: 7 }
]; // default: [(2,5), (3,4), (3,5), (2,7)]
let KNOT_INDEX = 0; // default: 0
let AUTO_MORPH = true; // default: true (toggle with M)
const KNOT_HOLD_FRAMES = 90; // default: 150 (frames held before morphing)
const KNOT_MORPH_FRAMES = 90; // default: 90 (frames spent morphing to next preset)
const ROT_TURNS_PER_CYCLE = 2; // default: 2 (even integer so rot*0.5 also loops cleanly)
const CHASE_LAPS_PER_CYCLE = 6; // default: 6 (exact spark laps per full cycle)
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: [0.65, 1.0, 1.45]
let GLOW_INDEX = 1; // default: 1
let CHASE_SPEED = 0.011; // default: 0.011
let TWIST_OFFSET = 0.0; // default: 0.0
let IS_PAUSED = false; // default: false
const KNOT_SAMPLES = 420; // default: 420
const TALL_SCALE_Y = 0.4; // default: 0.4
const WIDTH_SCALE_X = 0.24; // default: 0.24

// Snapshot initial parameter values so reset (R) restores configured settings
const INIT_PARAMS = {
  knotIndex: KNOT_INDEX,
  autoMorph: AUTO_MORPH,
  glowIndex: GLOW_INDEX,
  chaseSpeed: CHASE_SPEED,
  twistOffset: TWIST_OFFSET,
  isPaused: IS_PAUSED,
  paletteIndex: PALETTE_INDEX,
  invertBg: INVERT_BG
};

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, coreA, coreB, glowAccent, highlight]
const PALETTES = [
  // 0: Obsidian Cyan & Molten Amber
  ["#05060B", "#3CEBFF", "#1A4D8F", "#FFA43B", "#FFF5DC"],
  // 1: Midnight Violet & Electric Gold
  ["#07040C", "#FFD15C", "#7C38A8", "#5CE8D4", "#FFF4D9"],
  // 2: Abyssal Jade & Ember Coral
  ["#040A09", "#54FFB4", "#176B6B", "#FF6B52", "#E4FFF2"],
  // 3: Deep Rose & Glacial Silver
  ["#090507", "#FF6699", "#542254", "#7CD4FF", "#FFE6EF"],
  // 4: Nordic Indigo & Aurora Mint
  ["#040712", "#68B5FF", "#2C3EA8", "#7CFFCB", "#ECF8FF"],
  // 5: Grayscale
  ["#0A0A0A", "#E4E4E4", "#5F5F5F", "#FFFFFF", "#F6F6F6"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let phase = 0;
let chaseU = 0;
let cycleFrame = 0;
let holdTimer = 0;
let isMorphing = false;
let morphProgress = 0;
let targetKnotIndex = 1 % KNOT_PRESETS.length;
let activePalIndex = PALETTE_INDEX;
let targetPalIndex = (PALETTE_INDEX + 1) % PALETTES.length;
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragStartTwist = 0;
let dragStartSpeed = 0.011;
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

function rgbToHex(rgb) {
  const toH = (v) => constrain(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  return "#" + toH(rgb[0]) + toH(rgb[1]) + toH(rgb[2]);
}

function getPalObject(idx) {
  const raw = PALETTES[idx % PALETTES.length];
  return {
    bg: INVERT_BG ? raw[4] : raw[0],
    a: INVERT_BG ? raw[2] : raw[1],
    b: INVERT_BG ? raw[0] : raw[2],
    acc: INVERT_BG ? raw[3] : raw[3],
    hi: INVERT_BG ? raw[0] : raw[4]
  };
}

function lerpHex(h1, h2, k) {
  return rgbToHex(mixRgb(hexRgb(h1), hexRgb(h2), k));
}

function getPal() {
  const pA = getPalObject(isMorphing ? activePalIndex : PALETTE_INDEX);
  if (!isMorphing) return pA;
  const pB = getPalObject(targetPalIndex);
  const k = morphProgress * morphProgress * (3 - 2 * morphProgress);
  return {
    bg: lerpHex(pA.bg, pB.bg, k),
    a: lerpHex(pA.a, pB.a, k),
    b: lerpHex(pA.b, pB.b, k),
    acc: lerpHex(pA.acc, pB.acc, k),
    hi: lerpHex(pA.hi, pB.hi, k)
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
  dragStartX = mouseX;
  dragStartY = mouseY;
  dragStartTwist = TWIST_OFFSET;
  dragStartSpeed = CHASE_SPEED;
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  const dx = mouseX - dragStartX;
  const dy = dragStartY - mouseY;
  TWIST_OFFSET = dragStartTwist + dx * 0.012;
  CHASE_SPEED = constrain(dragStartSpeed + dy * 0.00018, -0.045, 0.045);
}

function mouseReleased() {
  isDragging = false;
}

function mouseWheel(event) {
  if (!isOnCanvas(event)) return;
  CHASE_SPEED = constrain(CHASE_SPEED - event.delta * 0.00003, -0.045, 0.045);
  return false;
}

function evalKnotPreset(kp, u) {
  const t = u * TWO_PI;
  const rot = phase * 0.18 + TWIST_OFFSET;

  const minDim = Math.min(width, height);
  const isTall = height > width * 1.25;
  const ampX = isTall ? width * 0.34 : minDim * WIDTH_SCALE_X;
  const ampY = isTall ? height * 0.41 : minDim * TALL_SCALE_Y;

  const rWave = 0.62 + 0.38 * Math.cos(kp.q * t + rot);
  const x3d = rWave * Math.sin(kp.p * t);
  const z3d = Math.sin(kp.q * t + rot);
  // Subtle serpentine figure-8 vertical swell
  const yNorm = Math.cos(kp.p * t) * 0.56 + Math.sin((kp.q - kp.p) * t + rot * 0.5) * 0.44;

  // Gentle depth perspective
  const persp = 1.0 + z3d * 0.16;
  return {
    x: x3d * ampX * persp,
    y: yNorm * ampY,
    z: z3d
  };
}

function knotPoint(u) {
  // Smoothly morph between closed knot presets without breaking the seam
  const a = evalKnotPreset(KNOT_PRESETS[KNOT_INDEX], u);
  if (!isMorphing) {
    return { x: a.x, y: a.y, z: a.z, u: u };
  }
  const b = evalKnotPreset(KNOT_PRESETS[targetKnotIndex], u);
  const k = morphProgress * morphProgress * (3 - 2 * morphProgress);
  return {
    x: lerp(a.x, b.x, k),
    y: lerp(a.y, b.y, k),
    z: lerp(a.z, b.z, k),
    u: u
  };
}

function startKnotMorph() {
  if (isMorphing) {
    KNOT_INDEX = targetKnotIndex;
    PALETTE_INDEX = targetPalIndex;
  }
  activePalIndex = PALETTE_INDEX;
  targetKnotIndex = (KNOT_INDEX + 1) % KNOT_PRESETS.length;
  // Tie palette seamlessly back to INIT_PARAMS.paletteIndex at the end of the knot cycle
  if (targetKnotIndex === INIT_PARAMS.knotIndex) {
    targetPalIndex = INIT_PARAMS.paletteIndex;
  } else {
    targetPalIndex = (INIT_PARAMS.paletteIndex + targetKnotIndex) % PALETTES.length;
  }
  isMorphing = true;
  morphProgress = 0;
  holdTimer = 0;
}

function drawBackdrop(pal, glow) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  const ctx = drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const g1 = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    8,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.54
  );
  g1.addColorStop(0, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.24 * glow) + ")");
  g1.addColorStop(0.55, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.06 * glow) + ")");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawSingleUnbrokenKnot(pal, glow) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  // Sample exact unbroken closed knot loop once per frame
  const pts = [];
  for (let i = 0; i <= KNOT_SAMPLES; i++) {
    pts.push(knotPoint((i % KNOT_SAMPLES) / KNOT_SAMPLES));
  }

  noFill();

  // Pass 1: Continuous wide atmospheric bloom along the entire unbroken path
  if (!isPureBW) {
    stroke(bRgb[0], bRgb[1], bRgb[2], constrain(28 * glow, 0, 255));
    strokeWeight(26.0);
    beginShape();
    for (let i = 0; i < pts.length; i++) {
      vertex(pts[i].x, pts[i].y);
    }
    endShape();

    stroke(aRgb[0], aRgb[1], aRgb[2], constrain(46 * glow, 0, 255));
    strokeWeight(12.5);
    beginShape();
    for (let i = 0; i < pts.length; i++) {
      vertex(pts[i].x, pts[i].y);
    }
    endShape();
  }

  // Pass 2: Dynamic per-segment depth + trailing phosphorescent spark chase
  // Drawn as ONE continuous stroke sequence with zero detached shapes!
  const ctx = drawingContext;
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const u = p1.u;
    const depth = (p1.z + 1.0) * 0.5; // 0 = under, 1 = over

    // Asymmetric trailing distance behind chasing white-hot spark
    let trail = chaseU - u;
    if (trail < 0) trail += 1.0;
    const sparkHead = Math.exp(-Math.pow(Math.min(trail, 1.0 - trail), 2) / 0.00055);
    const tailGlow = Math.exp(-trail * 5.2);

    if (isPureBW) {
      const bwAlpha = lerp(65, 255, Math.max(depth * 0.85, sparkHead));
      stroke(255, 255, 255, bwAlpha);
      strokeWeight(1.4 + depth * 1.4 + sparkHead * 2.2);
      line(p1.x, p1.y, p2.x, p2.y);
      continue;
    }

    // Cross-faded cyan-to-amber phosphorescence modulated by crossing depth
    const baseCol = mixRgb(bRgb, aRgb, depth);
    const trailCol = mixRgb(baseCol, accRgb, tailGlow * 0.88);
    const finalCol = mixRgb(trailCol, hiRgb, sparkHead * 0.96);

    const alphaVal = constrain((lerp(42, 195, depth) + tailGlow * 120 + sparkHead * 220) * glow, 0, 255);
    const weightVal = lerp(1.2, 3.6, depth) + tailGlow * 2.4 + sparkHead * 4.8;

    // Subtle dark occlusion casing when crossing underneath feels crisp
    if (depth < 0.35 && !INVERT_BG) {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      stroke(bgRgb[0], bgRgb[1], bgRgb[2], 145);
      strokeWeight(weightVal + 5.5);
      line(p1.x, p1.y, p2.x, p2.y);
      ctx.restore();
    }

    // Soft additive halo on bright segments
    if (tailGlow > 0.25 || sparkHead > 0.1) {
      stroke(finalCol[0], finalCol[1], finalCol[2], constrain((tailGlow * 65 + sparkHead * 115) * glow, 0, 255));
      strokeWeight(weightVal * 3.4);
      line(p1.x, p1.y, p2.x, p2.y);
    }

    // Crisp luminous core ribbon segment
    stroke(finalCol[0], finalCol[1], finalCol[2], alphaVal);
    strokeWeight(weightVal);
    line(p1.x, p1.y, p2.x, p2.y);
  }
}

function draw() {
  const totalCycleFrames = KNOT_PRESETS.length * (KNOT_HOLD_FRAMES + KNOT_MORPH_FRAMES);

  if (!IS_PAUSED) {
    if (AUTO_MORPH) {
      cycleFrame = (cycleFrame + 1) % totalCycleFrames;
      // Exact integer turns (rot*0.5 also hits exact 2*PI!) & exact spark laps
      phase = ((cycleFrame / totalCycleFrames) * TWO_PI * ROT_TURNS_PER_CYCLE) / 0.18;
      chaseU = ((cycleFrame / totalCycleFrames) * CHASE_LAPS_PER_CYCLE) % 1;
    } else {
      phase += 0.016;
      chaseU = (((chaseU + CHASE_SPEED) % 1) + 1) % 1;
    }

    if (isMorphing) {
      morphProgress += 1 / Math.max(1, KNOT_MORPH_FRAMES);
      if (morphProgress >= 1) {
        KNOT_INDEX = targetKnotIndex;
        PALETTE_INDEX = targetPalIndex;
        activePalIndex = PALETTE_INDEX;
        targetKnotIndex = (KNOT_INDEX + 1) % KNOT_PRESETS.length;
        targetPalIndex = targetKnotIndex === INIT_PARAMS.knotIndex
          ? INIT_PARAMS.paletteIndex
          : (INIT_PARAMS.paletteIndex + targetKnotIndex) % PALETTES.length;
        isMorphing = false;
        morphProgress = 0;
        holdTimer = 0;
      }
    } else if (AUTO_MORPH) {
      holdTimer++;
      if (holdTimer >= KNOT_HOLD_FRAMES) {
        startKnotMorph();
      }
    }
  }

  const pal = getPal();
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawBackdrop(pal, glow);

  push();
  translate(width * 0.5, height * 0.5);
  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }
  drawSingleUnbrokenKnot(pal, glow);
  pop();

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-14-glowing-knot-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Drag horiz      : Twist knot angle",
    "Drag vert/wheel : Chase speed & reverse",
    "Space           : Pause / resume",
    "P               : Morph to next knot",
    "M               : Toggle auto-morph",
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
    startKnotMorph();
  } else if (key === "m" || key === "M") {
    AUTO_MORPH = !AUTO_MORPH;
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    KNOT_INDEX = INIT_PARAMS.knotIndex;
    AUTO_MORPH = INIT_PARAMS.autoMorph;
    GLOW_INDEX = INIT_PARAMS.glowIndex;
    CHASE_SPEED = INIT_PARAMS.chaseSpeed;
    TWIST_OFFSET = INIT_PARAMS.twistOffset;
    IS_PAUSED = INIT_PARAMS.isPaused;
    PALETTE_INDEX = INIT_PARAMS.paletteIndex;
    INVERT_BG = INIT_PARAMS.invertBg;
    cycleFrame = 0;
    phase = 0;
    chaseU = 0;
    isMorphing = false;
    morphProgress = 0;
    holdTimer = 0;
    activePalIndex = PALETTE_INDEX;
    targetKnotIndex = (KNOT_INDEX + 1) % KNOT_PRESETS.length;
    targetPalIndex = targetKnotIndex === INIT_PARAMS.knotIndex
      ? INIT_PARAMS.paletteIndex
      : (INIT_PARAMS.paletteIndex + targetKnotIndex) % PALETTES.length;
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
