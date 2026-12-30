/**
 * Sketch 3-21: Solstice Light Corridor
 * Pure contemporary glowing abstract artwork inspired by Stonehenge solar
 * alignments. A live 2D ray-cast visibility polygon slices blazing volumetric
 * golden-ivory light straight between colossal matte-black monolith silhouettes,
 * illuminating swirling dust motes only inside the razor-sharp beam.
 *
 * Version: 2026.12.30.13.58.21
 */

// --- Global Parameters ---
const SEED = 20270321; // default: 20270321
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
const TECH_SUMMARY = "Stonehenge aligned colossal upright trilithon monoliths to channel the rising solstice sun through narrow stone corridors."; // default: concise tech summary

// Beam & monolith parameters
const GLOW_LEVELS = [0.68, 1.0, 1.42]; // default: [0.68, 1.0, 1.42]
let GLOW_INDEX = 1; // default: 1
const LAYOUT_COUNT = 3; // default: 3
let LAYOUT_INDEX = 0; // default: 0
let SWEEP_SPEED = 0.0048; // default: 0.0048
const DUST_COUNT = 360; // default: 360
const RAY_EPS = 0.00045; // default: 0.00045
const BEAM_RIM_WIDTH = 2.6; // default: 2.6
const EMITTER_Y_RATIO = 0.44; // default: 0.44
const EMITTER_ARC_X = 0.38; // default: 0.38
const EMITTER_ARC_Y = 0.22; // default: 0.22
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, coreA, coreB, glowAccent, highlight]
const PALETTES = [
  // 0: Solstice Gold & Obsidian
  ["#050507", "#FFD275", "#9C4D1E", "#FF934F", "#FFF5D6"],
  // 1: Arctic Dawn & Sapphire
  ["#04070E", "#8AE8FF", "#1E4B8F", "#FF9E7D", "#F0FAFF"],
  // 2: Emerald Equinox & Ivory
  ["#040807", "#8CFFC4", "#156054", "#F9D678", "#EFFFF6"],
  // 3: Crimson Eclipse & Champagne
  ["#090406", "#FFB38A", "#7A1F38", "#FF5C77", "#FFF0E6"],
  // 4: Astral Violet & Moonstone
  ["#06040D", "#D6B8FF", "#3F2B7A", "#6CE5FF", "#F5EEFF"],
  // 5: Grayscale
  ["#090909", "#DCDCDC", "#6B6B6B", "#B8B8B8", "#FFFFFF"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let sunPhase = 0.35;
let manualLight = false;
let emitterX = 0;
let emitterY = 0;
let monoliths = [];
let segments = [];
let dustMotes = [];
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

function buildMonoliths() {
  monoliths = [];
  segments = [];
  const w = width;
  const h = height;

  // Monoliths occupy substantial perimeter mass with razor-narrow solstice corridors
  let specs = [];
  if (LAYOUT_INDEX === 0) {
    specs = [
      { x: 0.0, y: 0.0, pw: 0.14, ph: 1.0 },
      { x: 0.18, y: 0.0, pw: 0.12, ph: 0.56 },
      { x: 0.18, y: 0.65, pw: 0.14, ph: 0.35 },
      { x: 0.38, y: 0.0, pw: 0.15, ph: 0.38 },
      { x: 0.37, y: 0.51, pw: 0.17, ph: 0.49 },
      { x: 0.61, y: 0.0, pw: 0.16, ph: 0.52 },
      { x: 0.62, y: 0.62, pw: 0.13, ph: 0.38 },
      { x: 0.84, y: 0.0, pw: 0.16, ph: 1.0 }
    ];
  } else if (LAYOUT_INDEX === 1) {
    specs = [
      { x: 0.0, y: 0.0, pw: 0.18, ph: 0.72 },
      { x: 0.0, y: 0.81, pw: 0.25, ph: 0.19 },
      { x: 0.24, y: 0.14, pw: 0.14, ph: 0.52 },
      { x: 0.44, y: 0.0, pw: 0.12, ph: 0.34 },
      { x: 0.42, y: 0.46, pw: 0.16, ph: 0.54 },
      { x: 0.64, y: 0.18, pw: 0.14, ph: 0.48 },
      { x: 0.83, y: 0.0, pw: 0.17, ph: 0.68 },
      { x: 0.76, y: 0.78, pw: 0.24, ph: 0.22 }
    ];
  } else {
    specs = [
      { x: 0.0, y: 0.0, pw: 0.12, ph: 1.0 },
      { x: 0.19, y: 0.0, pw: 0.11, ph: 0.30 },
      { x: 0.19, y: 0.41, pw: 0.13, ph: 0.59 },
      { x: 0.39, y: 0.12, pw: 0.10, ph: 0.62 },
      { x: 0.56, y: 0.0, pw: 0.14, ph: 0.44 },
      { x: 0.56, y: 0.56, pw: 0.16, ph: 0.44 },
      { x: 0.78, y: 0.0, pw: 0.22, ph: 0.32 },
      { x: 0.81, y: 0.44, pw: 0.19, ph: 0.56 }
    ];
  }

  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    const x1 = sp.x * w;
    const y1 = sp.y * h;
    const rw = sp.pw * w;
    const rh = sp.ph * h;
    const skew = (i % 2 === 0 ? 1 : -1) * min(w, h) * 0.008;
    const poly = [
      { x: x1, y: y1 },
      { x: x1 + rw + skew, y: y1 },
      { x: x1 + rw, y: y1 + rh },
      { x: x1 - skew * 0.5, y: y1 + rh }
    ];
    monoliths.push(poly);
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k];
      const b = poly[(k + 1) % poly.length];
      segments.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y });
    }
  }

  // Add outer frame bounds so rays terminate cleanly
  segments.push({ ax: 0, ay: 0, bx: w, by: 0 });
  segments.push({ ax: w, ay: 0, bx: w, by: h });
  segments.push({ ax: w, ay: h, bx: 0, by: h });
  segments.push({ ax: 0, ay: h, bx: 0, by: 0 });
}

