/**
 * Sketch 3-11: Fractured Core Constellation (Abstract)
 * Contemporary glowing abstract artwork inspired by Sumerian clay bullae.
 * An organic dark-matter polygon shell is cleaved slowly by molten fissure
 * lines via recursive chord splitting (zero Voronoi). As glowing shards drift
 * apart asymmetrically, radiant floating Suprematist light tokens—triangles,
 * discs, rings, and slender bars—emerge with radial halo blooms and fine
 * mineral stardust across empty space.
 *
 * Version: 2026.12.30.13.58.11
 */

// --- Global Parameters ---
const SEED = 20270311; // default: 20270311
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
const TECH_SUMMARY = "Sumerian clay bullae sealed stamped accounting tokens inside hollow shells that were broken open to audit trades."; // default: brief summary

// Core fracture & constellation parameters
const DEPTH_OPTIONS = [3, 4, 5, 6]; // default: [3, 4, 5, 6]
let DEPTH_INDEX = 1; // default: 1 (depth 4)
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: [0.65, 1.0, 1.45]
let GLOW_INDEX = 1; // default: 1
let IS_PAUSED = false; // default: false
const SHELL_VERTICES = 28; // default: 28
const SHELL_RAD_RATIO = 0.28; // default: 0.28
const TOKEN_COUNT = 11; // default: 11
const STARDUST_COUNT = 110; // default: 110
const AMBIENT_MOTES = 70; // default: 70
const AUTO_BREATH_SPEED = 0.0085; // default: 0.0085
const MIN_SPLIT_AREA = 650; // default: 650
let FRACTURE_APERTURE = 0.42; // default: 0.42
let MANUAL_APERTURE = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, coreA, coreB, glowAccent, highlight]
const PALETTES = [
  // 0: Volcanic Obsidian & Molten Amber
  ["#070609", "#FF9A3C", "#6E2E4A", "#3AE6FF", "#FFF0C7"],
  // 1: Midnight Sapphire & Rose Quartz
  ["#050712", "#FF6B9D", "#2E4FB8", "#5CE8D4", "#FFE0EC"],
  // 2: Abyssal Slate & Solar Gold
  ["#05080B", "#FFD152", "#1B6B7A", "#FF5C5C", "#FFF6D6"],
  // 3: Deep Plum & Bioluminescent Mint
  ["#08040C", "#6EFFB8", "#5C2A9D", "#FF8E53", "#DCFFF0"],
  // 4: Smoked Charcoal & Glacier Cyan
  ["#06070A", "#5CE1FF", "#2F4878", "#E3A8FF", "#E0F8FF"],
  // 5: Grayscale
  ["#0A0A0A", "#E0E0E0", "#555555", "#FFFFFF", "#F2F2F2"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let phase = 0;
let seedOffset = 0;
let shards = [];
let tokens = [];
let stardust = [];
let ambientMotes = [];
let isDragging = false;
let dragStartX = 0;
let dragStartAperture = 0.42;
let breathPhase = 0;
let wheelCooldown = 0;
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

function polyArea(pts) {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(sum) * 0.5;
}

function polyCentroid(pts) {
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < pts.length; i++) {
    sx += pts[i].x;
    sy += pts[i].y;
  }
  const count = Math.max(1, pts.length);
  return { x: sx / count, y: sy / count };
}

function clipConvexByLine(pts, ox, oy, nx, ny, keepPositive) {
  const out = [];
  const sign = keepPositive ? 1 : -1;
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const prev = pts[(i + pts.length - 1) % pts.length];
    const dc = ((curr.x - ox) * nx + (curr.y - oy) * ny) * sign;
    const dp = ((prev.x - ox) * nx + (prev.y - oy) * ny) * sign;
    if (dc >= 0) {
      if (dp < 0) {
        const t = dp / (dp - dc);
        out.push({
          x: prev.x + t * (curr.x - prev.x),
          y: prev.y + t * (curr.y - prev.y)
        });
      }
      out.push({ x: curr.x, y: curr.y });
    } else if (dp >= 0) {
      const t = dp / (dp - dc);
      out.push({
        x: prev.x + t * (curr.x - prev.x),
        y: prev.y + t * (curr.y - prev.y)
      });
    }
  }
  return out;
}

