/**
 * Sketch 3-7: Inverted Fire Arcs
 * Contemporary glowing abstract artwork inspired by Roman aqueduct catenary
 * arches. Stacked pure thrust curves float as molten terracotta and pale-gold
 * additive light ribbons over deep shadow smoke, periodically fracturing at
 * individual keystones into cascading ember particles.
 *
 * Version: 2026.12.30.13.58.07
 */

// --- Global Parameters ---
const SEED = 20270307; // default: 20270307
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
const TECH_SUMMARY = "Roman aqueducts channeled water over valleys using stacked inverted catenary arches that carried pure compressive thrust."; // default: aqueduct summary

// Catenary tier & ember parameters
const TIER_OPTIONS = [2, 3, 4]; // default: 2, 3, 4 tiers
let TIER_INDEX = 1; // default: 1 (3 tiers)
let ARCH_SAG = 1.0; // default: 1.0
let EMBER_RATE = 1.0; // default: 1.0
const GLOW_LEVELS = [0.68, 1.0, 1.42]; // default: Subtle, Radiant, Supernova
let GLOW_INDEX = 1; // default: 1
let IS_PAUSED = false; // default: false
const CURVE_SAMPLES = 44; // default: 44
const MAX_EMBERS = 220; // default: 220
const SMOKE_PUFFS = 28; // default: 28
const FRACTURE_CHANCE = 0.045; // default: 0.045

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, terracotta, paleGold, smokeAccent, hiCore]
const PALETTES = [
  // 0: Volcanic Dusk & Molten Terracotta
  ["#080506", "#E86A3E", "#FFD07B", "#6B2A36", "#FFF2D6"],
  // 1: Obsidian Amber & Crimson Ember
  ["#070405", "#FF4E50", "#F9D423", "#5E1F3F", "#FFF6CC"],
  // 2: Nocturne Bronze & Electric Cyan
  ["#04070D", "#D98A4E", "#4EE8E0", "#1E4B6E", "#E6FFFD"],
  // 3: Charcoal Rose & Liquid Copper
  ["#090508", "#F2798F", "#FFB86C", "#59284C", "#FFE8EE"],
  // 4: Midnight Slate & Glacier Gold
  ["#05070E", "#8FB4FF", "#F2CA6B", "#263963", "#F0F6FF"],
  // 5: Grayscale
  ["#0A0A0A", "#B8B8B8", "#E8E8E8", "#555555", "#FFFFFF"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let phase = 0;
let archDefs = [];
let embers = [];
let smokeMotes = [];
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragStartSag = 1.0;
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

function coshVal(v) {
  return (Math.exp(v) + Math.exp(-v)) * 0.5;
}

function buildArches() {
  archDefs = [];
  const tiers = TIER_OPTIONS[TIER_INDEX];
  const horizonTop = height * 0.28;
  const horizonSpan = height * 0.44;
  const tierH = horizonSpan / tiers;

  for (let t = 0; t < tiers; t++) {
    const count = 4 + t * 2;
    const spanW = (width + width * 0.08) / count;
    const startX = -width * 0.04;
    const baseY = horizonTop + (t + 1) * tierH;
    const archHeight = tierH * (0.76 + 0.08 * sin(t * 1.4));

    for (let i = 0; i < count; i++) {
      archDefs.push({
        tier: t,
        tiers: tiers,
        x0: startX + i * spanW,
        x1: startX + (i + 1) * spanW,
        baseY: baseY,
        archH: archHeight,
        flare: 0,
        flickerOff: random(TWO_PI),
        fractureFlash: 0
      });
    }
  }
}

function initSmoke() {
  smokeMotes = [];
  for (let i = 0; i < SMOKE_PUFFS; i++) {
    smokeMotes.push({
      x: random(0, width),
      y: random(height * 0.22, height * 0.9),
      r: random(min(width, height) * 0.08, min(width, height) * 0.24),
      vx: random(-0.22, 0.22),
      phaseOff: random(TWO_PI)
    });
  }
}

function spawnEmberBurst(x, y, count) {
  for (let i = 0; i < count; i++) {
    if (embers.length >= MAX_EMBERS) embers.shift();
    embers.push({
      x: x + random(-14, 14),
      y: y + random(-5, 5),
      vx: random(-0.85, 0.85),
      vy: random(0.45, 2.15),
      life: 1.0,
      decay: random(0.008, 0.022),
      size: random(1.8, 4.8),
      seed: random(1000),
      warmth: random(0, 1)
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

  buildArches();
  initSmoke();
  for (let k = 0; k < 28; k++) {
    const a = archDefs[Math.floor(random(archDefs.length))];
    spawnEmberBurst((a.x0 + a.x1) * 0.5, a.baseY - a.archH, 2);
  }
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    buildArches();
    initSmoke();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  buildArches();
  initSmoke();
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
  dragStartSag = ARCH_SAG;

  // Fracture nearest keystone into an incandescent ember cascade
  let best = null;
  let bestDist = 1e9;
  for (let i = 0; i < archDefs.length; i++) {
    const a = archDefs[i];
    const kx = (a.x0 + a.x1) * 0.5;
    const ky = a.baseY - a.archH * ARCH_SAG;
    const d = dist(mouseX, mouseY, kx, ky);
    if (d < bestDist) {
      bestDist = d;
      best = a;
    }
  }
  if (best) {
    best.fractureFlash = 1.0;
    spawnEmberBurst((best.x0 + best.x1) * 0.5, best.baseY - best.archH * ARCH_SAG, 20);
  }
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  const dy = dragStartY - mouseY;
  ARCH_SAG = constrain(dragStartSag + dy * 0.004, 0.55, 1.45);
}

function mouseReleased() {
  isDragging = false;
}

function drawBackdrop(pal, glow) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  const ctx = drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const hy = height * 0.52;
  const hg = ctx.createRadialGradient(width * 0.5, hy, 20, width * 0.5, hy, max(width, height) * 0.62);
  hg.addColorStop(0, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.22 * glow) + ")");
  hg.addColorStop(0.45, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.14 * glow) + ")");
  hg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, width, height);

  // Drifting shadow smoke halos framing the floating fire band
  for (let i = 0; i < smokeMotes.length; i++) {
    const s = smokeMotes[i];
    if (!IS_PAUSED) {
      s.x += s.vx;
      if (s.x < -s.r) s.x = width + s.r;
      if (s.x > width + s.r) s.x = -s.r;
    }
    const pulse = 0.7 + 0.3 * sin(phase * 0.4 + s.phaseOff);
    const sg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
    sg.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.045 * pulse * glow) + ")");
    sg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

function drawCatenaryPass(a, sagScale, rgb, weight, alphaVal) {
  const halfSpan = (a.x1 - a.x0) * 0.5;
  const midX = (a.x0 + a.x1) * 0.5;
  const shapeFactor = 1.68;
  const normMax = coshVal(shapeFactor) - 1;
  const heightUse = a.archH * sagScale;

  stroke(rgb[0], rgb[1], rgb[2], alphaVal);
  strokeWeight(weight);
  noFill();
  beginShape();
  for (let i = 0; i <= CURVE_SAMPLES; i++) {
    const u = (i / CURVE_SAMPLES) * 2 - 1;
    const xx = midX + u * halfSpan;
    const cat = (coshVal(u * shapeFactor) - 1) / normMax;
    const yy = a.baseY - heightUse * (1 - cat);
    vertex(xx, yy);
  }
  endShape();
}

function draw() {
  if (!IS_PAUSED) {
    phase += 0.035;
    if (random() < FRACTURE_CHANCE * EMBER_RATE && archDefs.length > 0) {
      const target = archDefs[Math.floor(random(archDefs.length))];
      target.fractureFlash = 1.0;
      spawnEmberBurst(
        (target.x0 + target.x1) * 0.5,
        target.baseY - target.archH * ARCH_SAG,
        Math.floor(random(5, 13))
      );
    }
  }

  const pal = getPal();
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawBackdrop(pal, glow);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  const ctx = drawingContext;

  // Stacked glowing horizon conduit lines separating tiers
  const seenY = {};
  for (let i = 0; i < archDefs.length; i++) {
    const a = archDefs[i];
    const yKey = Math.round(a.baseY - a.archH * ARCH_SAG);
    if (seenY[yKey]) continue;
    seenY[yKey] = true;
    const topRatio = 1 - a.tier / Math.max(1, a.tiers);
    const col = isPureBW ? [255, 255, 255] : mixRgb(aRgb, bRgb, topRatio);
    stroke(col[0], col[1], col[2], constrain(28 * glow, 0, 255));
    strokeWeight(4.5);
    line(0, yKey, width, yKey);
    stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain(65 * glow, 0, 255));
    strokeWeight(0.9);
    line(0, yKey, width, yKey);
  }

  // Draw inverted catenary arches in multi-pass additive bloom
  for (let i = 0; i < archDefs.length; i++) {
    const a = archDefs[i];
    if (!IS_PAUSED) a.fractureFlash = max(0, a.fractureFlash - 0.028);

    const breathe = 0.9 + 0.1 * sin(phase * 0.9 + a.flickerOff);
    const depthFade = 0.55 + 0.45 * (1 - a.tier / Math.max(1, a.tiers));
    const energy = (depthFade * breathe + a.fractureFlash * 0.9) * glow;
    const archCol = isPureBW ? [255, 255, 255] : mixRgb(aRgb, bRgb, 1 - a.tier / Math.max(1, a.tiers));

    if (isPureBW) {
      drawCatenaryPass(a, ARCH_SAG, [255, 255, 255], 1.6 + a.fractureFlash * 1.4, 215);
      continue;
    }

    drawCatenaryPass(a, ARCH_SAG, accRgb, 13.0, constrain(28 * energy, 0, 120));
    drawCatenaryPass(a, ARCH_SAG, archCol, 5.2, constrain(82 * energy, 0, 185));
    drawCatenaryPass(a, ARCH_SAG, hiRgb, 1.5, constrain(195 * energy, 0, 255));

    // Luminous keystone bloom hovering at apex
    const kx = (a.x0 + a.x1) * 0.5;
    const ky = a.baseY - a.archH * ARCH_SAG;
    const kr = 14 + a.fractureFlash * 32;
    const kg = ctx.createRadialGradient(kx, ky, 0, kx, ky, kr);
    kg.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain((0.36 + 0.55 * a.fractureFlash) * glow, 0, 0.95) + ")");
    kg.addColorStop(0.42, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + constrain((0.18 + 0.35 * a.fractureFlash) * glow, 0, 0.65) + ")");
    kg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.arc(kx, ky, kr, 0, TWO_PI);
    ctx.fill();
  }

  // Cascading ember particles drifting downward from fractured keystones
  noStroke();
  for (let e = embers.length - 1; e >= 0; e--) {
    const em = embers[e];
    if (!IS_PAUSED) {
      const drift = (noise(em.seed, phase * 0.5) - 0.5) * 0.24;
      em.vx += drift * 0.2;
      em.vx *= 0.985;
      em.vy += 0.018;
      em.x += em.vx;
      em.y += em.vy;
      em.life -= em.decay;
    }
    if (em.life <= 0 || em.y > height + 30) {
      embers.splice(e, 1);
      continue;
    }
    const rgb = isPureBW ? [255, 255, 255] : mixRgb(aRgb, hiRgb, em.warmth * em.life);
    const sz = em.size * (0.4 + 0.6 * em.life);
    fill(rgb[0], rgb[1], rgb[2], constrain(em.life * 225 * glow, 0, 255));
    ellipse(em.x, em.y, sz, sz);
    if (!isPureBW) {
      fill(aRgb[0], aRgb[1], aRgb[2], constrain(em.life * 68 * glow, 0, 140));
      ellipse(em.x, em.y, sz * 3.1, sz * 3.1);
    }
  }

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-7-inverted-fire-arcs-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click canvas    : Fracture nearest keystone",
    "Drag vertically : Adjust catenary curve",
    "T               : Cycle tier count (2/3/4)",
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
  } else if (key === "t" || key === "T") {
    TIER_INDEX = (TIER_INDEX + 1) % TIER_OPTIONS.length;
    buildArches();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    TIER_INDEX = 1;
    ARCH_SAG = 1.0;
    EMBER_RATE = 1.0;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    buildArches();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
