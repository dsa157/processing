/**
 * Sketch 2-6: Luminous South-Pointing Chariot (Abstract)
 * Contemporary glowing abstract artwork inspired by China's south-pointing
 * chariot differential gear. Zero diagrams, labels, or gear insets — twin
 * additive wheel-track ribbons wind across dark atmospheric space, flaring
 * molten bright on sharp turns and shedding sparks, while a single blazing
 * light needle remains locked dead south regardless of heading.
 *
 * Version: 2026.12.30.14.30.00
 */

// --- Global Parameters ---
const SEED = 20270206; // default: 20270206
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
const TECH_SUMMARY = "China's south-pointing chariot used differential gearing to keep a carved figure aimed south regardless of turns."; // brief explanation shown in help menu

// Luminous sculpture & motion parameters
let FLOW_SPEED = 1.0; // default: 1.0
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: Subtle, Radiant, Supernova
let GLOW_INDEX = 1; // default: 1 (Radiant)
const PATH_MODES = ["WANDER", "FIGURE-8", "ORBITAL"]; // default: 3 path modes
let PRESET_INDEX = 0; // default: 0 (WANDER)
let IS_PAUSED = false; // default: false (toggle with Space)
const TRACK_MAX_POINTS = 260; // default: 260
const AXLE_HALF_WIDTH = 22; // default: 22
const MOTE_COUNT = 88; // default: 88
const MAX_SPARKS = 120; // default: 120