function initDust() {
  dustMotes = [];
  for (let i = 0; i < DUST_COUNT; i++) {
    dustMotes.push({
      x: random(width),
      y: random(height),
      vx: random(-0.22, 0.26),
      vy: random(-0.35, -0.04),
      sz: random(1.1, 3.6),
      twinkleOff: random(TWO_PI),
      swayAmp: random(0.1, 0.4),
      tintSlot: random() < 0.35 ? 1 : 0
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

  buildMonoliths();
  initDust();
  emitterX = width * 0.5;
  emitterY = height * EMITTER_Y_RATIO;
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    buildMonoliths();
    initDust();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  buildMonoliths();
  initDust();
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
  manualLight = true;
  emitterX = constrain(mouseX, 4, width - 4);
  emitterY = constrain(mouseY, 4, height - 4);
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  manualLight = true;
  emitterX = constrain(mouseX, 4, width - 4);
  emitterY = constrain(mouseY, 4, height - 4);
}

function mouseReleased() {
  isDragging = false;
}

function rayIntersect(ox, oy, dx, dy, seg) {
  const sx = seg.bx - seg.ax;
  const sy = seg.by - seg.ay;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-8) return null;
  const qpx = seg.ax - ox;
  const qpy = seg.ay - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;
  if (t >= 0 && u >= -1e-6 && u <= 1 + 1e-6) {
    return { x: ox + t * dx, y: oy + t * dy, dist: t };
  }
  return null;
}

function computeVisibilityPolygon(ox, oy) {
  const angles = [];
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const ang = Math.atan2(s.ay - oy, s.ax - ox);
    angles.push(ang - RAY_EPS, ang, ang + RAY_EPS);
  }
  // Extra radial rays keep long diagonal fans clean
  const extra = 36;
  for (let j = 0; j < extra; j++) {
    angles.push(-PI + (j / extra) * TWO_PI);
  }

  const hits = [];
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let closest = null;
    for (let k = 0; k < segments.length; k++) {
      const hit = rayIntersect(ox, oy, dx, dy, segments[k]);
      if (hit && (!closest || hit.dist < closest.dist)) {
        closest = hit;
      }
    }
    if (closest) {
      hits.push({ x: closest.x, y: closest.y, angle: a });
    }
  }
  hits.sort(function (p1, p2) {
    return p1.angle - p2.angle;
  });
  return hits;
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = (yi > py) !== (yj > py) &&
      px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function drawVolumetricBeam(ox, oy, poly, pal, glow) {
  if (poly.length < 3) return;
  const ctx = drawingContext;
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const beamRad = max(width, height) * 0.92;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(poly[0].x, poly[0].y);
  for (let i = 1; i < poly.length; i++) {
    ctx.lineTo(poly[i].x, poly[i].y);
  }
  ctx.closePath();

  if (isPureBW) {
    ctx.fillStyle = INVERT_BG ? "rgba(0,0,0,0.9)" : "rgba(255,255,255,0.88)";
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const gMain = ctx.createRadialGradient(ox, oy, 2, ox, oy, beamRad);
  gMain.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(0.88 * glow, 0, 1) + ")");
  gMain.addColorStop(0.16, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + constrain(0.56 * glow, 0, 1) + ")");
  gMain.addColorStop(0.45, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + constrain(0.24 * glow, 0, 1) + ")");
  gMain.addColorStop(0.8, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + constrain(0.08 * glow, 0, 1) + ")");
  gMain.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gMain;
  ctx.fill();

  // Clip dust motes and diffraction shafts strictly to visibility polygon
  ctx.clip();

  // Subtle razor diffraction streaks radiating from solar source
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "lighter";
  for (let r = 0; r < 18; r++) {
    const ang = sunPhase * 0.4 + (r / 18) * TWO_PI;
    const len = beamRad * (0.55 + 0.35 * sin(r * 2.1 + sunPhase));
    const gx = ox + Math.cos(ang) * len;
    const gy = oy + Math.sin(ang) * len;
    const lg = ctx.createLinearGradient(ox, oy, gx, gy);
    lg.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + (0.14 * glow) + ")");
    lg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.strokeStyle = lg;
    ctx.lineWidth = BEAM_RIM_WIDTH * (0.8 + (r % 3) * 0.65);
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(gx, gy);
    ctx.stroke();
  }

  // Intense solar core bloom
  const gCore = ctx.createRadialGradient(ox, oy, 1, ox, oy, min(width, height) * 0.14);
  gCore.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(0.95 * glow, 0, 1) + ")");
  gCore.addColorStop(0.35, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + constrain(0.5 * glow, 0, 1) + ")");
  gCore.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gCore;
  ctx.beginPath();
  ctx.arc(ox, oy, min(width, height) * 0.14, 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}

