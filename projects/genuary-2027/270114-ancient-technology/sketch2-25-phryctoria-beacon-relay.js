/**
 * Sketch 2-25: Luminous Archimedes Helix (Abstract)
 * Contemporary glowing abstract artwork inspired by the shape and rising
 * fluid-lifting behavior of an Archimedes screw. Zero diagram lines or
 * labels — pure sculpted additive light ribbons, undulating bioluminescent
 * ascending energy pockets, caustic halos, and floating ambient motes.
 *
 * Version: 2026.12.30.13.53.00
 */

// --- Global Parameters ---
const SEED = 20270225; // default: 20270225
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
let SHOW_HELP = false; // default: false (toggle with ? or H)
const TECH_SUMMARY = "The Archimedes screw lifted water continuously by trapping fluid pockets inside a rotating inclined helix."; // brief explanation shown in help menu

// Sculptural helix & glow parameters
let TILT_DEG = 72; // default: 32 (diagonal angle from horizontal)
let FLOW_SPEED = 1.1; // default: 1.1 (positive lifts, negative reverses)
const STRAND_OPTIONS = [3, 5, 8, 12]; // default: 3, 5, 8, 12 helical turns
let STRAND_INDEX = 1; // default: 1 (5 turns)
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: Subtle, Radiant, Supernova
let GLOW_INDEX = 1; // default: 1 (Radiant)
let IS_PAUSED = false; // default: false (toggle with Space)
const HELIX_SAMPLES = 220; // default: 220
const LEN_RATIO = 0.86; // default: 0.86
const RAD_RATIO = 0.145; // default: 0.145
const MOTE_COUNT = 95; // default: 95
const POCKET_TRAIL_DOTS = 26; // default: 26

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, coreA, coreB, glowAccent, secondary]
const PALETTES = [
  // 0: Abyssal Cyan & Molten Coral
  ["#05080F", "#38F2E6", "#1D78C1", "#FF6B5A", "#A8FFEF"],
  // 1: Velvet Violet & Electric Amber
  ["#080510", "#F7B733", "#C84B9B", "#52E5FF", "#FFE1A8"],
  // 2: Deep Teal & Acid Bioluminescence
  ["#040A0B", "#9EFF52", "#1BB59A", "#2AE8FF", "#E5FFC7"],
  // 3: Obsidian Rose & Liquid Gold
  ["#090507", "#FF5C8A", "#9E2A5C", "#FFC857", "#FFD6E3"],
  // 4: Midnight Indigo & Glacier Silver
  ["#040712", "#69B7FF", "#3A4FD6", "#E0F4FF", "#97E2FF"],
  // 5: Grayscale
  ["#0A0A0A", "#E6E6E6", "#888888", "#FFFFFF", "#C4C4C4"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// Snapshot initial parameter values so reset (R) restores configured settings
const INIT_PARAMS = {
  tiltDeg: TILT_DEG,
  flowSpeed: FLOW_SPEED,
  strandIndex: STRAND_INDEX,
  glowIndex: GLOW_INDEX,
  isPaused: IS_PAUSED,
  paletteIndex: PALETTE_INDEX,
  invertBg: INVERT_BG
};

// --- Runtime State ---
let phase = 0;
let motes = [];
let pocketSparks = [];
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragStartTilt = 32;
let dragStartSpeed = 1.1;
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

function initMotes() {
  motes = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    motes.push({
      u: random(-0.2, 1.2),
      offsetR: random(-1.9, 1.9),
      phaseOff: random(TWO_PI),
      size: random(1.2, 4.2),
      speed: random(0.4, 1.35),
      tintSlot: random() < 0.35 ? 1 : 0
    });
  }
  pocketSparks = [];
  for (let j = 0; j < POCKET_TRAIL_DOTS; j++) {
    pocketSparks.push({
      uOff: random(-0.18, 0.18),
      yJitter: random(-0.18, 0.18),
      size: random(2.0, 5.5),
      rate: random(0.8, 1.6),
      phaseOff: random(TWO_PI)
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

  initMotes();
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
  dragStartTilt = TILT_DEG;
  dragStartSpeed = FLOW_SPEED;
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  const dy = dragStartY - mouseY;
  const dx = mouseX - dragStartX;
  TILT_DEG = constrain(dragStartTilt + dy * 0.14, 10, 72);
  FLOW_SPEED = constrain(dragStartSpeed + dx * 0.012, -3.5, 3.5);
}

function mouseReleased() {
  isDragging = false;
}

function mouseWheel(event) {
  if (!isOnCanvas(event)) return;
  FLOW_SPEED = constrain(FLOW_SPEED - event.delta * 0.0025, -3.5, 3.5);
  return false;
}

function computeHelixMetrics() {
  const minDim = min(width, height);
  const isTall = height > width * 1.25;
  return {
    cx: width * 0.5,
    cy: height * 0.5,
    len: isTall ? minDim * 1.18 : minDim * LEN_RATIO,
    rad: isTall ? minDim * 0.19 : minDim * RAD_RATIO,
    tilt: radians(TILT_DEG),
    turns: STRAND_OPTIONS[STRAND_INDEX],
    glow: GLOW_LEVELS[GLOW_INDEX]
  };
}

function drawAtmosphericBackdrop(pal, m) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);

  if (isPureBW) return;

  // Soft volumetric aura pools behind the diagonal screw axis
  const ctx = drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const g1 = ctx.createRadialGradient(
    m.cx - cos(m.tilt) * m.len * 0.22,
    m.cy + sin(m.tilt) * m.len * 0.22,
    10,
    m.cx,
    m.cy,
    max(width, height) * 0.58
  );
  g1.addColorStop(0, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.28 * m.glow) + ")");
  g1.addColorStop(0.55, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.09 * m.glow) + ")");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const g2 = ctx.createRadialGradient(
    m.cx + cos(m.tilt) * m.len * 0.34,
    m.cy - sin(m.tilt) * m.len * 0.34,
    6,
    m.cx + cos(m.tilt) * m.len * 0.3,
    m.cy - sin(m.tilt) * m.len * 0.3,
    m.rad * 2.9
  );
  g2.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.22 * m.glow) + ")");
  g2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawHelicoidRibbonPass(pal, m, frontPass, layerAlphaScale, weightScale, colRgb) {
  const halfL = m.len * 0.5;
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noFill();
  let active = false;
  for (let i = 0; i <= HELIX_SAMPLES; i++) {
    const u = i / HELIX_SAMPLES;
    const x = lerp(-halfL, halfL, u);
    const theta = u * m.turns * TWO_PI - phase;
    const zDepth = cos(theta);
    const isFront = zDepth >= 0;

    if (isFront !== frontPass) {
      if (active) {
        endShape();
        active = false;
      }
      continue;
    }

    // Organic breathing envelope along screw axis
    const env = sin(u * PI);
    const breathe = 0.86 + 0.14 * sin(u * PI * 3.0 - phase * 0.7);
    const localRad = m.rad * (0.28 + 0.78 * pow(env, 0.55)) * breathe;
    const y = sin(theta) * localRad;

    const depthFactor = frontPass
      ? map(zDepth, 0, 1, 0.45, 1.0)
      : map(zDepth, -1, 0, 0.16, 0.42);
    const alphaVal = isPureBW
      ? (frontPass ? 255 : 95)
      : constrain(depthFactor * 255 * layerAlphaScale * m.glow, 0, 255);

    stroke(colRgb[0], colRgb[1], colRgb[2], alphaVal);
    strokeWeight((frontPass ? 2.4 : 1.3) * weightScale * (0.65 + env * 0.55));

    if (!active) {
      beginShape();
      active = true;
    }
    vertex(x, y);
  }
  if (active) endShape();
}