function recursiveChordSplit(pts, depth, outList) {
  if (depth <= 0 || pts.length < 3 || polyArea(pts) < MIN_SPLIT_AREA) {
    const c = polyCentroid(pts);
    const localPts = pts.map(function (p) {
      return { x: p.x - c.x, y: p.y - c.y };
    });
    const dist = Math.hypot(c.x, c.y);
    const dirAng = Math.atan2(c.y, c.x) + random(-0.28, 0.28);
    outList.push({
      cx: c.x,
      cy: c.y,
      pts: localPts,
      dirX: Math.cos(dirAng),
      dirY: Math.sin(dirAng),
      driftMul: 0.45 + (dist / 140) * random(0.65, 1.35),
      spin: random(-0.48, 0.48),
      glowWeight: random(0.55, 1.15),
      grainSeed: random(1000)
    });
    return;
  }

  const c = polyCentroid(pts);
  // Find longest bounding chord axis for natural mineral cleavage
  let maxDist = 0;
  let bestAng = random(TWO_PI);
  for (let i = 0; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - c.x, pts[i].y - c.y);
    if (d > maxDist) {
      maxDist = d;
      bestAng = Math.atan2(pts[i].y - c.y, pts[i].x - c.x);
    }
  }
  const splitAng = bestAng + HALF_PI + random(-0.42, 0.42);
  const nx = Math.cos(splitAng);
  const ny = Math.sin(splitAng);
  const jitter = maxDist * random(-0.22, 0.22);
  const ox = c.x + nx * jitter;
  const oy = c.y + ny * jitter;

  const sideA = clipConvexByLine(pts, ox, oy, nx, ny, true);
  const sideB = clipConvexByLine(pts, ox, oy, nx, ny, false);

  if (sideA.length >= 3 && sideB.length >= 3 && polyArea(sideA) > 120 && polyArea(sideB) > 120) {
    recursiveChordSplit(sideA, depth - 1, outList);
    recursiveChordSplit(sideB, depth - 1, outList);
  } else {
    recursiveChordSplit(pts, 0, outList);
  }
}

