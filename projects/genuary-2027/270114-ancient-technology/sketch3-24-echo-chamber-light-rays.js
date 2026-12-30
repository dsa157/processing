/**
 * Sketch 3-24: Echo Chamber Light Rays
 * Pure contemporary glowing abstract artwork inspired by the acoustic focus of
 * a Maya corbelled vault. Multi-bounce specular light rays fire rhythmically
 * from a floating focal orb inside an invisible stepped trapezoidal void
 * outlined solely by incandescent caustic sparks where rays strike its walls.
 *
 * Version: 2026.12.30.13.58.24
 */

// --- Global Parameters ---
const SEED = 20270324; // default: 20270324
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
const TECH_SUMMARY = "Maya corbelled vaults stepped cantilevered masonry inward to form tall reverberant chambers that focus sound upward."; // default: concise tech summary

// Vault & ray-bounce parameters
const BOUNCE_OPTIONS = [3, 5, 7]; // default: [3, 5, 7]
let BOUNCE_INDEX = 1; // default: 1
const GLOW_LEVELS = [0.65, 1.0, 1.4]; // default: [0.65, 1.0, 1.4]
let GLOW_INDEX = 1; // default: 1
const RAY_COUNT = 26; // default: 26
const VAULT_STEPS = 7; // default: 7
const ORB_SWING_SPEED = 0.014; // default: 0.014
const SPARK_MAX = 260; // default: 260
const RAY_ROT_SPEED = 0.0045; // default: 0.0045
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, hotStart, deepBounce, midAccent, highlight]
const PALETTES = [
  // 0: Maya Gold & Magenta Indigo
  ["#050409", "#FFD97D", "#5E2A9E", "#FF4FA3", "#FFF7DE"],
  // 1: Cenote Cyan & Electric Violet
  ["#04070D", "#6BF7FF", "#3436A8", "#C870FF", "#EDFEFF"],
  // 2: Obsidian Amber & Crimson
  ["#080405", "#FFBC6B", "#7A1634", "#FF5468", "#FFF2DF"],
  // 3: Jade Pulse & Sapphire
  ["#040908", "#7CFFCB", "#1A3D82", "#4DE1FF", "#EBFFF7"],
  // 4: Lunar Silver & Coral
  ["#05060A", "#A8E0FF", "#3A316E", "#FF7F6B", "#F5FAFF"],
  // 5: Grayscale
  ["#090909", "#E0E0E0", "#5C5C5C", "#B0B0B0", "#FFFFFF"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let vaultWalls = [];
let causticNodes = [];
let orbX = 0;
let orbY = 0;
let manualOrb = false;
let orbPhase = 0;
let rayOffsetAng = 0;
let isDragging = false;
let pulseBoost = 0;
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

function buildVault() {
  vaultWalls = [];
  const cx = width * 0.5;
  const bottomY = height * 0.89;
  const topY = height * 0.11;
  const vaultH = bottomY - topY;
  const baseHalfW = min(width * 0.42, height * 0.36);
  const topHalfW = baseHalfW * 0.2;
  const stepH = vaultH / VAULT_STEPS;

  // Build invisible stepped corbelled walls symmetrically
  const leftPts = [];
  const rightPts = [];

  for (let i = 0; i <= VAULT_STEPS; i++) {
    const t = i / VAULT_STEPS;
    const hw = lerp(baseHalfW, topHalfW, Math.pow(t, 1.08));
    const y = bottomY - i * stepH;
    if (i > 0) {
      const prevY = bottomY - (i - 1) * stepH;
      leftPts.push({ x: cx - hw, y: prevY });
      rightPts.push({ x: cx + hw, y: prevY });
    }
    leftPts.push({ x: cx - hw, y: y });
    rightPts.push({ x: cx + hw, y: y });
  }

  const addSeg = function (p1, p2) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const segLen = Math.hypot(dx, dy) || 1;
    vaultWalls.push({
      ax: p1.x,
      ay: p1.y,
      bx: p2.x,
      by: p2.y,
      nx: -dy / segLen,
      ny: dx / segLen
    });
  };

  for (let i = 0; i < leftPts.length - 1; i++) {
    addSeg(leftPts[i], leftPts[i + 1]);
  }
  for (let i = 0; i < rightPts.length - 1; i++) {
    addSeg(rightPts[i], rightPts[i + 1]);
  }
  // Top capstone and bottom floor
  addSeg(leftPts[leftPts.length - 1], rightPts[rightPts.length - 1]);
  addSeg(leftPts[0], rightPts[0]);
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

  buildVault();
  orbX = width * 0.5;
  orbY = height * 0.62;
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    buildVault();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  buildVault();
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
  manualOrb = true;
  orbX = constrain(mouseX, width * 0.25, width * 0.75);
  orbY = constrain(mouseY, height * 0.22, height * 0.82);
  pulseBoost = 1.0;
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  orbX = constrain(mouseX, width * 0.25, width * 0.75);
  orbY = constrain(mouseY, height * 0.22, height * 0.82);
}

function mouseReleased() {
  isDragging = false;
}

function hitVault(ox, oy, dx, dy) {
  let closest = null;
  for (let i = 0; i < vaultWalls.length; i++) {
    const seg = vaultWalls[i];
    const sx = seg.bx - seg.ax;
    const sy = seg.by - seg.ay;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-8) continue;
    const qpx = seg.ax - ox;
    const qpy = seg.ay - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t > 0.5 && u >= 0 && u <= 1) {
      if (!closest || t < closest.t) {
        closest = {
          t: t,
          x: ox + t * dx,
          y: oy + t * dy,
          nx: seg.nx,
          ny: seg.ny
        };
      }
    }
  }
  return closest;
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
  const pal = getPal();
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const maxBounces = BOUNCE_OPTIONS[BOUNCE_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  if (!IS_PAUSED) {
    orbPhase += ORB_SWING_SPEED;
    rayOffsetAng += RAY_ROT_SPEED;
    pulseBoost *= 0.92;
  }

  if (!manualOrb) {
    orbX = width * 0.5 + Math.sin(orbPhase * 1.3) * min(width, height) * 0.08;
    orbY = height * 0.62 + Math.cos(orbPhase * 0.85) * height * 0.14;
  }

  if (isPureBW) {
    background(bgRgb[0], bgRgb[1], bgRgb[2]);
  } else {
    noStroke();
    fill(bgRgb[0], bgRgb[1], bgRgb[2], INVERT_BG ? 255 : 46);
    rect(0, 0, width, height);
  }

  // Deep atmospheric glow inside vault core
  if (!isPureBW) {
    const ctx = drawingContext;
    ctx.save();
    ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";
    const gOrb = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, min(width, height) * 0.34);
    gOrb.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + ((0.45 + pulseBoost * 0.35) * glow) + ")");
    gOrb.addColorStop(0.24, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.24 * glow) + ")");
    gOrb.addColorStop(0.65, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.12 * glow) + ")");
    gOrb.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gOrb;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Trace multi-bounce specular rays
  if (!isPureBW && !INVERT_BG) blendMode(ADD);

  const pulseWave = 0.72 + 0.28 * Math.sin(orbPhase * 3.8) + pulseBoost * 0.6;
  for (let r = 0; r < RAY_COUNT; r++) {
    const baseAng = rayOffsetAng + (r / RAY_COUNT) * TWO_PI;
    let ox = orbX;
    let oy = orbY;
    let dx = Math.cos(baseAng);
    let dy = Math.sin(baseAng);

    for (let b = 0; b < maxBounces; b++) {
      const hit = hitVault(ox, oy, dx, dy);
      if (!hit) break;

      const frac = b / max(1, maxBounces);
      const colStage = frac < 0.5
        ? mixRgb(aRgb, accRgb, frac * 2)
        : mixRgb(accRgb, bRgb, (frac - 0.5) * 2);
      const fade = Math.pow(0.74, b) * pulseWave;

      if (isPureBW) {
        stroke(INVERT_BG ? 0 : 255, constrain(220 * fade, 35, 255));
        strokeWeight(max(0.6, 1.8 - b * 0.25));
        line(ox, oy, hit.x, hit.y);
      } else {
        // Multi-pass additive laser ray
        stroke(colStage[0], colStage[1], colStage[2], constrain(36 * fade * glow, 0, 140));
        strokeWeight(4.8 * (1 - frac * 0.45));
        line(ox, oy, hit.x, hit.y);

        stroke(b === 0 ? hiRgb[0] : colStage[0], b === 0 ? hiRgb[1] : colStage[1], b === 0 ? hiRgb[2] : colStage[2], constrain(165 * fade * glow, 0, 255));
        strokeWeight(max(0.7, 1.5 - b * 0.16));
        line(ox, oy, hit.x, hit.y);
      }

      // Deposit caustic spark node on wall strike (reveals invisible vault!)
      if (causticNodes.length < SPARK_MAX) {
        causticNodes.push({
          x: hit.x,
          y: hit.y,
          life: 1.0,
          decay: random(0.025, 0.055),
          sz: (1.9 + (1 - frac) * 2.2) * (1 + pulseBoost * 0.4),
          rgb: colStage
        });
      }

      // Specular reflection
      let dot = dx * hit.nx + dy * hit.ny;
      let rx = dx - 2 * dot * hit.nx;
      let ry = dy - 2 * dot * hit.ny;
      const rLen = Math.hypot(rx, ry) || 1;
      dx = rx / rLen;
      dy = ry / rLen;
      ox = hit.x + dx * 0.8;
      oy = hit.y + dy * 0.8;
    }
  }

  // Render twinkling caustic nodes outlining the stepped vault silhouette
  noStroke();
  for (let i = causticNodes.length - 1; i >= 0; i--) {
    const cn = causticNodes[i];
    if (!IS_PAUSED) cn.life -= cn.decay;
    if (cn.life <= 0) {
      causticNodes.splice(i, 1);
      continue;
    }
    if (isPureBW) {
      fill(INVERT_BG ? 0 : 255, cn.life * 240);
      ellipse(cn.x, cn.y, cn.sz, cn.sz);
    } else {
      fill(cn.rgb[0], cn.rgb[1], cn.rgb[2], cn.life * 80 * glow);
      ellipse(cn.x, cn.y, cn.sz * 3.8, cn.sz * 3.8);
      fill(hiRgb[0], hiRgb[1], hiRgb[2], cn.life * 235);
      ellipse(cn.x, cn.y, cn.sz, cn.sz);
    }
  }

  // Central focal emitter orb
  if (isPureBW) {
    fill(INVERT_BG ? 0 : 255);
    ellipse(orbX, orbY, 12, 12);
  } else {
    fill(aRgb[0], aRgb[1], aRgb[2], 95 * glow);
    ellipse(orbX, orbY, 34 + pulseBoost * 18, 34 + pulseBoost * 18);
    fill(hiRgb[0], hiRgb[1], hiRgb[2], 245);
    ellipse(orbX, orbY, 10 + pulseBoost * 5, 10 + pulseBoost * 5);
  }

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-24-echo-chamber-light-rays-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click / Drag : Move orb & trigger pulse",
    "K            : Ray bounce depth (3/5/7)",
    "B            : Glow level (low/mid/high)",
    "C            : Cycle 7 palettes",
    "I            : Invert background",
    "Space        : Pause / resume rays",
    "R            : Reset auto orbit & defaults",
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
  stroke(255, 217, 125, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(255, 217, 125);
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

  stroke(255, 217, 125, 75);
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
  } else if (key === "k" || key === "K") {
    BOUNCE_INDEX = (BOUNCE_INDEX + 1) % BOUNCE_OPTIONS.length;
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    manualOrb = false;
    BOUNCE_INDEX = 1;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    causticNodes = [];
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
