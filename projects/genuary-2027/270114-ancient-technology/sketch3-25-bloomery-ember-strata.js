/**
 * Sketch 3-25: Bloomery Ember Strata
 * Pure contemporary glowing abstract artwork inspired by the Tatara smelting
 * furnace. A live 2D heat-diffusion scalar field breathes inside an invisible
 * tall tapered silhouette, drawn as glowing nested iso-thermal contours shifting
 * from incandescent white-core through molten amber, crimson, and ash violet
 * while buoyant swarms of golden sparks spiral upward into darkness.
 *
 * Version: 2026.12.30.13.58.25
 */

// --- Global Parameters ---
const SEED = 20270325; // default: 20270325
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
const TECH_SUMMARY = "Tatara bloomery furnaces breathed rhythmic bellows airflow into clay shafts to smelt steel through glowing thermal strata."; // default: concise tech summary

// Heat diffusion & spark parameters
const GRID_COLS = 50; // default: 50
const GRID_ROWS = 64; // default: 64
const CONTOUR_LEVELS = 11; // default: 11
const DIFFUSION_RATE = 0.21; // default: 0.21
const COOLING_RATE = 0.968; // default: 0.968
const SPARK_COUNT = 150; // default: 150
const AIRFLOW_LEVELS = [0.75, 1.0, 1.38]; // default: [0.75, 1.0, 1.38]
let AIRFLOW_INDEX = 1; // default: 1
const GLOW_LEVELS = [0.65, 1.0, 1.4]; // default: [0.65, 1.0, 1.4]
let GLOW_INDEX = 1; // default: 1
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, amberMid, crimsonAsh, emberCore, whiteHot]
const PALETTES = [
  // 0: Tatara Molten Amber & Ash Violet
  ["#050408", "#FF8E3C", "#6E1E4A", "#FFD166", "#FFF8E3"],
  // 1: Plasma Hearth & Indigo
  ["#04060D", "#5FA8FF", "#3A227A", "#68F2E8", "#F0FCFF"],
  // 2: Alchemical Emerald & Gold
  ["#040907", "#50E3A4", "#174E5E", "#FFE078", "#F2FFF8"],
  // 3: Volcanic Rose & Obsidian
  ["#090406", "#FF5C8A", "#571636", "#FFB56B", "#FFF0F5"],
  // 4: Copper Kiln & Glacier
  ["#060508", "#FF9B71", "#463566", "#8CE6FF", "#FFF6F0"],
  // 5: Grayscale
  ["#090909", "#B8B8B8", "#505050", "#DCDCDC", "#FFFFFF"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let heatCur = [];
let heatNext = [];
let sparks = [];
let bellowsPhase = 0;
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

function initField() {
  const total = GRID_COLS * GRID_ROWS;
  heatCur = new Float32Array(total);
  heatNext = new Float32Array(total);

  // Seed initial warm molten core
  for (let y = 0; y < GRID_ROWS; y++) {
    const ny = y / (GRID_ROWS - 1);
    for (let x = 0; x < GRID_COLS; x++) {
      const nx = (x / (GRID_COLS - 1)) * 2 - 1;
      const distCore = Math.hypot(nx * 1.6, (ny - 0.78) * 1.7);
      heatCur[y * GRID_COLS + x] = max(0, 0.95 - distCore);
    }
  }
}

function initSparks() {
  sparks = [];
  for (let i = 0; i < SPARK_COUNT; i++) {
    sparks.push(makeSpark(true));
  }
}

function makeSpark(randomY) {
  return {
    x: width * 0.5 + random(-width * 0.12, width * 0.12),
    y: randomY ? random(height * 0.08, height * 0.88) : height * random(0.62, 0.86),
    vy: random(-2.2, -0.55),
    swirlAmp: random(0.4, 1.6),
    swirlFreq: random(0.025, 0.065),
    phase: random(TWO_PI),
    sz: random(1.2, 3.6),
    life: randomY ? random(0.1, 1.0) : 1.0,
    decay: random(0.004, 0.011)
  };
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

  initField();
  initSparks();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    initSparks();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  initSparks();
  redraw();
}

function isOnCanvas(ev) {
  const inside = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  if (!ev || !ev.target) return inside;
  return ev.target.tagName === "CANVAS" && inside;
}

function stokeAt(px, py, strength) {
  const box = getFurnaceBox();
  const gx = floor(((px - box.x) / box.w) * GRID_COLS);
  const gy = floor(((py - box.y) / box.h) * GRID_ROWS);
  const rad = 4;
  for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) {
      const ix = gx + dx;
      const iy = gy + dy;
      if (ix < 1 || ix >= GRID_COLS - 1 || iy < 1 || iy >= GRID_ROWS - 1) continue;
      const d = Math.hypot(dx, dy);
      if (d <= rad) {
        const idx = iy * GRID_COLS + ix;
        heatCur[idx] = constrain(heatCur[idx] + strength * (1 - d / (rad + 0.5)), 0, 1.35);
      }
    }
  }
}