function drawMonolithSilhouettes(pal, glow) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const rockCol = INVERT_BG
    ? [min(255, bgRgb[0]), min(255, bgRgb[1]), min(255, bgRgb[2])]
    : [max(0, bgRgb[0] - 2), max(0, bgRgb[1] - 2), max(0, bgRgb[2] - 2)];

  noStroke();
  for (let i = 0; i < monoliths.length; i++) {
    const poly = monoliths[i];
    fill(rockCol[0], rockCol[1], rockCol[2]);
    beginShape();
    for (let k = 0; k < poly.length; k++) {
      vertex(poly[k].x, poly[k].y);
    }
    endShape(CLOSE);

    // Subtle crisp grazing edge highlight on monoliths facing the light
    if (!isPureBW) {
      stroke(aRgb[0], aRgb[1], aRgb[2], constrain(28 * glow, 0, 90));
      strokeWeight(1);
      beginShape();
      for (let k = 0; k < poly.length; k++) {
        vertex(poly[k].x, poly[k].y);
      }
      endShape(CLOSE);
      noStroke();
    }
  }
}

function drawLitDustMotes(ox, oy, poly, pal, glow) {
  const aRgb = hexRgb(pal.a);
  const hiRgb = hexRgb(pal.hi);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const maxD = max(width, height) * 0.78;

  if (!isPureBW && !INVERT_BG) blendMode(ADD);
  noStroke();

  for (let i = 0; i < dustMotes.length; i++) {
    const m = dustMotes[i];
    if (!IS_PAUSED) {
      m.x += m.vx + Math.sin(frameCount * 0.015 + m.twinkleOff) * m.swayAmp;
      m.y += m.vy;
      if (m.y < -10) {
        m.y = height + 10;
        m.x = random(width);
      }
      if (m.x < -10) m.x = width + 10;
      if (m.x > width + 10) m.x = -10;
    }

    if (!pointInPoly(m.x, m.y, poly)) continue;

    const d = dist(m.x, m.y, ox, oy);
    const falloff = constrain(1 - d / maxD, 0.08, 1);
    const twinkle = 0.55 + 0.45 * Math.sin(frameCount * 0.09 + m.twinkleOff);
    const alphaVal = constrain(235 * falloff * twinkle * glow, 0, 255);
    const cRgb = m.tintSlot === 0 ? hiRgb : (d < maxD * 0.35 ? aRgb : accRgb);

    if (isPureBW) {
      fill(INVERT_BG ? 0 : 255, alphaVal);
      ellipse(m.x, m.y, m.sz, m.sz);
    } else {
      fill(cRgb[0], cRgb[1], cRgb[2], alphaVal * 0.25);
      ellipse(m.x, m.y, m.sz * 3.4, m.sz * 3.4);
      fill(hiRgb[0], hiRgb[1], hiRgb[2], alphaVal);
      ellipse(m.x, m.y, m.sz, m.sz);
    }
  }
  blendMode(BLEND);
}

