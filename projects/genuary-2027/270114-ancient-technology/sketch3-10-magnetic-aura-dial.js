/**
 * Sketch 3-10: Magnetic Aura Dial
 * Contemporary glowing abstract artwork inspired by the Chinese Luopan compass.
 * Concentric harmonic sweep-line arcs of vermilion and pale-gold light drift
 * softly off-axis around a poised plasma needle that bursts into damped
 * magnetic tremors, flinging tiny curved energy arcs outward into void space.
 *
 * Version: 2026.12.30.13.58.10
 */

// --- Global Parameters ---
const SEED = 20270310; // default: 20270310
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
const TECH_SUMMARY = "The Chinese Luopan paired a floating magnetic compass needle with concentric harmonic rings for geomantic alignment."; // default: Luopan summary

// Concentric ring & plasma needle parameters
const RING_OPTIONS = [5, 8, 12]; // default: 5, 8, 12 rings
let RING_INDEX = 1; // default: 1 (8 rings)
const OFF_AXIS_X = -0.05; // default: -0.05
const OFF_AXIS_Y = 0.03; // default: 0.03
const GLOW_LEVELS = [0.68, 1.0, 1.42]; // default: Subtle, Radiant, Supernova
let GLOW_INDEX = 1; // default: 1
let IS_PAUSED = false; // default: false
const TREMOR_INTERVAL = 135; // default: 135 frames between bursts
const MAX_FLING_ARCS = 28; // default: 28
const MOTE_COUNT = 58; // default: 58

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, vermilion, paleGold, auraAccent, hiCore]
const PALETTES = [
  // 0: Lacquer Void & Vermilion Gold
  ["#070405", "#FF4A3D", "#FFD27D", "#A62B3A", "#FFF4DE"],
  // 1: Obsidian Indigo & Electric Coral
  ["#05060E", "#FF6B8B", "#69E3FF", "#3F49B8", "#F0FAFF"],
  // 2: Deep Jade & Warm Amber
  ["#040A09", "#FF9A3C", "#42F5C8", "#186E68", "#EAFFF9"],
  // 3: Midnight Plum & Rose Gold
  ["#09050B", "#E86FA2", "#FFC470", "#5C2A6E", "#FFF1E6"],
  // 4: Void Slate & Glacier Cyan
  ["#040811", "#68B5FF", "#D9F0FF", "#2A4E82", "#FFFFFF"],
  // 5: Grayscale
  ["#0A0A0A", "#C8C8C8", "#EFEFEF", "#666666", "#FFFFFF"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let phase = 0;
let rings = [];
let flingArcs = [];
let motes = [];
let needleAngle = -0.92;
let targetAngle = -0.92;
let needleVel = 0;
let tremorEnergy = 0;
let tremorTick = 0;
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
    a: INVERT_BG ? raw[3] : raw[1],
    b: INVERT_BG ? raw[0] : raw[2],
    acc: INVERT_BG ? raw[1] : raw[3],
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

function buildRings() {
  rings = [];
  const count = RING_OPTIONS[RING_INDEX];
  for (let r = 0; r < count; r++) {
    const segCount = Math.floor(random(3, 8));
    const segments = [];
    let cursor = random(0, TWO_PI);
    const totalShare = segCount * 2;
    const weights = [];
    let wSum = 0;
    for (let s = 0; s < totalShare; s++) {
      const w = s % 2 === 0 ? random(0.9, 3.2) : random(0.28, 1.05);
      weights.push(w);
      wSum += w;
    }
    for (let s = 0; s < segCount; s++) {
      const span = (weights[s * 2] / wSum) * TWO_PI;
      const gap = (weights[s * 2 + 1] / wSum) * TWO_PI;
      segments.push({
        start: cursor,
        end: cursor + span
      });
      cursor += span + gap;
    }
    rings.push({
      normR: lerp(0.18, 0.94, r / Math.max(1, count - 1)),
      angle: random(TWO_PI),
      speed: random(0.0014, 0.0062) * (r % 2 === 0 ? 1 : -1),
      tiltX: random(-4, 4),
      tiltY: random(-4, 4),
      tintMix: r / Math.max(1, count - 1),
      segments: segments
    });
  }
}

function initMotes() {
  motes = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    motes.push({
      rNorm: random(0.12, 1.15),
      ang: random(TWO_PI),
      speed: random(0.001, 0.004) * (random() < 0.5 ? 1 : -1),
      size: random(1.0, 3.0),
      phaseOff: random(TWO_PI),
      slot: random() < 0.5 ? 0 : 1
    });
  }
}

function triggerTremorBurst() {
  tremorEnergy = 1.0;
  needleVel += random(-0.34, 0.34) || 0.22;
  const burstCount = Math.floor(random(3, 6));
  for (let i = 0; i < burstCount; i++) {
    if (flingArcs.length >= MAX_FLING_ARCS) flingArcs.shift();
    flingArcs.push({
      r: random(0.08, 0.22),
      vr: random(0.009, 0.022),
      angle: needleAngle + (random() < 0.5 ? 0 : PI) + random(-0.55, 0.55),
      spin: random(-0.02, 0.02),
      span: random(0.32, 0.95),
      life: 1.0,
      decay: random(0.012, 0.024)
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
  buildRings();
  initMotes();
  triggerTremorBurst();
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
  const cx = width * (0.5 + OFF_AXIS_X);
  const cy = height * (0.5 + OFF_AXIS_Y);
  targetAngle = atan2(mouseY - cy, mouseX - cx);
  triggerTremorBurst();
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  const cx = width * (0.5 + OFF_AXIS_X);
  const cy = height * (0.5 + OFF_AXIS_Y);
  targetAngle = atan2(mouseY - cy, mouseX - cx);
}

function mouseReleased() {
  isDragging = false;
}

function drawBackdrop(pal, glow, cx, cy, maxR) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  const ctx = drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 1.18);
  g.addColorStop(0, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + constrain((0.2 + 0.14 * tremorEnergy) * glow, 0, 0.55) + ")");
  g.addColorStop(0.42, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + constrain(0.14 * glow, 0, 0.35) + ")");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function draw() {
  if (!IS_PAUSED) {
    phase += 0.032;
    tremorTick++;
    if (tremorTick >= TREMOR_INTERVAL) {
      tremorTick = 0;
      triggerTremorBurst();
    }
    // Damped magnetic spring physics for plasma needle
    let diff = targetAngle - needleAngle;
    while (diff > PI) diff -= TWO_PI;
    while (diff < -PI) diff += TWO_PI;
    needleVel += diff * 0.075;
    needleVel *= 0.89;
    needleAngle += needleVel;
    tremorEnergy = max(0, tremorEnergy - 0.014);
  }

  const pal = getPal();
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  const cx = width * (0.5 + OFF_AXIS_X);
  const cy = height * (0.5 + OFF_AXIS_Y);
  const maxR = min(width, height) * 0.44;

  drawBackdrop(pal, glow, cx, cy, maxR);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  const ctx = drawingContext;

  // Silent ambient drifting motes
  noStroke();
  for (let m = 0; m < motes.length; m++) {
    const mt = motes[m];
    if (!IS_PAUSED) mt.ang += mt.speed;
    const mx = cx + cos(mt.ang) * maxR * mt.rNorm;
    const my = cy + sin(mt.ang) * maxR * mt.rNorm;
    const tw = 0.35 + 0.65 * sin(phase * 1.1 + mt.phaseOff);
    const rgb = isPureBW ? [255, 255, 255] : (mt.slot === 0 ? aRgb : bRgb);
    fill(rgb[0], rgb[1], rgb[2], constrain(tw * 95 * glow, 0, 210));
    ellipse(mx, my, mt.size, mt.size);
  }

  // Concentric whisper-thin harmonic sweep-line filaments
  noFill();
  for (let r = 0; r < rings.length; r++) {
    const rg = rings[r];
    if (!IS_PAUSED) rg.angle += rg.speed;
    const rad = maxR * rg.normR;
    const rx = cx + rg.tiltX * sin(phase * 0.35 + r);
    const ry = cy + rg.tiltY * cos(phase * 0.3 + r);
    const col = isPureBW ? [255, 255, 255] : mixRgb(aRgb, bRgb, rg.tintMix);
    const shimmer = 0.78 + 0.22 * sin(phase * 0.9 - r * 0.65);

    for (let s = 0; s < rg.segments.length; s++) {
      const seg = rg.segments[s];
      const st = seg.start + rg.angle;
      const en = seg.end + rg.angle;

      if (!isPureBW) {
        stroke(col[0], col[1], col[2], constrain((42 + 45 * tremorEnergy) * shimmer * glow, 0, 145));
        strokeWeight(5.0);
        arc(rx, ry, rad * 2, rad * 2, st, en);
      }

      const hiMix = isPureBW ? [255, 255, 255] : mixRgb(col, hiRgb, 0.35 + 0.3 * tremorEnergy);
      stroke(hiMix[0], hiMix[1], hiMix[2], constrain((isPureBW ? 210 : 175) * shimmer * glow, 0, 255));
      strokeWeight(1.25);
      arc(rx, ry, rad * 2, rad * 2, st, en);
    }
  }

  // Curved energy arcs flung outward during magnetic tremor bursts
  for (let f = flingArcs.length - 1; f >= 0; f--) {
    const fa = flingArcs[f];
    if (!IS_PAUSED) {
      fa.r += fa.vr;
      fa.angle += fa.spin;
      fa.life -= fa.decay;
    }
    if (fa.life <= 0) {
      flingArcs.splice(f, 1);
      continue;
    }
    const rad = maxR * fa.r;
    const fCol = isPureBW ? [255, 255, 255] : mixRgb(aRgb, hiRgb, fa.life);
    stroke(fCol[0], fCol[1], fCol[2], constrain(fa.life * 200 * glow, 0, 255));
    strokeWeight(1.8 * fa.life + 0.7);
    arc(cx, cy, rad * 2, rad * 2, fa.angle - fa.span * 0.5, fa.angle + fa.span * 0.5);
  }

  // Suspended luminous plasma compass needle at the core
  const needleLen = maxR * 0.48;
  const tailLen = maxR * 0.24;
  const tipX = cx + cos(needleAngle) * needleLen;
  const tipY = cy + sin(needleAngle) * needleLen;
  const tailX = cx - cos(needleAngle) * tailLen;
  const tailY = cy - sin(needleAngle) * tailLen;

  if (!isPureBW) {
    // Broad halo
    stroke(aRgb[0], aRgb[1], aRgb[2], constrain((85 + 75 * tremorEnergy) * glow, 0, 210));
    strokeWeight(11.0);
    line(tailX, tailY, tipX, tipY);

    stroke(bRgb[0], bRgb[1], bRgb[2], constrain(145 * glow, 0, 240));
    strokeWeight(4.2);
    line(tailX, tailY, tipX, tipY);
  }
  stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain(250 * glow, 0, 255));
  strokeWeight(1.9);
  line(tailX, tailY, tipX, tipY);

  // Core plasma bloom orb
  if (isPureBW) {
    noStroke();
    fill(255, 255, 255);
    ellipse(cx, cy, 8, 8);
    ellipse(tipX, tipY, 5, 5);
  } else {
    const cr = 26 + tremorEnergy * 24;
    const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
    cg.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(0.9 * glow, 0, 1) + ")");
    cg.addColorStop(0.32, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + constrain(0.45 * glow, 0, 0.85) + ")");
    cg.addColorStop(0.68, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + constrain(0.18 * glow, 0, 0.45) + ")");
    cg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, TWO_PI);
    ctx.fill();

    // Glowing tip flare
    const tr = 14 + tremorEnergy * 16;
    const tg = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, tr);
    tg.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(0.85 * glow, 0, 1) + ")");
    tg.addColorStop(0.4, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + constrain(0.38 * glow, 0, 0.7) + ")");
    tg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(tipX, tipY, tr, 0, TWO_PI);
    ctx.fill();
  }

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-10-magnetic-aura-dial-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click / drag    : Align needle & trigger tremor",
    "G               : Ring density (5/8/12)",
    "Space           : Pause / resume",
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
  } else if (key === "g" || key === "G") {
    RING_INDEX = (RING_INDEX + 1) % RING_OPTIONS.length;
    buildRings();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    RING_INDEX = 1;
    targetAngle = -0.92;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    buildRings();
    triggerTremorBurst();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
