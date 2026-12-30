/**
 * Sketch 3-3: Wedge-Light Strata (after Cuneiform Cylinder Seal)
 * Pure contemporary glowing abstract artwork inspired by cuneiform cylinder
 * seals unrolled across clay. Strictly sharp triangles and horizontal light
 * bands — ZERO circles, ellipses, arcs, or soft radial blobs. An invisible
 * procedural cylinder sweeps past a luminous slit-scan band, projecting
 * faceted triangular prisms that flare bright white-gold on contact and
 * dissolve into drifting sharp triangular ember shards. Zero diagrams or labels.
 *
 * Version: 2026.12.30.13.58.03
 */

// --- Global Parameters ---
const SEED = 20270303; // default: 20270303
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
const TECH_SUMMARY = "Mesopotamian cylinder seals rolled carved wedge-shaped cuneiform impressions continuously into wet clay."; // default: 1-sentence summary

const BAND_PRESETS = [6, 9, 13]; // default: 6, 9, 13 horizontal strata bands
let BAND_PRESET_INDEX = 1; // default: 1 (9 bands)
const SHARDS_PER_BAND = 22; // default: 22 wedges per band
const EMBER_MAX = 160; // default: 160 sharp triangular embers
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: Subtle, Radiant, Supernova
let GLOW_INDEX = 1; // default: 1
let SCROLL_SPEED = 1.6; // default: 1.6
let SLIT_Y_RATIO = 0.52; // default: 0.52
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, primaryPrism, midStrata, flareAccent, whiteGold]
const PALETTES = [
  // 0: Smoked Charcoal, Molten Amber & White-Gold
  ["#070709", "#FF9F43", "#4A2C2A", "#FF5E57", "#FFF6DC"],
  // 1: Carbon Slate, Ice Cyan & Electric Gold
  ["#06090D", "#38E4FF", "#1A3A52", "#FFD166", "#F0FAFF"],
  // 2: Obsidian Plum, Copper Rose & Champagne
  ["#090509", "#FF7F9E", "#4A1E36", "#FFC15E", "#FFF2EE"],
  // 3: Deep Basalt, Acid Lime & Teal
  ["#060907", "#A3FF52", "#163F34", "#35E8FF", "#F5FFE8"],
  // 4: Void Indigo, Violet Shard & Peach
  ["#05050F", "#9D7BFF", "#252059", "#FF9E64", "#F6F0FF"],
  // 5: Grayscale
  ["#0A0A0A", "#D9D9D9", "#525252", "#FFFFFF", "#F2F2F2"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let bands = [];
let embers = [];
let scrollOffset = 0;
let flareFlash = 0;
let isDragging = false;
let dragStartY = 0;
let dragStartSlit = 0.52;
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

function buildBands() {
  bands = [];
  const count = BAND_PRESETS[BAND_PRESET_INDEX];
  const topY = PADDING * 1.4;
  const usableH = height - PADDING * 2.8;
  const stepH = usableH / count;

  for (let b = 0; b < count; b++) {
    const cy = topY + stepH * (b + 0.5);
    const bandH = stepH * random(0.46, 0.72);
    const dir = b % 2 === 0 ? 1 : -1;
    const speedMul = random(0.65, 1.45) * dir;
    const wedges = [];

    for (let i = 0; i < SHARDS_PER_BAND; i++) {
      const u = i / SHARDS_PER_BAND;
      wedges.push({
        u: u,
        w: random(14, 48),
        h: bandH * random(0.42, 0.96),
        orient: floor(random(0, 4)),
        skew: random(-0.35, 0.35),
        warm: random() < 0.48
      });
    }

    bands.push({
      cy: cy,
      h: bandH,
      speedMul: speedMul,
      wedges: wedges,
      alphaBias: random(0.55, 1.0)
    });
  }
}

function spawnTriEmber(x, y, vx) {
  if (embers.length >= EMBER_MAX) embers.shift();
  embers.push({
    x: x,
    y: y,
    vx: vx + random(-0.8, 0.8),
    vy: random(-0.7, 0.7),
    sz: random(2.5, 6.8),
    rot: random(TWO_PI),
    vrot: random(-0.08, 0.08),
    life: 1.0,
    decay: random(0.015, 0.036)
  });
}

function drawSharpWedge(cx, cy, w, h, orient, skew) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const sk = skew * w;
  if (orient === 0) {
    triangle(cx - hw, cy - hh, cx + hw, cy + sk, cx - hw * 0.35, cy + hh);
  } else if (orient === 1) {
    triangle(cx + hw, cy - hh, cx - hw, cy + sk, cx + hw * 0.35, cy + hh);
  } else if (orient === 2) {
    triangle(cx - hw, cy + hh, cx + sk, cy - hh, cx + hw, cy + hh);
  } else {
    triangle(cx - hw, cy - hh, cx + hw, cy - hh, cx + sk, cy + hh);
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

  buildBands();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    buildBands();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  buildBands();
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
  dragStartY = mouseY;
  dragStartSlit = SLIT_Y_RATIO;
  flareFlash = 1.0;
  for (let i = 0; i < 18; i++) {
    spawnTriEmber(mouseX + random(-24, 24), mouseY + random(-14, 14), random(-2.2, 2.2));
  }
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  const dy = mouseY - dragStartY;
  SLIT_Y_RATIO = constrain(dragStartSlit + dy / height, 0.14, 0.86);
}

function mouseReleased() {
  isDragging = false;
}

function drawHorizontalBackdrop(pal, glow, slitY) {
  const bgRgb = hexRgb(pal.bg);
  const bRgb = hexRgb(pal.b);
  const aRgb = hexRgb(pal.a);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  // Strictly linear horizontal light bands (zero circles / zero radial blobs)
  const ctx = drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(constrain((slitY - 120) / height, 0, 1), "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.18 * glow) + ")");
  g.addColorStop(constrain(slitY / height, 0, 1), "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.28 * glow) + ")");
  g.addColorStop(constrain((slitY + 120) / height, 0, 1), "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.16 * glow) + ")");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function draw() {
  if (!IS_PAUSED) {
    scrollOffset += SCROLL_SPEED;
    flareFlash *= 0.9;
  }

  const pal = getPal();
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const slitX = width * 0.5;
  const slitY = height * SLIT_Y_RATIO;
  const spanW = width + 140;

  drawHorizontalBackdrop(pal, glow, slitY);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  // Subtle horizontal slit-scan energy ribbons spanning full width
  rectMode(CORNER);
  noStroke();
  for (let b = 0; b < bands.length; b++) {
    const bd = bands[b];
    const distSlit = abs(bd.cy - slitY) / (height * 0.5);
    const bandGlow = constrain(1.0 - distSlit * 0.72, 0.2, 1.0) * bd.alphaBias;
    if (!isPureBW) {
      fill(bRgb[0], bRgb[1], bRgb[2], constrain(34 * bandGlow * glow, 0, 255));
      rect(0, bd.cy - bd.h * 0.5, width, bd.h);
      fill(aRgb[0], aRgb[1], aRgb[2], constrain((18 + flareFlash * 35) * bandGlow * glow, 0, 255));
      rect(0, bd.cy - 1.5, width, 3);
    } else {
      fill(255, 255, 255, 24);
      rect(0, bd.cy - 0.75, width, 1.5);
    }

    // Faceted triangular cuneiform prisms sweeping through each horizontal band
    for (let i = 0; i < bd.wedges.length; i++) {
      const wg = bd.wedges[i];
      const px = (((wg.u * spanW + scrollOffset * bd.speedMul) % spanW) + spanW) % spanW - 70;
      const slitDist = abs(px - slitX) / (width * 0.14);
      const contactFlare = constrain(1.0 - slitDist, 0, 1);
      const cRgb = wg.warm ? accRgb : aRgb;

      // Outer prism bloom triangle (strictly sharp triangle, zero blur circles)
      if (!isPureBW) {
        fill(
          cRgb[0],
          cRgb[1],
          cRgb[2],
          constrain((36 + contactFlare * 115 + flareFlash * 60) * bandGlow * glow, 0, 255)
        );
        drawSharpWedge(px, bd.cy, wg.w * (1.28 + contactFlare * 0.35), wg.h * (1.16 + contactFlare * 0.25), wg.orient, wg.skew);
      }

      // Crisp inner glowing triangle
      fill(
        isPureBW ? 255 : (contactFlare > 0.45 ? hiRgb[0] : cRgb[0]),
        isPureBW ? 255 : (contactFlare > 0.45 ? hiRgb[1] : cRgb[1]),
        isPureBW ? 255 : (contactFlare > 0.45 ? hiRgb[2] : cRgb[2]),
        isPureBW ? (contactFlare > 0.35 ? 255 : 175) : constrain((95 + contactFlare * 160) * bandGlow * glow, 0, 255)
      );
      drawSharpWedge(px, bd.cy, wg.w * 0.85, wg.h * 0.78, wg.orient, wg.skew);

      // Sharp white-gold wireframe accent on contact
      if (contactFlare > 0.28 && !isPureBW) {
        noFill();
        stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain(contactFlare * 210 * glow, 0, 255));
        strokeWeight(1.1);
        drawSharpWedge(px, bd.cy, wg.w * 1.08, wg.h * 0.98, wg.orient, wg.skew);
        noStroke();
      }

      if (!IS_PAUSED && contactFlare > 0.88 && random() < 0.08) {
        spawnTriEmber(px, bd.cy + random(-wg.h * 0.35, wg.h * 0.35), bd.speedMul * 0.65);
      }
    }
  }

  // Intense narrow horizontal laser-band sweep highlighting active slit
  noStroke();
  if (!isPureBW) {
    fill(aRgb[0], aRgb[1], aRgb[2], constrain((26 + flareFlash * 55) * glow, 0, 255));
    rect(0, slitY - 12, width, 24);
    fill(hiRgb[0], hiRgb[1], hiRgb[2], constrain((75 + flareFlash * 110) * glow, 0, 255));
    rect(0, slitY - 1.5, width, 3);
  } else {
    fill(255, 255, 255, 190);
    rect(0, slitY - 1, width, 2);
  }

  // Sharp drifting triangular ember shards
  for (let i = embers.length - 1; i >= 0; i--) {
    const e = embers[i];
    if (!IS_PAUSED) {
      e.x += e.vx;
      e.y += e.vy;
      e.rot += e.vrot;
      e.life -= e.decay;
    }
    if (e.life <= 0) {
      embers.splice(i, 1);
      continue;
    }
    const r = e.sz * e.life;
    push();
    translate(e.x, e.y);
    rotate(e.rot);
    fill(
      isPureBW ? 255 : hiRgb[0],
      isPureBW ? 255 : hiRgb[1],
      isPureBW ? 255 : hiRgb[2],
      constrain(e.life * 220 * glow, 0, 255)
    );
    triangle(0, -r, -r * 0.72, r * 0.65, r * 0.72, r * 0.65);
    pop();
  }

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-3-wedge-light-strata-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click canvas    : Trigger slit-scan flash & shards",
    "Drag vertically : Shift horizontal light band",
    "Space           : Pause / resume",
    "P               : Strata density (6 / 9 / 13)",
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
    BAND_PRESET_INDEX = (BAND_PRESET_INDEX + 1) % BAND_PRESETS.length;
    buildBands();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    BAND_PRESET_INDEX = 1;
    GLOW_INDEX = 1;
    SLIT_Y_RATIO = 0.52;
    SCROLL_SPEED = 1.6;
    IS_PAUSED = false;
    buildBands();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