// Snapshot initial values so reset (R) restores configured edits
const INIT_PARAMS = {
  flowSpeed: FLOW_SPEED,
  glowIndex: GLOW_INDEX,
  presetIndex: PRESET_INDEX,
  isPaused: IS_PAUSED,
  paletteIndex: PALETTE_INDEX,
  invertBg: INVERT_BG
};

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, coreA, coreB, glowAccent, highlight]
const PALETTES = [
  // 0: Abyssal Cyan & Vermilion Gold
  ["#05080F", "#38F2E6", "#1C5FA8", "#FF5E45", "#FFF0D6"],
  // 1: Velvet Indigo & Liquid Amber
  ["#070510", "#FFBC42", "#6F3BC4", "#4CE8FF", "#FFF4D9"],
  // 2: Deep Jade & Neon Coral
  ["#040A09", "#52FFB8", "#187A72", "#FF6B6B", "#E6FFF4"],
  // 3: Obsidian Plum & Electric Rose
  ["#09040A", "#FF5C9A", "#5C2A8A", "#FFD166", "#FFE8F0"],
  // 4: Midnight Slate & Glacier Silver
  ["#050810", "#76C7FF", "#2F509E", "#A8FFEF", "#F0FAFF"],
  // 5: Grayscale
  ["#0A0A0A", "#E4E4E4", "#6E6E6E", "#FFFFFF", "#F6F6F6"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let cxPos = 0;
let cyPos = 0;
let heading = -Math.PI * 0.5;
let prevHeading = -Math.PI * 0.5;
let diffAngle = 0;
let targetPt = null;
let leftTrack = [];
let rightTrack = [];
let motes = [];
let sparks = [];
let pathPhase = 0;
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

function initMotes() {
  motes = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    motes.push({
      xNorm: random(0.02, 0.98),
      yNorm: random(0.02, 0.98),
      driftX: random(-0.0003, 0.0003),
      driftY: random(0.0002, 0.0008),
      size: random(1.0, 3.4),
      phaseOff: random(TWO_PI),
      tintSlot: random() < 0.35 ? 1 : 0
    });
  }
}

function resetChariot() {
  cxPos = width * 0.5;
  cyPos = height * 0.5;
  heading = 0;
  prevHeading = 0;
  diffAngle = 0;
  pathPhase = 0;
  targetPt = null;
  leftTrack = [];
  rightTrack = [];
  sparks = [];
}

function spawnSparks(sx, sy, count, biasAngle, spread, isAccent) {
  for (let i = 0; i < count; i++) {
    if (sparks.length >= MAX_SPARKS) sparks.shift();
    const ang = biasAngle + random(-spread, spread);
    const spd = random(0.9, 3.6);
    sparks.push({
      x: sx,
      y: sy,
      vx: cos(ang) * spd,
      vy: sin(ang) * spd,
      life: 1.0,
      decay: random(0.022, 0.05),
      size: random(1.6, 4.2),
      accent: isAccent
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
  resetChariot();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    resetChariot();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  resetChariot();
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
  targetPt = { x: mouseX, y: mouseY };
  spawnSparks(mouseX, mouseY, 10, HALF_PI, PI, true);
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  targetPt = { x: mouseX, y: mouseY };
}

function mouseReleased() {
  isDragging = false;
}

function mouseWheel(event) {
  if (!isOnCanvas(event)) return;
  FLOW_SPEED = constrain(FLOW_SPEED - event.delta * 0.0014, 0.2, 2.6);
  return false;
}

function wrapAngleDiff(a, b) {
  let d = a - b;
  while (d > PI) d -= TWO_PI;
  while (d < -PI) d += TWO_PI;
  return d;
}

function updateSimulation() {
  if (IS_PAUSED) return;

  pathPhase += 0.015 * FLOW_SPEED;
  prevHeading = heading;

  const minDim = min(width, height);
  let goalX = width * 0.5;
  let goalY = height * 0.5;

  if (targetPt) {
    goalX = targetPt.x;
    goalY = targetPt.y;
    if (!isDragging && dist(cxPos, cyPos, goalX, goalY) < 28) {
      targetPt = null;
    }
  } else if (PRESET_INDEX === 0) {
    // Graceful wandering organic loop
    const nAng = noise(pathPhase * 0.34, 1.7) * TWO_PI * 2.2;
    goalX = width * 0.5 + cos(nAng) * width * 0.34;
    goalY = height * 0.5 + sin(nAng * 0.87 + 0.6) * height * 0.34;
  } else if (PRESET_INDEX === 1) {
    // Luminous figure-8 lemniscate
    goalX = width * 0.5 + sin(pathPhase * 1.05) * width * 0.34;
    goalY = height * 0.5 + sin(pathPhase * 2.1) * height * 0.27;
  } else {
    // Sweeping orbital spiral
    const rOrb = minDim * (0.28 + 0.1 * sin(pathPhase * 0.8));
    goalX = width * 0.5 + cos(pathPhase * 1.35) * rOrb;
    goalY = height * 0.5 + sin(pathPhase * 1.35) * rOrb;
  }

  const desired = atan2(goalY - cyPos, goalX - cxPos);
  const delta = wrapAngleDiff(desired, heading);
  heading += delta * constrain(0.08 * FLOW_SPEED, 0.02, 0.24);

  const stepSpeed = 2.6 * FLOW_SPEED;
  cxPos = constrain(cxPos + cos(heading) * stepSpeed, PADDING, width - PADDING);
  cyPos = constrain(cyPos + sin(heading) * stepSpeed, PADDING, height - PADDING);

  // Real differential gear compensation rate = turning rate
  const turnRate = wrapAngleDiff(heading, prevHeading);
  diffAngle -= turnRate * 2.0;

  const nx = -sin(heading);
  const ny = cos(heading);
  const lx = cxPos + nx * AXLE_HALF_WIDTH;
  const ly = cyPos + ny * AXLE_HALF_WIDTH;
  const rx = cxPos - nx * AXLE_HALF_WIDTH;
  const ry = cyPos - ny * AXLE_HALF_WIDTH;
  const intensity = constrain(abs(turnRate) * 14.0, 0, 1);

  leftTrack.push({ x: lx, y: ly, turn: intensity });
  rightTrack.push({ x: rx, y: ry, turn: intensity });
  if (leftTrack.length > TRACK_MAX_POINTS) leftTrack.shift();
  if (rightTrack.length > TRACK_MAX_POINTS) rightTrack.shift();

  // Shed molten sparks on sharper turns
  if (intensity > 0.35 && frameCount % 2 === 0) {
    spawnSparks(cxPos, cyPos, 2, heading + PI, 0.9, true);
  }
  // Subtle southward ember trail drifting off the south-locked pointer tip
  if (frameCount % 6 === 0) {
    spawnSparks(cxPos, cyPos + 46, 1, HALF_PI, 0.25, true);
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.x += sp.vx * FLOW_SPEED;
    sp.y += sp.vy * FLOW_SPEED;
    sp.vx *= 0.95;
    sp.vy *= 0.95;
    sp.life -= sp.decay * FLOW_SPEED;
    if (sp.life <= 0) sparks.splice(i, 1);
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

  const ctx = drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const g1 = ctx.createRadialGradient(
    cxPos,
    cyPos,
    8,
    cxPos,
    cyPos,
    max(width, height) * 0.56
  );
  g1.addColorStop(0, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.28 * glow) + ")");
  g1.addColorStop(0.5, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.08 * glow) + ")");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  // Subtle southern horizon glow anchor reinforcing the invariant direction
  const g2 = ctx.createRadialGradient(
    width * 0.5,
    height * 0.92,
    8,
    width * 0.5,
    height * 0.92,
    max(width, height) * 0.42
  );
  g2.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.14 * glow) + ")");
  g2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g2;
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
    const x = (((mt.xNorm + pathPhase * mt.driftX * 30) % 1) + 1) % 1 * width;
    const y = (((mt.yNorm + pathPhase * mt.driftY * 30) % 1) + 1) % 1 * height;
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * sin(frameCount * 0.05 + mt.phaseOff));
    const rgb = mt.tintSlot === 0 ? aRgb : accRgb;
    fill(
      isPureBW ? 255 : rgb[0],
      isPureBW ? 255 : rgb[1],
      isPureBW ? 255 : rgb[2],
      constrain(tw * 115 * glow, 0, 255)
    );
    ellipse(x, y, mt.size, mt.size);
  }
}