function buildSculpture() {
  randomSeed(SEED + seedOffset);
  noiseSeed(SEED + seedOffset);

  const minDim = Math.min(width, height);
  const baseRad = minDim * SHELL_RAD_RATIO;

  // Build organic convex dark-matter clay envelope shell
  const shellPts = [];
  for (let i = 0; i < SHELL_VERTICES; i++) {
    const ang = (i / SHELL_VERTICES) * TWO_PI;
    const nVal = noise(Math.cos(ang) * 1.4 + 4.2, Math.sin(ang) * 1.4 + 7.1);
    const r = baseRad * (0.86 + nVal * 0.24);
    // Slightly asymmetric egg-like ancient bulla silhouette
    const sx = Math.cos(ang) * r * 1.06;
    const sy = Math.sin(ang) * r * 0.94;
    shellPts.push({ x: sx, y: sy });
  }

  shards = [];
  recursiveChordSplit(shellPts, DEPTH_OPTIONS[DEPTH_INDEX], shards);

  // Suprematist floating light tokens emerging from inside the fractured shell
  const kinds = ["tri", "disc", "ring", "bar"];
  tokens = [];
  for (let i = 0; i < TOKEN_COUNT; i++) {
    const ang = (i / TOKEN_COUNT) * TWO_PI + random(-0.3, 0.3);
    const rFrac = random(0.18, 0.92);
    tokens.push({
      kind: kinds[i % kinds.length],
      ang: ang,
      rBase: baseRad * rFrac,
      driftExtra: baseRad * random(0.42, 1.08),
      rot: random(TWO_PI),
      rotSpd: random(-0.4, 0.4),
      size: baseRad * random(0.085, 0.19),
      bobOff: random(TWO_PI),
      tintSlot: i % 3
    });
  }

  stardust = [];
  for (let j = 0; j < STARDUST_COUNT; j++) {
    const ang = random(TWO_PI);
    stardust.push({
      ang: ang,
      radFrac: random(0.05, 1.35),
      size: random(1.0, 3.2),
      speed: random(0.35, 1.25),
      phaseOff: random(TWO_PI),
      tintSlot: random() < 0.4 ? 1 : 0
    });
  }

  ambientMotes = [];
  for (let k = 0; k < AMBIENT_MOTES; k++) {
    ambientMotes.push({
      xNorm: random(0.02, 0.98),
      yNorm: random(0.02, 0.98),
      size: random(1.0, 2.8),
      phaseOff: random(TWO_PI),
      driftX: random(-0.008, 0.008),
      driftY: random(-0.012, -0.003)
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

  buildSculpture();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    buildSculpture();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  buildSculpture();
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
  dragStartAperture = FRACTURE_APERTURE;
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  const dx = mouseX - dragStartX;
  if (Math.abs(dx) > 4) {
    MANUAL_APERTURE = true;
    FRACTURE_APERTURE = constrain(dragStartAperture + dx / (width * 0.55), 0.0, 1.0);
  }
}

function syncBreathPhaseFromAperture() {
  const norm = constrain((FRACTURE_APERTURE - 0.06) / 0.88, 0, 1);
  const wave = Math.pow(norm, 1 / 1.15);
  breathPhase = Math.acos(constrain(1 - 2 * wave, -1, 1));
}

function mouseReleased(event) {
  if (isDragging && Math.abs(mouseX - dragStartX) <= 4 && isOnCanvas(event)) {
    seedOffset += 17;
    buildSculpture();
  } else if (isDragging && MANUAL_APERTURE) {
    MANUAL_APERTURE = false;
    syncBreathPhaseFromAperture();
  }
  isDragging = false;
}

function mouseWheel(event) {
  if (!isOnCanvas(event)) return;
  MANUAL_APERTURE = true;
  wheelCooldown = 40;
  FRACTURE_APERTURE = constrain(FRACTURE_APERTURE - event.delta * 0.0008, 0.0, 1.0);
  syncBreathPhaseFromAperture();
  return false;
}

function drawBackdrop(pal, glow, aperture) {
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

  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxR = Math.max(width, height) * 0.62;

  const g1 = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxR);
  g1.addColorStop(0, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + ((0.18 + 0.24 * aperture) * glow) + ")");
  g1.addColorStop(0.45, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.14 * glow) + ")");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const g2 = ctx.createRadialGradient(
    cx + Math.cos(phase * 0.4) * width * 0.14,
    cy - Math.sin(phase * 0.35) * height * 0.12,
    4,
    cx,
    cy,
    maxR * 0.55
  );
  g2.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.12 * glow * (0.4 + 0.6 * aperture)) + ")");
  g2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawAmbientMotes(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noStroke();
  for (let i = 0; i < ambientMotes.length; i++) {
    const mt = ambientMotes[i];
    const x = (((mt.xNorm + phase * mt.driftX) % 1) + 1) % 1 * width;
    const y = (((mt.yNorm + phase * mt.driftY) % 1) + 1) % 1 * height;
    const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(frameCount * 0.045 + mt.phaseOff));
    const col = i % 3 === 0 ? aRgb : hiRgb;
    fill(
      isPureBW ? 255 : col[0],
      isPureBW ? 255 : col[1],
      isPureBW ? 255 : col[2],
      constrain(tw * 95 * glow, 0, 255)
    );
    ellipse(x, y, mt.size, mt.size);
  }
}

function drawCoreStardust(pal, glow, aperture) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const minDim = Math.min(width, height);
  const baseRad = minDim * SHELL_RAD_RATIO;
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noStroke();
  for (let i = 0; i < stardust.length; i++) {
    const st = stardust[i];
    const wave = (((phase * 0.28 * st.speed + st.phaseOff / TWO_PI) % 1) + 1) % 1;
    const rad = baseRad * (0.18 + aperture * 1.15 * wave + st.radFrac * 0.42 * aperture);
    const x = Math.cos(st.ang + Math.sin(phase * 0.3 + st.phaseOff) * 0.12) * rad;
    const y = Math.sin(st.ang + Math.cos(phase * 0.3 + st.phaseOff) * 0.12) * rad;
    const fade = Math.sin(wave * PI) * (0.25 + 0.75 * aperture);
    const col = st.tintSlot === 0 ? aRgb : accRgb;

    fill(
      isPureBW ? 255 : col[0],
      isPureBW ? 255 : col[1],
      isPureBW ? 255 : col[2],
      constrain(fade * 175 * glow, 0, 255)
    );
    ellipse(x, y, st.size * (0.7 + 0.5 * fade), st.size * (0.7 + 0.5 * fade));

    if (!isPureBW && fade > 0.65) {
      fill(hiRgb[0], hiRgb[1], hiRgb[2], constrain((fade - 0.5) * 210 * glow, 0, 255));
      ellipse(x, y, st.size * 0.55, st.size * 0.55);
    }
  }
}