function drawInnerFlowingCore(pal, m) {
  const halfL = m.len * 0.5;
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  // Radiant ascending fluid energy pockets trapped between screw turns
  const scrollNorm = (((phase / TWO_PI) % 1) + 1) % 1;
  const pocketCount = m.turns;

  for (let p = -1; p <= pocketCount + 1; p++) {
    const u = (p + scrollNorm) / pocketCount;
    if (u < -0.04 || u > 1.04) continue;

    const edgeFade = sin(constrain(u, 0, 1) * PI);
    if (edgeFade <= 0.02) continue;

    const px = lerp(-halfL, halfL, u);
    const waveY = sin(u * m.turns * TWO_PI - phase + HALF_PI) * m.rad * 0.28 * edgeFade;
    const pocketR = m.rad * (0.48 + 0.34 * edgeFade);

    if (isPureBW) {
      noFill();
      stroke(255, 255, 255, 210 * edgeFade);
      strokeWeight(1.8);
      ellipse(px, waveY, pocketR * 1.15, pocketR * 0.72);
      continue;
    }

    // Layered radial glow orb representing lifted fluid volume
    const ctx = drawingContext;
    const blend = mixRgb(aRgb, accRgb, u);
    const grad = ctx.createRadialGradient(px, waveY, 0, px, waveY, pocketR * 1.45);
    grad.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + (0.68 * edgeFade * m.glow) + ")");
    grad.addColorStop(0.28, "rgba(" + blend[0] + "," + blend[1] + "," + blend[2] + "," + (0.42 * edgeFade * m.glow) + ")");
    grad.addColorStop(0.65, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.14 * edgeFade * m.glow) + ")");
    grad.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, waveY, pocketR * 1.45, 0, TWO_PI);
    ctx.fill();

    // Fine dancing luminous droplets orbiting inside each pocket
    noStroke();
    for (let k = 0; k < 3; k++) {
      const sp = pocketSparks[(abs(p) * 3 + k) % pocketSparks.length];
      const sx = px + sp.uOff * m.rad * 2.1 * cos(phase * sp.rate + sp.phaseOff);
      const sy = waveY + sp.yJitter * m.rad * 2.0 * sin(phase * sp.rate * 1.2 + sp.phaseOff);
      fill(hiRgb[0], hiRgb[1], hiRgb[2], constrain(190 * edgeFade * m.glow, 0, 255));
      ellipse(sx, sy, sp.size * (0.6 + 0.5 * edgeFade), sp.size * (0.6 + 0.5 * edgeFade));
    }
  }
}

