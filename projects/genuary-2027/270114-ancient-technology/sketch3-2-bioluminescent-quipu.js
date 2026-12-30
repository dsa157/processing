/**
 * Sketch 3-2: Bioluminescent Quipu Curtain (after Inca Quipu)
 * Pure contemporary glowing abstract artwork inspired by Inca knotted silk
 * recording cords. Verlet-integrated translucent light cords drape from a
 * curved upper tension wave across void space, carrying swollen glowing
 * plasma bead knot clusters pulsing with traveling ripples and shedding
 * delicate rising embers and falling light dust. Zero diagrams or labels.
 *
 * Version: 2026.12.30.13.58.02
 */

// --- Global Parameters ---
const SEED = 20270302; // default: 20270302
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
const TECH_SUMMARY = "The Inca quipu recorded census and astronomical counts using base-10 knots tied along hanging cords."; // default: 1-sentence summary

const CORD_PRESETS = [16, 26, 36]; // default: 16, 26, 36 hanging cords
let CORD_PRESET_INDEX = 1; // default: 1 (26 cords)
const SEGMENTS = 18; // default: 18 Verlet links per cord
const GRAVITY = 0.24; // default: 0.24
const DAMPING = 0.965; // default: 0.965
const SOLVER_ITERS = 5; // default: 5
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: Subtle, Radiant, Supernova
let GLOW_INDEX = 1; // default: 1
let WIND_STRENGTH = 0.085; // default: 0.085
const EMBER_MAX = 150; // default: 150
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, sapphireCord, amberBead, accentCyan, ivoryCore]
const PALETTES = [
  // 0: Deep Sapphire, Warm Amber & Ivory
  ["#040710", "#3B82FF", "#FFB247", "#48F0E2", "#FFF7E8"],
  // 1: Obsidian Teal, Coral & Pale Gold
  ["#040B0C", "#2DD4BF", "#FF7B6B", "#7DD3FC", "#FFF2D6"],
  // 2: Velvet Violet, Peach Plasma & Silver
  ["#090410", "#A855F7", "#FF9A6C", "#67E8F9", "#FFF3FA"],
  // 3: Midnight Indigo, Emerald & Champagne
  ["#040812", "#34D399", "#FDE047", "#60A5FA", "#F5FFFA"],
  // 4: Smoked Plum, Rose Quartz & Gold
  ["#0B0408", "#F472B6", "#FBBF24", "#C084FC", "#FFF5F7"],
  // 5: Grayscale
  ["#0A0A0A", "#A8A8A8", "#FFFFFF", "#D4D4D4", "#F5F5F5"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let cords = [];
let embers = [];
let phase = 0;
let lastMouseX = -999;
let lastMouseY = -999;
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

function buildCords() {
  cords = [];
  const count = CORD_PRESETS[CORD_PRESET_INDEX];
  const marginX = PADDING * 1.1;
  const spanW = width - marginX * 2;
  const baseTop = height * 0.14;

  for (let i = 0; i < count; i++) {
    const u = count > 1 ? i / (count - 1) : 0.5;
    const anchorX = marginX + u * spanW + random(-4, 4);
    const waveY = sin(u * PI * 1.15 - 0.35) * (height * 0.065) - cos(u * PI * 2.1) * (height * 0.025);
    const anchorY = baseTop + waveY;

    // Asymmetric draped lengths echoing living quipu bundles
    const lenEnv = 0.42 + 0.46 * sin(u * PI * 0.92 + 0.15);
    const totalLen = height * (lenEnv * random(0.68, 1.02));
    const segLen = totalLen / SEGMENTS;

    const nodes = [];
    for (let j = 0; j <= SEGMENTS; j++) {
      const px = anchorX + random(-1.2, 1.2) * (j / SEGMENTS);
      const py = anchorY + j * segLen;
      nodes.push({ x: px, y: py, ox: px, oy: py });
    }

    // Encode base-10 knot clusters (hundreds / tens / units bands)
    const knots = [];
    const digits = [floor(random(0, 4)), floor(random(1, 5)), floor(random(1, 6))];
    const bands = [0.24, 0.52, 0.80];
    for (let b = 0; b < 3; b++) {
      for (let d = 0; d < digits[b]; d++) {
        const kf = constrain(bands[b] + d * 0.036, 0.12, 0.95);
        knots.push({
          t: kf,
          idx: constrain(round(kf * SEGMENTS), 1, SEGMENTS),
          size: random(4.5, 9.2) * (b === 0 ? 1.2 : b === 1 ? 1.0 : 0.85),
          warm: b !== 1 || random() < 0.65
        });
      }
    }

    cords.push({
      nodes: nodes,
      segLen: segLen,
      anchorX: anchorX,
      baseAnchorY: anchorY,
      u: u,
      phaseOff: random(TWO_PI),
      speed: random(0.75, 1.35),
      knots: knots
    });
  }
}

function spawnEmber(x, y, rise) {
  if (embers.length >= EMBER_MAX) embers.shift();
  embers.push({
    x: x,
    y: y,
    vx: random(-0.4, 0.4),
    vy: rise ? random(-0.9, -0.25) : random(0.25, 0.95),
    life: 1.0,
    decay: random(0.008, 0.022),
    size: random(1.4, 3.6),
    warm: random() < 0.6
  });
}

function disturbCordsAt(tx, ty, radius, forceMag) {
  for (let i = 0; i < cords.length; i++) {
    const c = cords[i];
    for (let j = 1; j < c.nodes.length; j++) {
      const n = c.nodes[j];
      const dx = n.x - tx;
      const dy = n.y - ty;
      const d = sqrt(dx * dx + dy * dy);
      if (d < radius && d > 0.1) {
        const f = (1 - d / radius) * forceMag;
        n.ox -= (dx / d) * f;
        n.oy -= (dy / d) * f * 0.25;
      }
    }
  }
  for (let k = 0; k < 10; k++) {
    spawnEmber(tx + random(-14, 14), ty + random(-14, 14), random() < 0.5);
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

  buildCords();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    buildCords();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  buildCords();
  redraw();
}

function isOnCanvas(ev) {
  const inside = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  if (!ev || !ev.target) return inside;
  return ev.target.tagName === "CANVAS" && inside;
}

function mousePressed(event) {
  if (!isOnCanvas(event)) return;
  disturbCordsAt(mouseX, mouseY, 120, 7.5);
}

function mouseMoved(event) {
  if (!isOnCanvas(event)) return;
  if (lastMouseX > -900) {
    const speed = dist(mouseX, mouseY, lastMouseX, lastMouseY);
    if (speed > 2) {
      disturbCordsAt(mouseX, mouseY, 75, constrain(speed * 0.14, 0.4, 4.2));
    }
  }
  lastMouseX = mouseX;
  lastMouseY = mouseY;
}

function updatePhysics() {
  phase += 0.032;
  for (let i = 0; i < cords.length; i++) {
    const c = cords[i];
    c.nodes[0].x = c.anchorX;
    c.nodes[0].y = c.baseAnchorY + sin(phase * 0.8 + c.u * PI * 2.2) * 8.0;

    for (let j = 1; j < c.nodes.length; j++) {
      const n = c.nodes[j];
      const vx = (n.x - n.ox) * DAMPING;
      const vy = (n.y - n.oy) * DAMPING;
      n.ox = n.x;
      n.oy = n.y;
      const sway = (noise(c.u * 3.1, j * 0.25, phase * 0.42) - 0.5) * 2.0 * WIND_STRENGTH;
      const wave = sin(phase * c.speed - j * 0.35 + c.phaseOff) * WIND_STRENGTH * 0.45;
      n.x += vx + sway + wave;
      n.y += vy + GRAVITY;
    }

    for (let it = 0; it < SOLVER_ITERS; it++) {
      c.nodes[0].x = c.anchorX;
      c.nodes[0].y = c.baseAnchorY + sin(phase * 0.8 + c.u * PI * 2.2) * 8.0;
      for (let j = 0; j < c.nodes.length - 1; j++) {
        const a = c.nodes[j];
        const b = c.nodes[j + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = sqrt(dx * dx + dy * dy) || 0.0001;
        const diff = (d - c.segLen) / d;
        if (j === 0) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.5;
          a.y += dy * diff * 0.5;
          b.x -= dx * diff * 0.5;
          b.y -= dy * diff * 0.5;
        }
      }
    }

    if (random() < 0.025) {
      const pick = c.knots[floor(random(c.knots.length))];
      if (pick) {
        const kn = c.nodes[pick.idx];
        spawnEmber(kn.x, kn.y, random() < 0.42);
      }
    }
  }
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

  const g1 = ctx.createRadialGradient(width * 0.35, height * 0.25, 10, width * 0.5, height * 0.45, max(width, height) * 0.72);
  g1.addColorStop(0, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.24 * glow) + ")");
  g1.addColorStop(0.6, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.06 * glow) + ")");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawGlowBead(x, y, rad, colRgb, hiRgb, alphaVal, isPureBW) {
  if (isPureBW) {
    fill(255, 255, 255, 235);
    noStroke();
    ellipse(x, y, rad * 0.65, rad * 0.65);
    return;
  }
  const ctx = drawingContext;
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(alphaVal, 0, 1) + ")");
  g.addColorStop(0.32, "rgba(" + colRgb[0] + "," + colRgb[1] + "," + colRgb[2] + "," + constrain(alphaVal * 0.55, 0, 1) + ")");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, TWO_PI);
  ctx.fill();
}