function drawRibbonTrack(track, pal, glow) {
  if (track.length < 2) return;
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noFill();
  for (let i = 1; i < track.length; i++) {
    const p1 = track[i - 1];
    const p2 = track[i];
    const fade = pow(i / track.length, 1.35);
    const turn = p2.turn;

    if (isPureBW) {
      stroke(255, 255, 255, fade * 235);
      strokeWeight(0.8 + fade * 1.8 + turn * 1.2);
      line(p1.x, p1.y, p2.x, p2.y);
      continue;
    }

    const base = mixRgb(bRgb, aRgb, fade);
    const lit = mixRgb(base, accRgb, turn * 0.9);

    // Wide bloom halo
    stroke(lit[0], lit[1], lit[2], constrain(fade * (26 + turn * 55) * glow, 0, 255));
    strokeWeight(8.5 + turn * 5.0);
    line(p1.x, p1.y, p2.x, p2.y);

    // Hot mid & core filament
    const coreCol = mixRgb(lit, hiRgb, turn * 0.5 + fade * 0.25);
    stroke(coreCol[0], coreCol[1], coreCol[2], constrain(fade * (145 + turn * 95) * glow, 0, 255));
    strokeWeight(1.1 + fade * 1.4 + turn * 0.9);
    line(p1.x, p1.y, p2.x, p2.y);
  }
}

