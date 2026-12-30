/**
 * Sketch 2-9: Luminous Greek Fire Siphon (Abstract)
 * Contemporary glowing abstract artwork inspired by Byzantine pressurized
 * Greek fire siphons. Zero diagrams, labels, or nozzle schematics — a
 * glowing ballistic jet of molten liquid-light arcs erupts from low-left
 * darkness into buoyant curl-advected luminous smoke halos and embers.
 *
 * Version: 2026.12.30.14.30.30
 */

// --- Global Parameters ---
const SEED = 20270209; // default: 20270209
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
const TECH_SUMMARY = "Byzantine siphons pressurized and projected incendiary Greek fire from bronze nozzles across naval engagements."; // brief explanation shown in help menu

// Luminous sculpture & fluid jet parameters
let FLOW_SPEED = 1.0; // default: 1.0 (jet pressure / time scale)
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: Subtle, Radiant, Supernova
let GLOW_INDEX = 1; // default: 1 (Radiant)
const JET_MODES = ["PULSE", "STREAM", "BURST"]; // default: 3 jet modes
let PRESET_INDEX = 0; // default: 0 (PULSE)
let AIM_ANGLE_DEG = -70; // default: -70 (starts at 70° upward from horizontal)
let AUTO_SWEEP = true; // default: true (toggle with S)
const SWEEP_MIN_DEG = -70; // default: -70 (high angle: 70°)
const SWEEP_MAX_DEG = -20; // default: -20 (low angle: 20°)
const SWEEP_SPEED = 0.022; // default: 0.022 (cycle speed)
const HIGH_ANGLE_SPEED_BOOST = 1.65; // default: 1.65 (extra launch speed at 70°)
const HIGH_ANGLE_LIFE_BOOST = 1.55; // default: 1.55 (longer flame life at 70°)
let IS_PAUSED = false; // default: false (toggle with Space)
const MAX_FLAME = 170; // default: 170
const MAX_SMOKE = 95; // default: 95
const MAX_EMBERS = 120; // default: 120
const MOTE_COUNT = 82; // default: 82
const GRAVITY = 0.21; // default: 0.21