function drawSuprematistTokens(pal, glow, aperture) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const ctx = drawingContext;

  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    const spread = tk.rBase * (0.28 + 0.72 * aperture) + tk.driftExtra * aperture;
    const bob = Math.sin(phase * 1.15 + tk.bobOff) * 7.5 * (0.3 + 0.7 * aperture);
    const tx = Math.cos(tk.ang + phase * 0.08) * spread;
    const ty = Math.sin(tk.ang + phase * 0.08) * spread + bob;
    const vis = constrain(0.18 + aperture * 0.92, 0, 1);
    const col = tk.tintSlot === 0 ? aRgb : (tk.tintSlot === 1 ? accRgb : hiRgb);

    push();
    translate(tx, ty);
    rotate(tk.rot + phase * tk.rotSpd);

    // Volumetric radial halo behind each token
    if (!isPureBW && !INVERT_BG) {
      const hr = tk.size * 2.25;
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, hr);
      gr.addColorStop(0, "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + (0.42 * vis * glow) + ")");
      gr.addColorStop(0.45, "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + (0.12 * vis * glow) + ")");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(0, 0, hr, 0, TWO_PI);
      ctx.fill();
    }

    const strokeAlpha = isPureBW ? 255 * vis : constrain(235 * vis * glow, 0, 255);
    const fillAlpha = isPureBW ? 230 * vis : constrain(155 * vis * glow, 0, 255);

    if (tk.kind === "tri") {
      const r = tk.size * 0.85;
      noStroke();
      fill(isPureBW ? 255 : col[0], isPureBW ? 255 : col[1], isPureBW ? 255 : col[2], fillAlpha * 0.65);
      triangle(0, -r, r * 0.88, r * 0.62, -r * 0.88, r * 0.62);
      noFill();
      stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], strokeAlpha);
      strokeWeight(1.5);
      triangle(0, -r, r * 0.88, r * 0.62, -r * 0.88, r * 0.62);
    } else if (tk.kind === "disc") {
      noStroke();
      fill(isPureBW ? 255 : col[0], isPureBW ? 255 : col[1], isPureBW ? 255 : col[2], fillAlpha * 0.8);
      ellipse(0, 0, tk.size * 0.92, tk.size * 0.92);
      fill(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], strokeAlpha);
      ellipse(0, 0, tk.size * 0.36, tk.size * 0.36);
    } else if (tk.kind === "ring") {
      noFill();
      stroke(isPureBW ? 255 : col[0], isPureBW ? 255 : col[1], isPureBW ? 255 : col[2], strokeAlpha * 0.45);
      strokeWeight(5.2);
      ellipse(0, 0, tk.size * 1.12, tk.size * 1.12);
      stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], strokeAlpha);
      strokeWeight(1.7);
      ellipse(0, 0, tk.size * 1.12, tk.size * 1.12);
    } else {
      rectMode(CENTER);
      noStroke();
      fill(isPureBW ? 255 : col[0], isPureBW ? 255 : col[1], isPureBW ? 255 : col[2], fillAlpha * 0.55);
      rect(0, 0, tk.size * 1.65, tk.size * 0.24, 3);
      noFill();
      stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], strokeAlpha);
      strokeWeight(1.25);
      rect(0, 0, tk.size * 1.65, tk.size * 0.24, 3);
    }

    pop();
  }
}

