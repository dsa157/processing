/**
 * Sketch 3-15: Horizon Laser Grid (Abstract)
 * Contemporary glowing abstract artwork inspired by Nasca geoglyphs.
 * Weighted floating nodes across an oblique tilted virtual plain emit
 * collinear long-range sightlines shooting beyond all four canvas edges.
 * Strictly straight glowing rays and tiny bright star nodes—zero curves
 * or filled polygons.
 *
 * Version: 2026.12.30.13.58.15
 */

// --- Global Parameters ---
const SEED = 20270315; // default: 20270315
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
const TECH_SUMMARY = "Nasca geoglyphs aligned vast desert sightlines across arid plateaus, connecting distant horizon cairns over kilometers."; // default: brief summary

// Sightline plane & ray parameters
const NODE_OPTIONS = [10, 14, 18, 24]; // default: [10, 14, 18, 24]
let NODE_INDEX = 1; // default: 1 (14 nodes)
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: [0.65, 1.0, 1.45]
let GLOW_INDEX = 1; // default: 1
let DRIFT_SPEED = 0.0045; // default: 0.0045
let PLANE_TILT = 0.28; // default: 0.28
let PLANE_ROT = 0.0; // default: 0.0
let IS_PAUSED = false; // default: false
const DUST_COUNT = 220; // default: 220
const RAY_REACH = 2400; // default: 2400

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, coreA, coreB, glowAccent, highlight]
const PALETTES = [
  // 0: Desert Night & Ivory Coral
  ["#070506", "#FFE8D2", "#6E3A3C", "#FF6B5A", "#FFF7F0"],
  // 1: Obsidian Slate & Laser Cyan
  ["#05070B", "#9EE8FF", "#284B7A", "#FF9A62", "#F0FCFF"],
  // 2: Smoked Umber & Solar Gold
  ["#080605", "#FFD27D", "#5E4326", "#FF5C5C", "#FFF6E5"],
  // 3: Velvet Indigo & Pearl Rose
  ["#06050B", "#E6D9FF", "#3A2C6B", "#FF5FA0", "#F8F2FF"],
  // 4: Void Teal & Glacier Silver
  ["#040809", "#A8FFEC", "#1B525A", "#6BC2FF", "#EEFFF9"],
  // 5: Grayscale
  ["#0A0A0A", "#E0E0E0", "#555555", "#FFFFFF", "#F4F4F4"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let phase = 0;
let nodes = [];
let dust = [];
let rays = [];
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragStartRot = 0;
let dragStartTilt = 0.28;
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

function buildField() {
  randomSeed(SEED);
  noiseSeed(SEED);

  const count = NODE_OPTIONS[NODE_INDEX];
  nodes = [];
  for (let i = 0; i < count; i++) {
    nodes.push({
      x: random(-0.56, 0.56),
      y: random(-0.56, 0.56),
      z: random(-0.18, 0.18),
      weight: random(0.45, 1.35),
      driftPhase: random(TWO_PI),
      driftAmp: random(0.012, 0.042),
      driftRate: random(0.35, 1.1),
      tintSlot: random() < 0.35 ? 1 : 0
    });
  }

  // Build selected long-range sightline pairs favoring oblique cosmic intersections
  rays = [];
  for (let i = 0; i < nodes.length; i++) {
    const links = i % 3 === 0 ? 3 : 2;
    for (let k = 1; k <= links; k++) {
      const j = (i + k * 2 + (i % 4)) % nodes.length;
      if (j > i) {
        rays.push({
          a: i,
          b: j,
          weight: (nodes[i].weight + nodes[j].weight) * 0.5,
          pulseOff: random(TWO_PI),
          accent: random() < 0.32
        });
      }
    }
  }

  dust = [];
  for (let d = 0; d < DUST_COUNT; d++) {
    dust.push({
      x: random(0, 1),
      y: random(0, 1),
      dx: random(-0.00025, 0.00025),
      dy: random(-0.00018, 0.00018),
      twPhase: random(TWO_PI),
      twRate: random(0.025, 0.075),
      warm: random() < 0.45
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

  buildField();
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
  dragStartRot = PLANE_ROT;
  dragStartTilt = PLANE_TILT;
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  const dx = mouseX - dragStartX;
  const dy = mouseY - dragStartY;
  PLANE_ROT = dragStartRot + dx * 0.0055;
  PLANE_TILT = constrain(dragStartTilt + dy * 0.0022, -0.45, 0.72);
}

function mouseReleased() {
  isDragging = false;
}

function mouseWheel(event) {
  if (!isOnCanvas(event)) return;
  DRIFT_SPEED = constrain(DRIFT_SPEED - event.delta * 0.000018, -0.025, 0.025);
  return false;
}

function projectNode(nd) {
  const rot = PLANE_ROT + phase * 0.35;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const minDim = Math.min(width, height);

  const nx = nd.x + Math.sin(phase * nd.driftRate + nd.driftPhase) * nd.driftAmp;
  const ny = nd.y + Math.cos(phase * nd.driftRate * 0.85 + nd.driftPhase) * nd.driftAmp;

  const rx = nx * cosR - ny * sinR;
  const ry = nx * sinR + ny * cosR;

  // Oblique aerial perspective projection
  const depth = 1.65 + ry * Math.sin(PLANE_TILT) + nd.z * 0.4;
  const scale = (minDim * 1.48) / Math.max(0.55, depth);
  return {
    x: width * 0.5 + rx * scale,
    y: height * 0.5 + ry * Math.cos(PLANE_TILT) * scale * 0.92,
    weight: nd.weight,
    tintSlot: nd.tintSlot
  };
}

function drawDustField(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  // Strictly tiny bright point() star dust—zero curves or filled polygons
  for (let i = 0; i < dust.length; i++) {
    const dt = dust[i];
    if (!IS_PAUSED) {
      dt.x = (((dt.x + dt.dx) % 1) + 1) % 1;
      dt.y = (((dt.y + dt.dy) % 1) + 1) % 1;
    }
    const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(frameCount * dt.twRate + dt.twPhase));
    const col = dt.warm ? accRgb : aRgb;
    stroke(
      isPureBW ? 255 : col[0],
      isPureBW ? 255 : col[1],
      isPureBW ? 255 : col[2],
      constrain(tw * 125 * glow, 0, 255)
    );
    strokeWeight(tw > 0.75 ? 2.0 : 1.1);
    point(dt.x * width, dt.y * height);
  }
}

function drawStarNode(x, y, intensity, colRgb, hiRgb, isPureBW, glow) {
  // Crisp bright point + razor-sharp crossed straight hairline glints (zero curves/polygons)
  const arm = (5.0 + intensity * 14.0) * (0.85 + 0.3 * glow);
  if (isPureBW) {
    stroke(255, 255, 255, constrain(190 + intensity * 65, 0, 255));
    strokeWeight(1.0);
    line(x - arm, y, x + arm, y);
    line(x, y - arm, x, y + arm);
    strokeWeight(3.0);
    point(x, y);
    return;
  }

  // Soft wide crosshair glow
  stroke(colRgb[0], colRgb[1], colRgb[2], constrain((42 + 78 * intensity) * glow, 0, 255));
  strokeWeight(4.2);
  line(x - arm * 0.72, y, x + arm * 0.72, y);
  line(x, y - arm * 0.72, x, y + arm * 0.72);

  // Crisp bright crossed spikes
  stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain((140 + 115 * intensity) * glow, 0, 255));
  strokeWeight(1.05);
  line(x - arm, y, x + arm, y);
  line(x, y - arm, x, y + arm);

  // Hot star point center
  stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain(255 * glow, 0, 255));
  strokeWeight(3.6 + intensity * 1.8);
  point(x, y);
}

function draw() {
  if (!IS_PAUSED) {
    phase += DRIFT_SPEED;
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

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  drawDustField(pal, glow);

  const projected = nodes.map(projectNode);

  // Infinite straight glowing sightline rays shooting beyond all four canvas edges
  for (let i = 0; i < rays.length; i++) {
    const r = rays[i];
    const p1 = projected[r.a];
    const p2 = projected[r.b];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) continue;

    const ux = dx / dist;
    const uy = dy / dist;
    const sx = p1.x - ux * RAY_REACH;
    const sy = p1.y - uy * RAY_REACH;
    const ex = p1.x + ux * RAY_REACH;
    const ey = p1.y + uy * RAY_REACH;

    const pulse = 0.5 + 0.5 * Math.sin(phase * 3.8 + r.pulseOff);
    const flare = Math.pow(pulse, 4.0);
    const baseCol = r.accent ? accRgb : mixRgb(aRgb, bRgb, 0.25);

    if (isPureBW) {
      stroke(255, 255, 255, 115 + flare * 140);
      strokeWeight(0.8 + flare * 0.9);
      line(sx, sy, ex, ey);
    } else {
      // Wide faint laser bloom
      stroke(baseCol[0], baseCol[1], baseCol[2], constrain((14 + flare * 38) * glow * r.weight, 0, 255));
      strokeWeight(6.5 + flare * 5.0);
      line(sx, sy, ex, ey);

      // Mid saturated hairline
      stroke(baseCol[0], baseCol[1], baseCol[2], constrain((46 + flare * 88) * glow * r.weight, 0, 255));
      strokeWeight(1.8 + flare * 1.4);
      line(sx, sy, ex, ey);

      // Razor-sharp ivory-white core
      stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain((85 + flare * 165) * glow * r.weight, 0, 255));
      strokeWeight(0.75 + flare * 0.7);
      line(sx, sy, ex, ey);
    }
  }

  // Tiny bright star nodes anchored at projected cairn points
  for (let i = 0; i < projected.length; i++) {
    const pn = projected[i];
    const glint = 0.45 + 0.55 * Math.sin(frameCount * 0.045 + i * 1.7);
    const col = pn.tintSlot === 0 ? aRgb : accRgb;
    drawStarNode(pn.x, pn.y, glint * pn.weight * 0.75, col, hiRgb, isPureBW, glow);
  }

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-15-horizon-laser-grid-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Drag canvas     : Rotate & tilt sightlines",
    "Wheel           : Drift speed & reverse",
    "Space           : Pause / resume",
    "P               : Node density (10/14/18/24)",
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
    NODE_INDEX = (NODE_INDEX + 1) % NODE_OPTIONS.length;
    buildField();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    NODE_INDEX = 1;
    GLOW_INDEX = 1;
    DRIFT_SPEED = 0.0045;
    PLANE_TILT = 0.28;
    PLANE_ROT = 0.0;
    IS_PAUSED = false;
    buildField();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