// Snapshot initial values so reset (R) restores configured edits
const INIT_PARAMS = {
  flowSpeed: FLOW_SPEED,
  glowIndex: GLOW_INDEX,
  presetIndex: PRESET_INDEX,
  aimAngleDeg: AIM_ANGLE_DEG,
  autoSweep: AUTO_SWEEP,
  isPaused: IS_PAUSED,
  paletteIndex: PALETTE_INDEX,
  invertBg: INVERT_BG
};

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, coreA, coreB, glowAccent, highlight]
const PALETTES = [
  // 0: Obsidian Ember & Liquid Gold
  ["#080506", "#FF8C32", "#A8242C", "#FFD25A", "#FFF4DA"],
  // 1: Abyssal Cyan & Plasma Coral
  ["#05080F", "#38F2E6", "#1C5DA8", "#FF6B52", "#EAFFFB"],
  // 2: Velvet Violet & Solar Amber
  ["#08040E", "#FF5C9A", "#7A2FB8", "#FFD152", "#FFF0DC"],
  // 3: Deep Pine & Bioluminescent Lime
  ["#040A08", "#9EFF52", "#147A68", "#2AE8FF", "#E9FFD4"],
  // 4: Midnight Cobalt & Molten Rose
  ["#050712", "#69B7FF", "#3442A8", "#FF6B8E", "#EDF6FF"],
  // 5: Grayscale
  ["#0A0A0A", "#E4E4E4", "#666666", "#FFFFFF", "#F6F6F6"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let flames = [];
let smoke = [];
let embers = [];
let motes = [];
let simPhase = 0;
let burstPhase = 0;
let sweepPhase = 0;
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

function mixRgb(c1, c2, t) {
  const k = constrain(t, 0, 1);
  return [
    Math.round(lerp(c1[0], c2[0], k)),
    Math.round(lerp(c1[1], c2[1], k)),
    Math.round(lerp(c1[2], c2[2], k))
  ];
}

function getNozzleOrigin() {
  return {
    x: width * 0.14,
    y: height * 0.78
  };
}

function initMotes() {
  motes = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    motes.push({
      xNorm: random(0.02, 0.98),
      yNorm: random(0.02, 0.98),
      vx: random(0.0002, 0.0007),
      vy: random(-0.0008, -0.0002),
      size: random(1.0, 3.2),
      phaseOff: random(TWO_PI),
      tintSlot: random() < 0.35 ? 1 : 0
    });
  }
}

function clearParticles() {
  flames = [];
  smoke = [];
  embers = [];
}

function aimToward(tx, ty) {
  const origin = getNozzleOrigin();
  const ang = degrees(atan2(ty - origin.y, tx - origin.x));
  AIM_ANGLE_DEG = constrain(ang, -78, 8);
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
  aimToward(mouseX, mouseY);
  burstPhase = 0;
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  aimToward(mouseX, mouseY);
}

function syncSweepPhaseFromAngle() {
  const norm = constrain((AIM_ANGLE_DEG - SWEEP_MIN_DEG) / (SWEEP_MAX_DEG - SWEEP_MIN_DEG), 0, 1);
  sweepPhase = acos(constrain(1 - 2 * norm, -1, 1));
}

function mouseReleased() {
  if (isDragging) {
    syncSweepPhaseFromAngle();
  }
  isDragging = false;
}

function mouseWheel(event) {
  if (!isOnCanvas(event)) return;
  FLOW_SPEED = constrain(FLOW_SPEED - event.delta * 0.0014, 0.3, 2.2);
  return false;
}

function getCurrentPressure() {
  if (PRESET_INDEX === 1) return 0.95; // STREAM
  if (PRESET_INDEX === 2) {
    // BURST: dramatic explosive pulses
    const w = sin(burstPhase * 1.45);
    return w > 0.35 ? 1.38 : 0.14;
  }
  // PULSE: organic breathing pressure cadence
  return 0.48 + 0.65 * pow(0.5 + 0.5 * sin(burstPhase * 0.9), 1.4);
}

function updateSimulation() {
  if (IS_PAUSED) return;

  simPhase += 0.025 * FLOW_SPEED;
  burstPhase += 0.045 * FLOW_SPEED;
  if (AUTO_SWEEP && !isDragging) {
    sweepPhase += SWEEP_SPEED * FLOW_SPEED;
    const sweepWave = 0.5 - 0.5 * cos(sweepPhase);
    AIM_ANGLE_DEG = lerp(SWEEP_MIN_DEG, SWEEP_MAX_DEG, sweepWave);
  }
  const pressure = getCurrentPressure();
  const origin = getNozzleOrigin();
  const baseAng = radians(AIM_ANGLE_DEG);
  const scaleSpeed = min(width, height) / 800;

  // Stronger jet velocity, lifetime, and volume at steeper upward angles (20° -> 70°)
  const elevNorm = constrain((-AIM_ANGLE_DEG - 20) / 50, 0, 1);
  const speedBoost = lerp(1.0, HIGH_ANGLE_SPEED_BOOST, elevNorm);
  const lifeBoost = lerp(1.0, HIGH_ANGLE_LIFE_BOOST, elevNorm);
  const emitBoost = lerp(1.0, 1.38, elevNorm);

  // Emit pressurized flame parcels along ballistic jet arc
  const emitCount = floor(pressure * 4.2 * emitBoost + random(0.8));
  for (let i = 0; i < emitCount; i++) {
    if (flames.length >= MAX_FLAME) flames.shift();
    const ang = baseAng + random(-0.07, 0.07);
    const spd = (9.5 + pressure * 6.8 + random(-1.2, 1.8)) * scaleSpeed * speedBoost;
    flames.push({
      x: origin.x + cos(ang) * 14,
      y: origin.y + sin(ang) * 14,
      vx: cos(ang) * spd,
      vy: sin(ang) * spd,
      life: 1.0,
      decay: random(0.014, 0.024) / lifeBoost,
      size: random(12, 28) * (0.7 + pressure * 0.45) * lerp(1.0, 1.18, elevNorm) * max(0.7, scaleSpeed)
    });
  }

  // Advance flames with ballistic gravity + subtle curl turbulence
  for (let i = flames.length - 1; i >= 0; i--) {
    const f = flames[i];
    const nAng = noise(f.x * 0.008, f.y * 0.008, simPhase * 0.9) * TWO_PI * 2;
    f.vx += cos(nAng) * 0.08 * FLOW_SPEED;
    f.vy += (GRAVITY * scaleSpeed - 0.055 + sin(nAng) * 0.07) * FLOW_SPEED;
    f.x += f.vx * FLOW_SPEED;
    f.y += f.vy * FLOW_SPEED;
    f.vx *= 0.99;
    f.vy *= 0.99;
    f.life -= f.decay * FLOW_SPEED;

    // Shed buoyant luminous smoke plumes & bright embers as flame matures
    if (f.life < 0.72 && random() < 0.14 && smoke.length < MAX_SMOKE) {
      smoke.push({
        x: f.x,
        y: f.y,
        vx: f.vx * 0.25 + random(-0.4, 0.4),
        vy: f.vy * 0.18 - random(0.6, 1.5),
        life: 1.0,
        decay: random(0.009, 0.016),
        size: f.size * random(1.4, 2.3)
      });
    }
    if (f.life < 0.85 && random() < 0.12 && embers.length < MAX_EMBERS) {
      embers.push({
        x: f.x + random(-6, 6),
        y: f.y + random(-6, 6),
        vx: f.vx * 0.5 + random(-1.4, 1.4),
        vy: f.vy * 0.45 - random(0.8, 2.4),
        life: 1.0,
        decay: random(0.015, 0.032),
        size: random(1.8, 4.4)
      });
    }

    if (f.life <= 0 || f.x > width + 80 || f.y > height + 80 || f.y < -80) {
      flames.splice(i, 1);
    }
  }

  for (let i = smoke.length - 1; i >= 0; i--) {
    const s = smoke[i];
    const nAng = noise(s.x * 0.005, s.y * 0.005, simPhase * 0.5) * TWO_PI * 2;
    s.vx += cos(nAng) * 0.09 * FLOW_SPEED;
    s.vy += (-0.04 + sin(nAng) * 0.05) * FLOW_SPEED;
    s.x += s.vx * FLOW_SPEED;
    s.y += s.vy * FLOW_SPEED;
    s.size += 0.35 * FLOW_SPEED;
    s.life -= s.decay * FLOW_SPEED;
    if (s.life <= 0) smoke.splice(i, 1);
  }

  for (let i = embers.length - 1; i >= 0; i--) {
    const e = embers[i];
    e.vx *= 0.985;
    e.vy += 0.04 * FLOW_SPEED;
    e.x += e.vx * FLOW_SPEED;
    e.y += e.vy * FLOW_SPEED;
    e.life -= e.decay * FLOW_SPEED;
    if (e.life <= 0) embers.splice(i, 1);
  }
}

function drawAtmosphericBackdrop(pal, glow) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  const origin = getNozzleOrigin();
  const pressure = getCurrentPressure();
  const ctx = drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const g1 = ctx.createRadialGradient(
    origin.x,
    origin.y,
    8,
    origin.x + width * 0.25,
    origin.y - height * 0.2,
    max(width, height) * 0.68
  );
  g1.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + ((0.2 + 0.14 * pressure) * glow) + ")");
  g1.addColorStop(0.35, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.14 * glow) + ")");
  g1.addColorStop(0.7, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.08 * glow) + ")");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawAmbientMotes(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noStroke();
  for (let i = 0; i < motes.length; i++) {
    const mt = motes[i];
    const x = (((mt.xNorm + simPhase * mt.vx * 18) % 1) + 1) % 1 * width;
    const y = (((mt.yNorm + simPhase * mt.vy * 18) % 1) + 1) % 1 * height;
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * sin(frameCount * 0.05 + mt.phaseOff));
    const rgb = mt.tintSlot === 0 ? aRgb : accRgb;
    fill(
      isPureBW ? 255 : rgb[0],
      isPureBW ? 255 : rgb[1],
      isPureBW ? 255 : rgb[2],
      constrain(tw * 110 * glow, 0, 255)
    );
    ellipse(x, y, mt.size, mt.size);
  }
}

