/**
 * Sketch 3-22: Tesserae Light Drift
 * Pure contemporary glowing abstract artwork inspired by Byzantine gold-glass
 * mosaics. Hundreds of tiny chipped translucent tesserae pack densely along
 * sweeping bottom-left flow bands while grazing diagonal light shimmers across
 * emerald and gold facets. Outer shards unhinge on spring trajectories and
 * dissolve into golden ember dust floating across wide dark upper-right space.
 *
 * Version: 2026.12.30.13.58.22
 */

// --- Global Parameters ---
const SEED = 20270322; // default: 20270322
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
const TECH_SUMMARY = "Byzantine mosaics tilted hand-cut gold-leaf glass tesserae at micro-angles to scatter flickering candlelight across dark vaults."; // default: concise tech summary

// Mosaic & drift parameters
const GLOW_LEVELS = [0.65, 1.0, 1.4]; // default: [0.65, 1.0, 1.4]
let GLOW_INDEX = 1; // default: 1
const BAND_COUNTS = [7, 10, 13]; // default: [7, 10, 13]
let BAND_INDEX = 1; // default: 1
const EMBER_MAX = 220; // default: 220
const LIGHT_SWEEP_SPEED = 0.016; // default: 0.016
const DRIFT_PROBABILITY = 0.012; // default: 0.012
const CHIP_JITTER = 0.16; // default: 0.16
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, goldCore, emeraldSecondary, glowAccent, highlight]
const PALETTES = [
  // 0: Byzantine Gold & Emerald
  ["#050708", "#F7C85C", "#1CA384", "#FF7F50", "#FFF4CC"],
  // 1: Imperial Sapphire & Amber
  ["#04060D", "#5FA8FF", "#1D4D8F", "#FFD166", "#EBF6FF"],
  // 2: Porphyry Rose & Liquid Brass
  ["#090407", "#FF6E91", "#6D2856", "#FFC978", "#FFE6EC"],
  // 3: Verdigris Jade & Opal
  ["#040A09", "#69F2C9", "#176B6B", "#B89BFF", "#E8FFF8"],
  // 4: Obsidian Copper & Pearl
  ["#070505", "#FF9A62", "#75382B", "#6DE8FF", "#FFF1E8"],
  // 5: Grayscale
  ["#090909", "#DCDCDC", "#6A6A6A", "#B5B5B5", "#FFFFFF"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let tiles = [];
let embers = [];
let lightPhase = 0;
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

function buildMosaic() {
  tiles = [];
  embers = [];
  const bandCount = BAND_COUNTS[BAND_INDEX];
  const minDim = min(width, height);
  const cx = -width * 0.08;
  const cy = height * 1.06;
  const stepR = minDim * (0.048 / (bandCount / 10));

  for (let b = 0; b < bandCount; b++) {
    const rad = minDim * 0.16 + b * stepR * 1.25;
    const bandFrac = b / max(1, bandCount - 1);
    const arcSpan = lerp(HALF_PI * 1.18, HALF_PI * 0.96, bandFrac);
    const startAng = -HALF_PI * 1.08 + bandFrac * 0.08;
    const circum = arcSpan * rad;
    const count = max(12, floor(circum / (stepR * 1.08)));

    for (let i = 0; i < count; i++) {
      const t = i / max(1, count - 1);
      const ang = startAng + t * arcSpan;
      const wobble = (noise(b * 0.65, t * 3.4) - 0.5) * stepR * 0.45;
      const bx = cx + Math.cos(ang) * (rad + wobble);
      const by = cy + Math.sin(ang) * (rad + wobble);
      if (bx < -stepR || bx > width + stepR || by < -stepR || by > height + stepR) continue;

      const tileW = stepR * random(0.76, 1.02);
      const tileH = stepR * random(0.68, 0.95);
      const corners = [
        { x: -tileW * 0.5 * (1 - random(0, CHIP_JITTER)), y: -tileH * 0.5 * (1 - random(0, CHIP_JITTER)) },
        { x: tileW * 0.5 * (1 - random(0, CHIP_JITTER)), y: -tileH * 0.5 * (1 - random(0, CHIP_JITTER)) },
        { x: tileW * 0.5 * (1 - random(0, CHIP_JITTER)), y: tileH * 0.5 * (1 - random(0, CHIP_JITTER)) },
        { x: -tileW * 0.5 * (1 - random(0, CHIP_JITTER)), y: tileH * 0.5 * (1 - random(0, CHIP_JITTER)) }
      ];

      tiles.push({
        homeX: bx,
        homeY: by,
        x: bx,
        y: by,
        vx: 0,
        vy: 0,
        homeRot: ang + HALF_PI + random(-0.08, 0.08),
        rot: ang + HALF_PI,
        vRot: 0,
        corners: corners,
        size: stepR,
        bandFrac: bandFrac,
        tintRole: random() < 0.58 ? 0 : (random() < 0.72 ? 1 : 2),
        tiltPhase: random(TWO_PI),
        drifting: false,
        life: 1.0,
        shimmer: 0
      });
    }
  }
}

function spawnEmbers(px, py, count, role) {
  for (let i = 0; i < count; i++) {
    if (embers.length >= EMBER_MAX) embers.shift();
    embers.push({
      x: px + random(-6, 6),
      y: py + random(-6, 6),
      vx: random(0.35, 1.5),
      vy: random(-1.6, -0.35),
      sz: random(1.4, 3.8),
      alpha: 1.0,
      decay: random(0.008, 0.022),
      role: role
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

  buildMosaic();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    buildMosaic();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  buildMosaic();
  redraw();
}

function isOnCanvas(ev) {
  const inside = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  if (!ev || !ev.target) return inside;
  return ev.target.tagName === "CANVAS" && inside;
}

function disturbNear(px, py, radius) {
  for (let i = 0; i < tiles.length; i++) {
    const tl = tiles[i];
    const d = dist(px, py, tl.x, tl.y);
    if (d < radius && !tl.drifting && random() < 0.55) {
      tl.drifting = true;
      tl.vx = random(0.8, 2.6);
      tl.vy = random(-2.5, -0.7);
      tl.vRot = random(-0.07, 0.07);
    }
  }
}

function mousePressed(event) {
  if (!isOnCanvas(event)) return;
  disturbNear(mouseX, mouseY, min(width, height) * 0.14);
}

function mouseDragged(event) {
  if (!isOnCanvas(event)) return;
  disturbNear(mouseX, mouseY, min(width, height) * 0.09);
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
    lightPhase += LIGHT_SWEEP_SPEED;
  }

  const pal = getPal();
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);

  // Diagonal atmospheric grazing glow emerging bottom-left
  if (!isPureBW) {
    const ctx = drawingContext;
    ctx.save();
    ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";
    const g1 = ctx.createRadialGradient(width * 0.18, height * 0.85, 10, width * 0.25, height * 0.78, max(width, height) * 0.75);
    g1.addColorStop(0, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.24 * glow) + ")");
    g1.addColorStop(0.45, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.14 * glow) + ")");
    g1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Sweeping diagonal light band position
  const sweepDiag = ((Math.sin(lightPhase) * 0.5 + 0.5) * 1.45 - 0.15) * (width + height);

  // Update & draw tesserae
  for (let i = 0; i < tiles.length; i++) {
    const tl = tiles[i];

    if (!IS_PAUSED) {
      if (!tl.drifting) {
        // Outer rim tiles periodically break loose and drift toward upper-right void
        if (tl.bandFrac > 0.64 && random() < DRIFT_PROBABILITY * (tl.bandFrac - 0.52) * 0.18) {
          tl.drifting = true;
          tl.vx = random(0.65, 1.9);
          tl.vy = random(-1.85, -0.55);
          tl.vRot = random(-0.045, 0.045);
        }
        // Subtle breathing micro-tilt
        tl.rot = tl.homeRot + Math.sin(lightPhase * 1.8 + tl.tiltPhase) * 0.05;
      } else {
        tl.x += tl.vx;
        tl.y += tl.vy;
        tl.vx *= 0.992;
        tl.vy *= 0.992;
        tl.vx += Math.sin(lightPhase * 2.2 + tl.tiltPhase) * 0.02;
        tl.vy -= 0.008;
        tl.rot += tl.vRot;
        tl.life -= 0.007;

        if (random() < 0.09) {
          spawnEmbers(tl.x, tl.y, 1, tl.tintRole);
        }
        if (tl.life <= 0.02 || tl.x > width + 30 || tl.y < -30) {
          // Softly re-seed back into mosaic
          tl.drifting = false;
          tl.x = tl.homeX;
          tl.y = tl.homeY;
          tl.vx = 0;
          tl.vy = 0;
          tl.rot = tl.homeRot;
          tl.life = 1.0;
        }
      }
    }

    const diagCoord = tl.x + (height - tl.y);
    const sweepDist = Math.abs(diagCoord - sweepDiag);
    const glint = Math.exp(-sweepDist * sweepDist / (min(width, height) * min(width, height) * 0.035));
    const microFlash = Math.pow(Math.max(0, Math.sin(lightPhase * 2.7 + tl.tiltPhase * 3.1)), 12);
    tl.shimmer = constrain(glint * 0.9 + microFlash * 0.55, 0, 1);

    let baseRgb = tl.tintRole === 0 ? aRgb : (tl.tintRole === 1 ? bRgb : accRgb);
    const litRgb = mixRgb(baseRgb, hiRgb, tl.shimmer * 0.72);
    const alphaVal = constrain((tl.drifting ? tl.life * 220 : 155 + tl.shimmer * 100) * (tl.bandFrac < 0.9 ? 1 : 0.92), 0, 255);

    push();
    translate(tl.x, tl.y);
    rotate(tl.rot);

    if (isPureBW) {
      fill(INVERT_BG ? 0 : 255, alphaVal);
      noStroke();
    } else {
      // Soft halo bloom for intensely catching gold facets
      if (!INVERT_BG && tl.shimmer > 0.42 && tl.life > 0.25) {
        blendMode(ADD);
        noStroke();
        fill(litRgb[0], litRgb[1], litRgb[2], constrain(tl.shimmer * 58 * glow * tl.life, 0, 140));
        ellipse(0, 0, tl.size * 2.4, tl.size * 2.4);
        blendMode(BLEND);
      }
      fill(litRgb[0], litRgb[1], litRgb[2], alphaVal);
      stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain((40 + tl.shimmer * 175) * tl.life, 0, 240));
      strokeWeight(0.75);
    }

    beginShape();
    for (let c = 0; c < tl.corners.length; c++) {
      vertex(tl.corners[c].x, tl.corners[c].y);
    }
    endShape(CLOSE);
    pop();
  }

  // Drifting golden ember motes rising across empty dark space
  if (!isPureBW && !INVERT_BG) blendMode(ADD);
  noStroke();
  for (let i = embers.length - 1; i >= 0; i--) {
    const em = embers[i];
    if (!IS_PAUSED) {
      em.x += em.vx + Math.sin(lightPhase * 3 + i) * 0.22;
      em.y += em.vy;
      em.alpha -= em.decay;
    }
    if (em.alpha <= 0) {
      embers.splice(i, 1);
      continue;
    }
    const cRgb = em.role === 0 ? aRgb : (em.role === 1 ? bRgb : accRgb);
    if (isPureBW) {
      fill(INVERT_BG ? 0 : 255, em.alpha * 220);
      ellipse(em.x, em.y, em.sz, em.sz);
    } else {
      fill(cRgb[0], cRgb[1], cRgb[2], em.alpha * 65 * glow);
      ellipse(em.x, em.y, em.sz * 3.8, em.sz * 3.8);
      fill(hiRgb[0], hiRgb[1], hiRgb[2], em.alpha * 235);
      ellipse(em.x, em.y, em.sz, em.sz);
    }
  }
  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-22-tesserae-light-drift-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click / Drag : Unhinge loose glass shards",
    "D            : Mosaic band density (7/10/13)",
    "B            : Glow level (low/mid/high)",
    "C            : Cycle 7 palettes",
    "I            : Invert background",
    "Space        : Pause / resume light sweep",
    "R            : Rebuild mosaic defaults",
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
  stroke(247, 200, 92, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(247, 200, 92);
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

  stroke(247, 200, 92, 75);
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
  } else if (key === "d" || key === "D") {
    BAND_INDEX = (BAND_INDEX + 1) % BAND_COUNTS.length;
    buildMosaic();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    BAND_INDEX = 1;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    buildMosaic();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