function mousePressed(event) {
  if (!isOnCanvas(event)) return;
  stokeAt(mouseX, mouseY, 0.85);
}

function mouseDragged(event) {
  if (!isOnCanvas(event)) return;
  stokeAt(mouseX, mouseY, 0.45);
}

function getFurnaceBox() {
  const fw = min(width * 0.62, height * 0.48);
  const fh = height * 0.84;
  return {
    x: (width - fw) * 0.5,
    y: height * 0.08,
    w: fw,
    h: fh
  };
}

function stepHeatField() {
  const airflow = AIRFLOW_LEVELS[AIRFLOW_INDEX];
  const breathe = 0.72 + 0.28 * Math.sin(bellowsPhase);

  // Inject rhythmic tuyère heat pulses near the lower tapered core
  const pulseRow = floor(GRID_ROWS * 0.82);
  const leftTuyere = floor(GRID_COLS * 0.32);
  const rightTuyere = floor(GRID_COLS * 0.68);
  const midTuyere = floor(GRID_COLS * 0.5);

  for (let y = pulseRow - 2; y <= pulseRow + 2; y++) {
    for (let x = leftTuyere - 3; x <= rightTuyere + 3; x++) {
      const dL = Math.hypot(x - leftTuyere, y - pulseRow);
      const dR = Math.hypot(x - rightTuyere, y - pulseRow);
      const dM = Math.hypot(x - midTuyere, y - (pulseRow - 3));
      const inj = (max(0, 1 - dL / 4.2) + max(0, 1 - dR / 4.2) + max(0, 1 - dM / 5.5) * 1.15);
      const idx = y * GRID_COLS + x;
      heatCur[idx] = constrain(heatCur[idx] + inj * 0.14 * breathe * airflow, 0, 1.35);
    }
  }

  for (let y = 1; y < GRID_ROWS - 1; y++) {
    const ny = y / (GRID_ROWS - 1);
    // Invisible tall tapered bloomery silhouette half-width
    const maxHalf = lerp(0.28, 0.72, Math.pow(ny, 0.75));
    for (let x = 1; x < GRID_COLS - 1; x++) {
      const nx = Math.abs((x / (GRID_COLS - 1)) * 2 - 1);
      const idx = y * GRID_COLS + x;

      // Buoyant upward advection + slight organic turbulence
      const adv = heatCur[(y + 1) * GRID_COLS + x];
      const lap = (heatCur[idx - 1] + heatCur[idx + 1] + heatCur[idx - GRID_COLS] + heatCur[idx + GRID_COLS]) * 0.25;
      const turb = (noise(x * 0.18, y * 0.16 - bellowsPhase * 0.4) - 0.5) * 0.04;
      let nextVal = lerp(heatCur[idx], lap, DIFFUSION_RATE) * 0.76 + adv * 0.24 + turb;

      // Smooth fade at silhouette boundary (never draws a hard wall)
      if (nx > maxHalf) {
        const excess = constrain((nx - maxHalf) / 0.28, 0, 1);
        nextVal *= (1 - excess * 0.24);
      }
      heatNext[idx] = constrain(nextVal * COOLING_RATE, 0, 1.35);
    }
  }

  const tmp = heatCur;
  heatCur = heatNext;
  heatNext = tmp;
}