function drawSmokePlumes(pal, glow) {
  const bRgb = hexRgb(pal.b);
  const aRgb = hexRgb(pal.a);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const ctx = drawingContext;

  for (let i = 0; i < smoke.length; i++) {
    const s = smoke[i];
    if (isPureBW) {
      noFill();
      stroke(255, 255, 255, s.life * 75);
      strokeWeight(1.0);
      ellipse(s.x, s.y, s.size, s.size);
      continue;
    }
    const rgb = mixRgb(bRgb, aRgb, s.life * 0.35);
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size);
    g.addColorStop(0, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + (0.13 * s.life * glow) + ")");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, TWO_PI);
    ctx.fill();
  }
}

function drawFlameJet(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const ctx = drawingContext;

  for (let i = 0; i < flames.length; i++) {
    const f = flames[i];
    if (isPureBW) {
      noStroke();
      fill(255, 255, 255, f.life * 210);
      ellipse(f.x, f.y, f.size * 0.65, f.size * 0.65);
      continue;
    }

    const outer = mixRgb(bRgb, aRgb, f.life);
    const inner = mixRgb(accRgb, hiRgb, pow(f.life, 1.5));
    const r = f.size * (0.65 + (1 - f.life) * 1.15);
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
    g.addColorStop(0, "rgba(" + inner[0] + "," + inner[1] + "," + inner[2] + "," + (0.58 * f.life * glow) + ")");
    g.addColorStop(0.38, "rgba(" + outer[0] + "," + outer[1] + "," + outer[2] + "," + (0.28 * f.life * glow) + ")");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y, r, 0, TWO_PI);
    ctx.fill();
  }

  // Luminous abstract aperture source (no mechanical nozzle diagram)
  const origin = getNozzleOrigin();
  const pressure = getCurrentPressure();
  if (!isPureBW) {
    const og = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, 38 + pressure * 24);
    og.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + (0.95 * glow) + ")");
    og.addColorStop(0.3, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.55 * glow) + ")");
    og.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 38 + pressure * 24, 0, TWO_PI);
    ctx.fill();
  } else {
    fill(255);
    noStroke();
    ellipse(origin.x, origin.y, 16, 16);
  }
}