function drawShellShards(pal, glow, aperture) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const minDim = Math.min(width, height);
  const maxDrift = minDim * 0.28;

  for (let i = 0; i < shards.length; i++) {
    const sh = shards[i];
    const drift = aperture * maxDrift * sh.driftMul;
    const tx = sh.cx + sh.dirX * drift;
    const ty = sh.cy + sh.dirY * drift;
    const rot = aperture * sh.spin + Math.sin(phase * 0.55 + sh.grainSeed) * 0.025 * aperture;

    push();
    translate(tx, ty);
    rotate(rot);

    // Heavy matte dark-matter silhouette body
    blendMode(BLEND);
    const bodyCol = mixRgb(bgRgb, bRgb, 0.22);
    fill(bodyCol[0], bodyCol[1], bodyCol[2], isPureBW ? 245 : 236);
    noStroke();
    beginShape();
    for (let j = 0; j < sh.pts.length; j++) {
      vertex(sh.pts[j].x, sh.pts[j].y);
    }
    endShape(CLOSE);

    // Subtle interior matte texture striation lines clipped visually near center
    if (!isPureBW) {
      stroke(hiRgb[0], hiRgb[1], hiRgb[2], 14);
      strokeWeight(0.8);
      for (let j = 0; j < sh.pts.length; j += 2) {
        const p = sh.pts[j];
        line(p.x * 0.25, p.y * 0.25, p.x * 0.72, p.y * 0.72);
      }
    }

    // Incandescent molten fissure edges (multi-pass ADD glow)
    if (!isPureBW && !INVERT_BG) {
      blendMode(ADD);
    }

    const edgeGlow = sh.glowWeight * (0.65 + 0.55 * (1 - Math.abs(aperture - 0.35)));
    noFill();

    if (isPureBW) {
      stroke(255, 255, 255, 235);
      strokeWeight(1.4);
      beginShape();
      for (let j = 0; j < sh.pts.length; j++) {
        vertex(sh.pts[j].x, sh.pts[j].y);
      }
      endShape(CLOSE);
    } else {
      // Wide molten outer bloom
      stroke(aRgb[0], aRgb[1], aRgb[2], constrain(46 * edgeGlow * glow, 0, 255));
      strokeWeight(9.5);
      beginShape();
      for (let j = 0; j < sh.pts.length; j++) {
        vertex(sh.pts[j].x, sh.pts[j].y);
      }
      endShape(CLOSE);

      // Mid saturated rim
      stroke(aRgb[0], aRgb[1], aRgb[2], constrain(135 * edgeGlow * glow, 0, 255));
      strokeWeight(3.2);
      beginShape();
      for (let j = 0; j < sh.pts.length; j++) {
        vertex(sh.pts[j].x, sh.pts[j].y);
      }
      endShape(CLOSE);

      // Crisp incandescent core rim
      stroke(hiRgb[0], hiRgb[1], hiRgb[2], constrain(215 * edgeGlow * glow, 0, 255));
      strokeWeight(1.15);
      beginShape();
      for (let j = 0; j < sh.pts.length; j++) {
        vertex(sh.pts[j].x, sh.pts[j].y);
      }
      endShape(CLOSE);
    }

    pop();
  }
}

function draw() {
  if (!IS_PAUSED) {
    phase += AUTO_BREATH_SPEED * 2.2;
    if (wheelCooldown > 0) {
      wheelCooldown--;
      if (wheelCooldown === 0 && !isDragging) {
        MANUAL_APERTURE = false;
      }
    }
    if (!MANUAL_APERTURE && !isDragging) {
      breathPhase += AUTO_BREATH_SPEED * 2.2 * 0.52;
      const wave = 0.5 - 0.5 * Math.cos(breathPhase);
      FRACTURE_APERTURE = 0.06 + 0.88 * Math.pow(wave, 1.15);
    }
  }

  const pal = getPal();
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawBackdrop(pal, glow, FRACTURE_APERTURE);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }
  drawAmbientMotes(pal, glow);
  blendMode(BLEND);

  push();
  translate(width * 0.5, height * 0.5);

  // Soft core inner plasma bloom revealed as shell fractures open
  if (!isPureBW && !INVERT_BG) {
    const ctx = drawingContext;
    const aRgb = hexRgb(pal.a);
    const hiRgb = hexRgb(pal.hi);
    const coreR = Math.min(width, height) * (0.14 + 0.28 * FRACTURE_APERTURE);
    const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, coreR);
    cg.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + (0.62 * glow * (0.25 + 0.75 * FRACTURE_APERTURE)) + ")");
    cg.addColorStop(0.35, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.34 * glow) + ")");
    cg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  // Radiant drifting Suprematist tokens & mineral stardust behind/between shards
  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }
  drawCoreStardust(pal, glow, FRACTURE_APERTURE);
  drawSuprematistTokens(pal, glow, FRACTURE_APERTURE);
  blendMode(BLEND);

  // Matte fractured shell shards with molten fissure glow rims
  drawShellShards(pal, glow, FRACTURE_APERTURE);

  pop();
  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-11-fractured-core-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click canvas    : Re-fracture shell seed",
    "Drag horiz/wheel: Scrub fissure aperture",
    "Space           : Pause / resume",
    "P               : Shard depth (3/4/5/6)",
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
    DEPTH_INDEX = (DEPTH_INDEX + 1) % DEPTH_OPTIONS.length;
    buildSculpture();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    DEPTH_INDEX = 1;
    GLOW_INDEX = 1;
    MANUAL_APERTURE = false;
    FRACTURE_APERTURE = 0.42;
    seedOffset = 0;
    IS_PAUSED = false;
    buildSculpture();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