function drawHelicoidVeilRibbons(pal, m) {
  const halfL = m.len * 0.5;
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  // Sweeping translucent light fins linking inner central pulse to outer helix rim
  strokeWeight(1.1);
  for (let i = 0; i <= HELIX_SAMPLES; i += 2) {
    const u = i / HELIX_SAMPLES;
    const x = lerp(-halfL, halfL, u);
    const theta = u * m.turns * TWO_PI - phase;
    const zDepth = cos(theta);
    const env = sin(u * PI);
    const breathe = 0.86 + 0.14 * sin(u * PI * 3.0 - phase * 0.7);
    const rOut = m.rad * (0.28 + 0.78 * pow(env, 0.55)) * breathe;
    const rIn = rOut * 0.16;
    const yOut = sin(theta) * rOut;
    const yIn = sin(theta) * rIn;

    const mixed = mixRgb(bRgb, aRgb, u);
    const depthAlpha = map(zDepth, -1, 1, 0.1, 0.85);
    const alphaVal = isPureBW
      ? (zDepth >= 0 ? 150 : 40)
      : constrain(depthAlpha * 68 * env * m.glow, 0, 255);

    stroke(mixed[0], mixed[1], mixed[2], alphaVal);
    line(x, yIn, x, yOut);
  }
}

function drawAmbientMotes(pal, m) {
  const halfL = m.len * 0.5;
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noStroke();
  for (let i = 0; i < motes.length; i++) {
    const mt = motes[i];
    const driftU = (((mt.u + (phase / TWO_PI) * 0.14 * mt.speed) % 1.4) + 1.4) % 1.4 - 0.2;
    const mx = lerp(-halfL, halfL, driftU);
    const my = mt.offsetR * m.rad + sin(phase * 0.65 + mt.phaseOff) * 14;
    const twinkle = 0.45 + 0.55 * sin(frameCount * 0.06 + mt.phaseOff);
    const rgb = mt.tintSlot === 0 ? aRgb : accRgb;

    fill(
      isPureBW ? 255 : rgb[0],
      isPureBW ? 255 : rgb[1],
      isPureBW ? 255 : rgb[2],
      constrain(twinkle * 135 * m.glow, 0, 255)
    );
    ellipse(mx, my, mt.size, mt.size);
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
  if (!IS_PAUSED) {
    phase += FLOW_SPEED * 0.055;
  }

  const pal = getPal();
  const m = computeHelixMetrics();
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawAtmosphericBackdrop(pal, m);

  push();
  translate(m.cx, m.cy);
  rotate(-m.tilt);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  // Ambient floating dust motes streaming parallel to screw
  drawAmbientMotes(pal, m);

  // Back recessed spiral glow pass
  drawHelicoidRibbonPass(pal, m, false, 0.25, 6.2, bRgb);
  drawHelicoidRibbonPass(pal, m, false, 0.55, 1.8, aRgb);

  // Translucent radial light fins sweeping along helicoid
  drawHelicoidVeilRibbons(pal, m);

  // Ascending luminous fluid energy pockets
  drawInnerFlowingCore(pal, m);

  // Central liquid filament axis
  if (!isPureBW) {
    stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain(95 * m.glow, 0, 255));
    strokeWeight(1.2);
    line(-m.len * 0.5, 0, m.len * 0.5, 0);
  }

  // Front sculpted luminous helix passes (soft bloom halo -> saturated mid -> hot white core)
  drawHelicoidRibbonPass(pal, m, true, 0.16, 11.5, accRgb);
  drawHelicoidRibbonPass(pal, m, true, 0.38, 5.2, aRgb);
  drawHelicoidRibbonPass(pal, m, true, 0.92, 1.8, hiRgb);

  // Subtle counter-phased secondary harmonic filament for contemporary depth
  push();
  rotate(0.015 * sin(phase * 0.5));
  drawHelicoidRibbonPass(pal, m, true, 0.32, 1.1, accRgb);
  pop();

  blendMode(BLEND);
  pop();

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-25-luminous-archimedes-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Drag vertically : Tilt helix (10°–72°)",
    "Drag horiz/wheel: Speed & reverse flow",
    "Space           : Pause / resume",
    "P               : Spiral density (3/5/8/12)",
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
    STRAND_INDEX = (STRAND_INDEX + 1) % STRAND_OPTIONS.length;
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    TILT_DEG = INIT_PARAMS.tiltDeg;
    FLOW_SPEED = INIT_PARAMS.flowSpeed;
    STRAND_INDEX = INIT_PARAMS.strandIndex;
    GLOW_INDEX = INIT_PARAMS.glowIndex;
    IS_PAUSED = INIT_PARAMS.isPaused;
    PALETTE_INDEX = INIT_PARAMS.paletteIndex;
    INVERT_BG = INIT_PARAMS.invertBg;
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