function drawEmbers(pal, glow) {
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noStroke();
  for (let i = 0; i < embers.length; i++) {
    const e = embers[i];
    const rgb = mixRgb(accRgb, hiRgb, e.life);
    fill(
      isPureBW ? 255 : rgb[0],
      isPureBW ? 255 : rgb[1],
      isPureBW ? 255 : rgb[2],
      constrain(e.life * 235 * glow, 0, 255)
    );
    ellipse(e.x, e.y, e.size * e.life, e.size * e.life);
  }
}

function draw() {
  updateSimulation();

  const pal = getPal();
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawAtmosphericBackdrop(pal, glow);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  drawAmbientMotes(pal, glow);
  drawSmokePlumes(pal, glow);
  drawFlameJet(pal, glow);
  drawEmbers(pal, glow);

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-9-luminous-greek-fire-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained State-Isolated Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click / drag : Aim luminous jet arc",
    "Scroll wheel : Adjust pressure / speed",
    "Space        : Pause / resume",
    "S            : Toggle sweep (70°–20°)",
    "P            : Jet mode (Pulse/Stream/Burst)",
    "B            : Glow level (low/mid/high)",
    "C            : Cycle 7 palettes",
    "I            : Invert background",
    "R            : Reset defaults",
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
  } else if (key === "s" || key === "S") {
    AUTO_SWEEP = !AUTO_SWEEP;
    if (AUTO_SWEEP) syncSweepPhaseFromAngle();
  } else if (key === "p" || key === "P") {
    PRESET_INDEX = (PRESET_INDEX + 1) % JET_MODES.length;
    burstPhase = 0;
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    FLOW_SPEED = INIT_PARAMS.flowSpeed;
    GLOW_INDEX = INIT_PARAMS.glowIndex;
    PRESET_INDEX = INIT_PARAMS.presetIndex;
    AIM_ANGLE_DEG = INIT_PARAMS.aimAngleDeg;
    AUTO_SWEEP = INIT_PARAMS.autoSweep;
    IS_PAUSED = INIT_PARAMS.isPaused;
    PALETTE_INDEX = INIT_PARAMS.paletteIndex;
    INVERT_BG = INIT_PARAMS.invertBg;
    syncSweepPhaseFromAngle();
    clearParticles();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