function mixRgb(c1, c2, t) {
  const k = constrain(t, 0, 1);
  return [
    Math.round(lerp(c1[0], c2[0], k)),
    Math.round(lerp(c1[1], c2[1], k)),
    Math.round(lerp(c1[2], c2[2], k))
  ];
}

function interpEdge(x1, y1, v1, x2, y2, v2, level) {
  const denom = v2 - v1;
  if (Math.abs(denom) < 1e-6) return { x: (x1 + x2) * 0.5, y: (y1 + y2) * 0.5 };
  const t = constrain((level - v1) / denom, 0, 1);
  return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
}

function drawIsoContours(box, pal, glow) {
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const cw = box.w / (GRID_COLS - 1);
  const ch = box.h / (GRID_ROWS - 1);

  if (!isPureBW && !INVERT_BG) blendMode(ADD);
  noFill();

  for (let l = 1; l <= CONTOUR_LEVELS; l++) {
    const level = (l / (CONTOUR_LEVELS + 1)) * 0.96;
    const t = level;
    let cRgb;
    if (t < 0.35) {
      cRgb = mixRgb(bRgb, aRgb, t / 0.35);
    } else if (t < 0.72) {
      cRgb = mixRgb(aRgb, accRgb, (t - 0.35) / 0.37);
    } else {
      cRgb = mixRgb(accRgb, hiRgb, (t - 0.72) / 0.28);
    }

    // Collect marching squares segments
    const segs = [];
    for (let y = 0; y < GRID_ROWS - 1; y++) {
      const py = box.y + y * ch;
      for (let x = 0; x < GRID_COLS - 1; x++) {
        const px = box.x + x * cw;
        const vTL = heatCur[y * GRID_COLS + x];
        const vTR = heatCur[y * GRID_COLS + (x + 1)];
        const vBR = heatCur[(y + 1) * GRID_COLS + (x + 1)];
        const vBL = heatCur[(y + 1) * GRID_COLS + x];

        let state = 0;
        if (vTL >= level) state |= 8;
        if (vTR >= level) state |= 4;
        if (vBR >= level) state |= 2;
        if (vBL >= level) state |= 1;
        if (state === 0 || state === 15) continue;

        const top = interpEdge(px, py, vTL, px + cw, py, vTR, level);
        const right = interpEdge(px + cw, py, vTR, px + cw, py + ch, vBR, level);
        const bottom = interpEdge(px, py + ch, vBL, px + cw, py + ch, vBR, level);
        const left = interpEdge(px, py, vTL, px, py + ch, vBL, level);

        if (state === 1 || state === 14) segs.push(left, bottom);
        else if (state === 2 || state === 13) segs.push(bottom, right);
        else if (state === 3 || state === 12) segs.push(left, right);
        else if (state === 4 || state === 11) segs.push(top, right);
        else if (state === 5) { segs.push(left, top); segs.push(bottom, right); }
        else if (state === 6 || state === 9) segs.push(top, bottom);
        else if (state === 7 || state === 8) segs.push(left, top);
        else if (state === 10) { segs.push(left, bottom); segs.push(top, right); }
      }
    }

    if (segs.length === 0) continue;

    if (isPureBW) {
      stroke(INVERT_BG ? 0 : 255, constrain(80 + t * 175, 0, 255));
      strokeWeight(1.1 + t * 1.1);
      for (let s = 0; s < segs.length; s += 2) {
        line(segs[s].x, segs[s].y, segs[s + 1].x, segs[s + 1].y);
      }
    } else {
      // Soft bloom pass + razor core iso-thermal line
      stroke(cRgb[0], cRgb[1], cRgb[2], constrain((28 + t * 65) * glow, 0, 145));
      strokeWeight(5.2 + t * 3.8);
      for (let s = 0; s < segs.length; s += 2) {
        line(segs[s].x, segs[s].y, segs[s + 1].x, segs[s + 1].y);
      }
      stroke(t > 0.72 ? hiRgb[0] : cRgb[0], t > 0.72 ? hiRgb[1] : cRgb[1], t > 0.72 ? hiRgb[2] : cRgb[2], constrain((110 + t * 140) * glow, 0, 255));
      strokeWeight(1.25 + t * 0.9);
      for (let s = 0; s < segs.length; s += 2) {
        line(segs[s].x, segs[s].y, segs[s + 1].x, segs[s + 1].y);
      }
    }
  }
  blendMode(BLEND);
}