function drawLuminousChariot(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  // Target waypoint ripple if active
  if (targetPt) {
    noFill();
    const pr = 12 + 8 * sin(frameCount * 0.14);
    stroke(isPureBW ? 255 : accRgb[0], isPureBW ? 255 : accRgb[1], isPureBW ? 255 : accRgb[2], constrain(165 * glow, 0, 255));
    strokeWeight(1.2);
    ellipse(targetPt.x, targetPt.y, pr * 2, pr * 2);
  }

  push();
  translate(cxPos, cyPos);

  // Subtle counter-rotating differential energy ring inside chariot body
  push();
  rotate(diffAngle);
  noFill();
  stroke(isPureBW ? 255 : aRgb[0], isPureBW ? 255 : aRgb[1], isPureBW ? 255 : aRgb[2], constrain(145 * glow, 0, 255));
  strokeWeight(1.4);
  for (let k = 0; k < 4; k++) {
    const a0 = k * HALF_PI + 0.18;
    const a1 = a0 + HALF_PI - 0.36;
    arc(0, 0, 34, 34, a0, a1);
  }
  pop();

  // Oriented glowing axle & twin wheel light bars
  push();
  rotate(heading);
  if (!isPureBW) {
    stroke(bRgb[0], bRgb[1], bRgb[2], constrain(80 * glow, 0, 255));
    strokeWeight(9.0);
    line(0, -AXLE_HALF_WIDTH, 0, AXLE_HALF_WIDTH);
  }
  stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain(215 * glow, 0, 255));
  strokeWeight(2.0);
  line(0, -AXLE_HALF_WIDTH, 0, AXLE_HALF_WIDTH);

  // Left & right glowing wheels
  const wheelW = 24;
  const wheelH = 5.5;
  noStroke();
  fill(isPureBW ? 255 : aRgb[0], isPureBW ? 255 : aRgb[1], isPureBW ? 255 : aRgb[2], constrain(220 * glow, 0, 255));
  rect(-wheelW * 0.5, -AXLE_HALF_WIDTH - wheelH * 0.5, wheelW, wheelH, 2);
  rect(-wheelW * 0.5, AXLE_HALF_WIDTH - wheelH * 0.5, wheelW, wheelH, 2);
  pop();

  // INVARIANT SOUTH-LOCKED GLOWING NEEDLE (always dead south = +Y)
  if (!isPureBW) {
    const ctx = drawingContext;
    // Soft southward beam cone
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 96);
    bgGrad.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.48 * glow) + ")");
    bgGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.lineTo(22, 96);
    ctx.lineTo(-22, 96);
    ctx.closePath();
    ctx.fill();

    // Central core bloom orb
    const og = ctx.createRadialGradient(0, 0, 0, 0, 0, 28);
    og.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + (0.95 * glow) + ")");
    og.addColorStop(0.32, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.52 * glow) + ")");
    og.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, TWO_PI);
    ctx.fill();
  }

  // 3-pass blazing southward needle shaft & arrowhead
  const passes = isPureBW
    ? [{ rgb: [255, 255, 255], w: 2.6, a: 255 }]
    : [
        { rgb: accRgb, w: 10.5, a: 46 * glow },
        { rgb: accRgb, w: 4.2, a: 165 * glow },
        { rgb: hiRgb, w: 1.8, a: 245 * glow }
      ];
  for (let p = 0; p < passes.length; p++) {
    const ps = passes[p];
    stroke(ps.rgb[0], ps.rgb[1], ps.rgb[2], constrain(ps.a, 0, 255));
    strokeWeight(ps.w);
    line(0, -14, 0, 46);
    line(-9, 34, 0, 48);
    line(9, 34, 0, 48);
  }

  pop();
}

function drawSparks(pal, glow) {
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noStroke();
  for (let i = 0; i < sparks.length; i++) {
    const sp = sparks[i];
    const rgb = sp.accent ? accRgb : hiRgb;
    fill(
      isPureBW ? 255 : rgb[0],
      isPureBW ? 255 : rgb[1],
      isPureBW ? 255 : rgb[2],
      constrain(sp.life * 225 * glow, 0, 255)
    );
    ellipse(sp.x, sp.y, sp.size * sp.life, sp.size * sp.life);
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
  drawRibbonTrack(leftTrack, pal, glow);
  drawRibbonTrack(rightTrack, pal, glow);
  drawLuminousChariot(pal, glow);
  drawSparks(pal, glow);

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-6-luminous-chariot-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained State-Isolated Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click / drag : Steer chariot toward cursor",
    "Scroll wheel : Adjust travel speed",
    "Space        : Pause / resume",
    "P            : Path (Wander/Fig-8/Orbit)",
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
  } else if (key === "p" || key === "P") {
    PRESET_INDEX = (PRESET_INDEX + 1) % PATH_MODES.length;
    targetPt = null;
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
    IS_PAUSED = INIT_PARAMS.isPaused;
    PALETTE_INDEX = INIT_PARAMS.paletteIndex;
    INVERT_BG = INIT_PARAMS.invertBg;
    resetChariot();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