function draw() {
  if (!IS_PAUSED) {
    updatePhysics();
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

  // Glowing top tension wave cord
  noFill();
  const passes = isPureBW ? [[1.8, 230]] : [[9.0, 26], [3.8, 72], [1.4, 210]];
  for (let p = 0; p < passes.length; p++) {
    stroke(
      isPureBW ? 255 : (p === 2 ? hiRgb[0] : aRgb[0]),
      isPureBW ? 255 : (p === 2 ? hiRgb[1] : aRgb[1]),
      isPureBW ? 255 : (p === 2 ? hiRgb[2] : aRgb[2]),
      constrain(passes[p][1] * glow, 0, 255)
    );
    strokeWeight(passes[p][0]);
    beginShape();
    for (let i = 0; i < cords.length; i++) {
      curveVertex(cords[i].nodes[0].x, cords[i].nodes[0].y);
    }
    endShape();
  }

  // Draped Verlet silk cords + traveling ripple glow
  for (let i = 0; i < cords.length; i++) {
    const c = cords[i];
    const cordCol = i % 3 === 0 ? accRgb : aRgb;

    // Soft bloom pass
    if (!isPureBW) {
      stroke(cordCol[0], cordCol[1], cordCol[2], constrain(34 * glow, 0, 255));
      strokeWeight(5.2);
      beginShape();
      for (let j = 0; j < c.nodes.length; j++) {
        vertex(c.nodes[j].x, c.nodes[j].y);
      }
      endShape();
    }

    // Crisp filament core
    stroke(
      isPureBW ? 255 : hiRgb[0],
      isPureBW ? 255 : hiRgb[1],
      isPureBW ? 255 : hiRgb[2],
      isPureBW ? 200 : constrain(135 * glow, 0, 255)
    );
    strokeWeight(1.15);
    beginShape();
    for (let j = 0; j < c.nodes.length; j++) {
      vertex(c.nodes[j].x, c.nodes[j].y);
    }
    endShape();

    // Base-10 glowing plasma knot beads pulsing with traveling wave
    for (let k = 0; k < c.knots.length; k++) {
      const kn = c.knots[k];
      const pt = c.nodes[kn.idx];
      const ripple = 0.6 + 0.4 * sin(phase * 1.9 - kn.t * 8.0 + c.phaseOff);
      const beadR = kn.size * (1.2 + 0.85 * ripple) * glow;
      const beadCol = kn.warm ? bRgb : accRgb;
      drawGlowBead(pt.x, pt.y, beadR * 1.9, beadCol, hiRgb, (0.48 + 0.42 * ripple) * glow, isPureBW);
    }
  }

  // Rising embers and falling light dust
  noStroke();
  for (let i = embers.length - 1; i >= 0; i--) {
    const e = embers[i];
    if (!IS_PAUSED) {
      e.x += e.vx + sin(phase + i * 0.5) * 0.12;
      e.y += e.vy;
      e.life -= e.decay;
    }
    if (e.life <= 0) {
      embers.splice(i, 1);
      continue;
    }
    const ec = e.warm ? bRgb : accRgb;
    fill(
      isPureBW ? 255 : ec[0],
      isPureBW ? 255 : ec[1],
      isPureBW ? 255 : ec[2],
      constrain(e.life * 200 * glow, 0, 255)
    );
    ellipse(e.x, e.y, e.size * e.life, e.size * e.life);
  }

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-2-bioluminescent-quipu-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Move pointer    : Brush & ripple hanging cords",
    "Click canvas    : Pluck cords & release embers",
    "Space           : Pause / resume",
    "P               : Cord density (16 / 26 / 36)",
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
    CORD_PRESET_INDEX = (CORD_PRESET_INDEX + 1) % CORD_PRESETS.length;
    buildCords();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    CORD_PRESET_INDEX = 1;
    GLOW_INDEX = 1;
    WIND_STRENGTH = 0.085;
    IS_PAUSED = false;
    buildCords();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