function draw() {
  if (!IS_PAUSED) {
    bellowsPhase += 0.045 * AIRFLOW_LEVELS[AIRFLOW_INDEX];
    stepHeatField();
  }

  const pal = getPal();
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const box = getFurnaceBox();

  background(bgRgb[0], bgRgb[1], bgRgb[2]);

  // Volumetric molten bloom inside furnace core
  if (!isPureBW) {
    const ctx = drawingContext;
    ctx.save();
    ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";
    const pulse = 0.86 + 0.14 * Math.sin(bellowsPhase);
    const gCore = ctx.createRadialGradient(
      width * 0.5,
      box.y + box.h * 0.72,
      8,
      width * 0.5,
      box.y + box.h * 0.58,
      box.h * 0.55
    );
    gCore.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.34 * pulse * glow) + ")");
    gCore.addColorStop(0.35, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.20 * glow) + ")");
    gCore.addColorStop(0.7, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.14 * glow) + ")");
    gCore.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gCore;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  drawIsoContours(box, pal, glow);

  // Buoyant glowing spark swarm spiraling upward into empty upper darkness
  if (!isPureBW && !INVERT_BG) blendMode(ADD);
  noStroke();
  const airflow = AIRFLOW_LEVELS[AIRFLOW_INDEX];
  for (let i = 0; i < sparks.length; i++) {
    const sp = sparks[i];
    if (!IS_PAUSED) {
      sp.y += sp.vy * airflow;
      sp.x += Math.sin(frameCount * sp.swirlFreq + sp.phase) * sp.swirlAmp;
      sp.life -= sp.decay;
      if (sp.life <= 0 || sp.y < -12) {
        sparks[i] = makeSpark(false);
      }
    }
    const cRgb = sp.life > 0.6 ? hiRgb : (sp.life > 0.3 ? accRgb : aRgb);
    if (isPureBW) {
      fill(INVERT_BG ? 0 : 255, sp.life * 225);
      ellipse(sp.x, sp.y, sp.sz, sp.sz);
    } else {
      fill(aRgb[0], aRgb[1], aRgb[2], sp.life * 70 * glow);
      ellipse(sp.x, sp.y, sp.sz * 3.8, sp.sz * 3.8);
      fill(cRgb[0], cRgb[1], cRgb[2], sp.life * 240);
      ellipse(sp.x, sp.y, sp.sz, sp.sz);
    }
  }
  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-25-bloomery-ember-strata-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click / Drag : Stoke molten heat core",
    "F            : Bellows airflow (low/mid/hi)",
    "B            : Glow level (low/mid/high)",
    "C            : Cycle 7 palettes",
    "I            : Invert background",
    "Space        : Pause / resume furnace",
    "R            : Reset thermal field",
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
  stroke(255, 142, 60, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(255, 142, 60);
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

  stroke(255, 142, 60, 75);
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
  } else if (key === "f" || key === "F") {
    AIRFLOW_INDEX = (AIRFLOW_INDEX + 1) % AIRFLOW_LEVELS.length;
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    AIRFLOW_INDEX = 1;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    initField();
    initSparks();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