function draw() {
  if (!IS_PAUSED) {
    sunPhase += SWEEP_SPEED;
  }
  if (!manualLight) {
    emitterX = width * 0.5 + Math.sin(sunPhase * 1.15) * width * EMITTER_ARC_X;
    emitterY = height * EMITTER_Y_RATIO + Math.cos(sunPhase * 0.7) * height * EMITTER_ARC_Y;
  }

  const pal = getPal();
  const bgRgb = hexRgb(pal.bg);
  const bRgb = hexRgb(pal.b);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);

  // Subtle deep atmospheric vignette glow
  if (!isPureBW) {
    const ctx = drawingContext;
    ctx.save();
    ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";
    const bgGrad = ctx.createRadialGradient(emitterX, emitterY, 10, emitterX, emitterY, max(width, height) * 0.8);
    bgGrad.addColorStop(0, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.28 * glow) + ")");
    bgGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  const visPoly = computeVisibilityPolygon(emitterX, emitterY);
  drawVolumetricBeam(emitterX, emitterY, visPoly, pal, glow);
  drawLitDustMotes(emitterX, emitterY, visPoly, pal, glow);
  drawMonolithSilhouettes(pal, glow);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-21-solstice-light-corridor-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click / Drag : Move solstice light beam",
    "G            : Cycle monolith corridors",
    "B            : Glow level (low/mid/high)",
    "C            : Cycle 7 palettes",
    "I            : Invert background",
    "Space        : Pause / resume sweep",
    "R            : Reset auto sweep & defaults",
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
  stroke(255, 210, 117, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(255, 210, 117);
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

  stroke(255, 210, 117, 75);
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
    LAYOUT_INDEX = (LAYOUT_INDEX + 1) % LAYOUT_COUNT;
    buildMonoliths();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    manualLight = false;
    LAYOUT_INDEX = 0;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    SWEEP_SPEED = 0.0048;
    buildMonoliths();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
