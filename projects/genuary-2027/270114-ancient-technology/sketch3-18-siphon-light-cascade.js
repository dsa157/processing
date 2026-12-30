/**
 * Sketch 3-18: Siphon Light Cascade
 * Contemporary glowing abstract artwork inspired by Al-Jazari's water clocks.
 * Asymmetric rounded luminous vessels float across vertical void space,
 * linked by curved glowing filaments. Rising liquid fills each chamber until
 * tipping thresholds unleash incandescent siphon flushes pouring into lower
 * pools with bursting droplet flares.
 *
 * Version: 2026.12.30.13.58.18
 */

// --- Global Parameters ---
const SEED = 20270318; // default: 20270318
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
const TECH_SUMMARY = "Al-Jazari's water clocks used balanced siphons and float valves to discharge timed fluid pulses and drive automata."; // default: brief ancient tech explanation

// Siphon cascade parameters
const FILL_RATE_OPTIONS = [0.65, 1.0, 1.55]; // default: [0.65, 1.0, 1.55]
let FILL_RATE_INDEX = 1; // default: 1
const SIPHON_FLUSH_RATE = 0.017; // default: 0.017
const AMBIENT_MOTE_COUNT = 64; // default: 64
const GLOW_LEVELS = [0.65, 1.0, 1.4]; // default: [0.65, 1.0, 1.4]
let GLOW_INDEX = 1; // default: 1
let IS_PAUSED = false; // default: false

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, fluidA, fluidB, flushAccent, highlight]
const PALETTES = [
  // 0: Deep Sapphire & Liquid Amber
  ["#04070E", "#2ED8FF", "#1659B3", "#FFB74D", "#E8FCFF"],
  // 1: Obsidian Emerald & Coral Glow
  ["#040A09", "#3CF5B5", "#11786F", "#FF7B6B", "#EAFFF7"],
  // 2: Velvet Indigo & Rose Gold
  ["#07050F", "#9E7BFF", "#4735A8", "#FF9A8B", "#FFF0F5"],
  // 3: Charcoal Teal & Citrine
  ["#05080A", "#5CE1E6", "#1C6B82", "#E6FF5C", "#F6FFE0"],
  // 4: Midnight Plum & Glacier Pearl
  ["#08040A", "#FF6FA5", "#7B2869", "#8BE9FF", "#FFFFFF"],
  // 5: Grayscale
  ["#080808", "#CCCCCC", "#666666", "#FFFFFF", "#F4F4F4"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let vessels = [];
let pipes = [];
let droplets = [];
let ripples = [];
let ambientMotes = [];
let simTime = 0;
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

function initCascade() {
  vessels = [
    { nx: 0.44, ny: 0.16, nw: 0.25, nh: 0.125, level: 0.62, maxLevel: 0.94, flushing: false, trickle: 0.0046, phaseOff: 0.2, sparkles: [] },
    { nx: 0.27, ny: 0.39, nw: 0.22, nh: 0.145, level: 0.48, maxLevel: 0.92, flushing: false, trickle: 0.0014, phaseOff: 1.5, sparkles: [] },
    { nx: 0.69, ny: 0.43, nw: 0.24, nh: 0.135, level: 0.35, maxLevel: 0.93, flushing: false, trickle: 0.0019, phaseOff: 2.9, sparkles: [] },
    { nx: 0.47, ny: 0.66, nw: 0.28, nh: 0.145, level: 0.42, maxLevel: 0.92, flushing: false, trickle: 0.0008, phaseOff: 4.1, sparkles: [] },
    { nx: 0.50, ny: 0.87, nw: 0.46, nh: 0.105, level: 0.32, maxLevel: 0.90, flushing: false, trickle: 0.0, phaseOff: 5.3, sparkles: [] }
  ];

  for (let i = 0; i < vessels.length; i++) {
    const v = vessels[i];
    for (let s = 0; s < 10; s++) {
      v.sparkles.push({
        u: random(0.14, 0.86),
        v: random(0.1, 0.9),
        size: random(1.5, 3.8),
        phaseOff: random(TWO_PI),
        rate: random(0.6, 1.5)
      });
    }
  }

  pipes = [
    { fromIdx: 0, toIdx: 1, bend: -0.11, flow: 0 },
    { fromIdx: 0, toIdx: 2, bend: 0.12, flow: 0 },
    { fromIdx: 1, toIdx: 3, bend: -0.09, flow: 0 },
    { fromIdx: 2, toIdx: 3, bend: 0.09, flow: 0 },
    { fromIdx: 3, toIdx: 4, bend: 0.05, flow: 0 }
  ];

  droplets = [];
  ripples = [];
  ambientMotes = [];
  for (let i = 0; i < AMBIENT_MOTE_COUNT; i++) {
    ambientMotes.push({
      nx: random(0.08, 0.92),
      ny: random(0.06, 0.94),
      size: random(1.0, 2.9),
      driftY: random(-0.0006, -0.00018),
      phaseOff: random(TWO_PI),
      slot: random() < 0.35 ? 1 : 0
    });
  }
}

function getVesselBox(v) {
  const isTall = height > width * 1.25;
  const wScale = isTall ? 1.18 : 1.0;
  const vw = min(width * 0.72, width * v.nw * wScale);
  const vh = height * v.nh;
  const sway = sin(simTime * 0.55 + v.phaseOff) * 3.5;
  const cx = width * v.nx + sway;
  const cy = height * v.ny + cos(simTime * 0.42 + v.phaseOff) * 2.5;
  return { cx: cx, cy: cy, w: vw, h: vh, x: cx - vw * 0.5, y: cy - vh * 0.5 };
}

function getPipePoints(p) {
  const bFrom = getVesselBox(vessels[p.fromIdx]);
  const bTo = getVesselBox(vessels[p.toIdx]);
  const x0 = bFrom.cx + (bTo.cx > bFrom.cx ? bFrom.w * 0.3 : -bFrom.w * 0.3);
  const y0 = bFrom.y + bFrom.h * 0.86;
  const x3 = bTo.cx + (bFrom.cx > bTo.cx ? bTo.w * 0.22 : -bTo.w * 0.22);
  const y3 = bTo.y + bTo.h * (1 - vessels[p.toIdx].level * 0.78);
  const midY = (y0 + y3) * 0.5;
  const bendX = p.bend * width;
  return {
    x0: x0, y0: y0,
    x1: x0 + bendX, y1: midY - 12,
    x2: x3 + bendX * 0.35, y2: midY + 12,
    x3: x3, y3: y3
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

  initCascade();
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
  let nearestIdx = 0;
  let bestD = 1e9;
  for (let i = 0; i < vessels.length - 1; i++) {
    const b = getVesselBox(vessels[i]);
    const d = dist(mouseX, mouseY, b.cx, b.cy);
    if (d < bestD) {
      bestD = d;
      nearestIdx = i;
    }
  }
  const chosen = vessels[nearestIdx];
  chosen.level = max(chosen.level, 0.85);
  chosen.flushing = true;
}

function updateSimulation() {
  const rate = FILL_RATE_OPTIONS[FILL_RATE_INDEX];
  simTime += 0.025 * rate;

  // Fill vessels patiently; release siphon flush at tipping threshold
  for (let i = 0; i < vessels.length; i++) {
    const v = vessels[i];
    if (!v.flushing) {
      v.level += v.trickle * rate;
      if (v.level >= v.maxLevel) {
        if (i < vessels.length - 1) {
          v.flushing = true;
        } else {
          // Bottom reservoir gently drains back into cosmic void
          v.flushing = true;
        }
      }
    } else {
      const drain = SIPHON_FLUSH_RATE * rate * (i === vessels.length - 1 ? 0.55 : 1.0);
      v.level -= drain;
      if (v.level <= 0.14) {
        v.level = 0.14;
        v.flushing = false;
      }
    }
  }

  // Transfer glowing fluid through siphon filaments
  for (let i = 0; i < pipes.length; i++) {
    const p = pipes[i];
    const src = vessels[p.fromIdx];
    const dst = vessels[p.toIdx];
    const targetFlow = src.flushing ? 1.0 : 0.08;
    p.flow = lerp(p.flow, targetFlow, 0.14);

    if (src.flushing) {
      dst.level = min(1.0, dst.level + SIPHON_FLUSH_RATE * rate * (p.fromIdx === 0 ? 0.44 : 0.52));
      const pts = getPipePoints(p);
      if (random() < 0.72) {
        droplets.push({
          x: pts.x3 + random(-8, 8),
          y: pts.y3,
          vx: random(-2.1, 2.1),
          vy: random(-3.6, -1.0),
          life: 1.0,
          size: random(2.4, 5.8)
        });
      }
      if (random() < 0.25) {
        ripples.push({
          x: pts.x3,
          y: pts.y3,
          rx: 5,
          life: 0.9
        });
      }
    }
  }

  // Update splash droplet flares
  for (let i = droplets.length - 1; i >= 0; i--) {
    const d = droplets[i];
    d.vy += 0.14;
    d.x += d.vx;
    d.y += d.vy;
    d.life -= 0.028;
    if (d.life <= 0) droplets.splice(i, 1);
  }

  // Update pool ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.rx += 2.2;
    rp.life -= 0.032;
    if (rp.life <= 0) ripples.splice(i, 1);
  }
}

function drawBackdrop(pal, glow) {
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

  const g1 = ctx.createRadialGradient(width * 0.46, height * 0.28, 10, width * 0.5, height * 0.5, max(width, height) * 0.62);
  g1.addColorStop(0, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.28 * glow) + ")");
  g1.addColorStop(0.55, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.07 * glow) + ")");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const g2 = ctx.createRadialGradient(width * 0.5, height * 0.86, 8, width * 0.5, height * 0.84, width * 0.45);
  g2.addColorStop(0, "rgba(" + accRgb[0] + "," + accRgb[1] + "," + accRgb[2] + "," + (0.14 * glow) + ")");
  g2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawPipes(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noFill();
  for (let i = 0; i < pipes.length; i++) {
    const p = pipes[i];
    const pts = getPipePoints(p);
    const f = p.flow;

    if (!isPureBW) {
      stroke(
        lerp(aRgb[0], accRgb[0], f),
        lerp(aRgb[1], accRgb[1], f),
        lerp(aRgb[2], accRgb[2], f),
        constrain((26 + 90 * f) * glow, 0, 255)
      );
      strokeWeight(5 + 11 * f);
      bezier(pts.x0, pts.y0, pts.x1, pts.y1, pts.x2, pts.y2, pts.x3, pts.y3);

      stroke(
        lerp(aRgb[0], accRgb[0], f),
        lerp(aRgb[1], accRgb[1], f),
        lerp(aRgb[2], accRgb[2], f),
        constrain((65 + 140 * f) * glow, 0, 255)
      );
      strokeWeight(2 + 3.6 * f);
      bezier(pts.x0, pts.y0, pts.x1, pts.y1, pts.x2, pts.y2, pts.x3, pts.y3);
    }

    stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain((70 + 180 * f) * glow, 0, 255));
    strokeWeight(1.1 + 1.2 * f);
    bezier(pts.x0, pts.y0, pts.x1, pts.y1, pts.x2, pts.y2, pts.x3, pts.y3);

    // Traveling luminous pulses along active siphon filament
    if (f > 0.25) {
      noStroke();
      for (let k = 0; k < 4; k++) {
        const t = (((simTime * 1.45 + k * 0.25 + i * 0.13) % 1) + 1) % 1;
        const bx = bezierPoint(pts.x0, pts.x1, pts.x2, pts.x3, t);
        const by = bezierPoint(pts.y0, pts.y1, pts.y2, pts.y3, t);
        fill(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain(225 * f * glow, 0, 255));
        ellipse(bx, by, 4.5 + 3 * f, 4.5 + 3 * f);
      }
      noFill();
    }
  }
}

function drawVessels(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const ctx = drawingContext;

  for (let i = 0; i < vessels.length; i++) {
    const v = vessels[i];
    const b = getVesselBox(v);
    const cornerR = min(b.w, b.h) * 0.44;
    const isHot = v.flushing || v.level > 0.8;

    // Volumetric glow behind filled chamber
    if (!isPureBW) {
      const grad = ctx.createRadialGradient(b.cx, b.cy + b.h * 0.12, 4, b.cx, b.cy, b.w * 0.9);
      const glowRgb = isHot ? accRgb : aRgb;
      grad.addColorStop(0, "rgba(" + glowRgb[0] + "," + glowRgb[1] + "," + glowRgb[2] + "," + constrain((0.18 + 0.28 * v.level) * glow, 0, 1) + ")");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, b.w * 0.9, 0, TWO_PI);
      ctx.fill();
    }

    // Clip interior liquid level cleanly inside rounded light vessel
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, cornerR);
    ctx.clip();

    const liqH = b.h * constrain(v.level, 0.05, 0.98);
    const liqY = b.y + b.h - liqH;
    const waveA = v.flushing ? 4.2 : 1.8;

    if (isPureBW) {
      noStroke();
      fill(255, 255, 255, 195);
      rect(b.x, liqY, b.w, liqH);
    } else {
      const lGrad = ctx.createLinearGradient(0, liqY, 0, b.y + b.h);
      const topRgb = isHot ? accRgb : aRgb;
      lGrad.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + constrain(0.68 * glow, 0, 1) + ")");
      lGrad.addColorStop(0.22, "rgba(" + topRgb[0] + "," + topRgb[1] + "," + topRgb[2] + "," + constrain(0.54 * glow, 0, 1) + ")");
      lGrad.addColorStop(1, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + constrain(0.26 * glow, 0, 1) + ")");
      ctx.fillStyle = lGrad;

      beginShape();
      vertex(b.x - 4, b.y + b.h + 4);
      for (let xOff = 0; xOff <= 24; xOff++) {
        const u = xOff / 24;
        const wx = lerp(b.x, b.x + b.w, u);
        const wy = liqY + sin(u * TWO_PI * 1.5 + simTime * 3.2 + v.phaseOff) * waveA;
        vertex(wx, wy);
      }
      vertex(b.x + b.w + 4, b.y + b.h + 4);
      endShape(CLOSE);
    }

    // Floating luminous sparkles rising inside the liquid
    noStroke();
    for (let s = 0; s < v.sparkles.length; s++) {
      const sp = v.sparkles[s];
      const sy = liqY + (((sp.v - simTime * 0.16 * sp.rate) % 1) + 1) % 1 * liqH;
      const sx = b.x + sp.u * b.w + sin(simTime * 2 + sp.phaseOff) * 4;
      fill(isPureBW ? 0 : hiRgb[0], isPureBW ? 0 : hiRgb[1], isPureBW ? 0 : hiRgb[2], constrain((120 + 95 * sin(simTime * 3 + sp.phaseOff)) * glow, 0, 255));
      ellipse(sx, sy, sp.size, sp.size);
    }
    ctx.restore();

    // Multi-pass glowing vessel rim
    noFill();
    if (!isPureBW) {
      const rimRgb = isHot ? accRgb : aRgb;
      stroke(rimRgb[0], rimRgb[1], rimRgb[2], constrain((42 + 48 * (isHot ? 1 : 0)) * glow, 0, 255));
      strokeWeight(9);
      rect(b.x, b.y, b.w, b.h, cornerR);

      stroke(rimRgb[0], rimRgb[1], rimRgb[2], constrain(120 * glow, 0, 255));
      strokeWeight(2.8);
      rect(b.x, b.y, b.w, b.h, cornerR);
    }
    stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain(205 * glow, 0, 255));
    strokeWeight(1.2);
    rect(b.x, b.y, b.w, b.h, cornerR);
  }
}

function drawDropletsAndRipples(pal, glow) {
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noStroke();
  for (let i = 0; i < droplets.length; i++) {
    const d = droplets[i];
    if (!isPureBW) {
      fill(accRgb[0], accRgb[1], accRgb[2], constrain(90 * d.life * glow, 0, 255));
      ellipse(d.x, d.y, d.size * 2.4, d.size * 2.4);
    }
    fill(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain(240 * d.life * glow, 0, 255));
    ellipse(d.x, d.y, d.size, d.size);
  }

  noFill();
  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i];
    stroke(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain(170 * rp.life * glow, 0, 255));
    strokeWeight(1.2);
    ellipse(rp.x, rp.y, rp.rx * 2, rp.rx * 0.42);
  }
}

function drawAmbientMotes(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noStroke();
  for (let i = 0; i < ambientMotes.length; i++) {
    const mt = ambientMotes[i];
    if (!IS_PAUSED) {
      mt.ny += mt.driftY;
      if (mt.ny < 0.04) mt.ny = 0.96;
    }
    const rgb = mt.slot === 0 ? aRgb : accRgb;
    const tw = 0.45 + 0.55 * sin(frameCount * 0.05 + mt.phaseOff);
    fill(isPureBW ? 255 : rgb[0], isPureBW ? 255 : rgb[1], isPureBW ? 255 : rgb[2], constrain(tw * 115 * glow, 0, 255));
    ellipse(mt.nx * width + sin(simTime + mt.phaseOff) * 5, mt.ny * height, mt.size, mt.size);
  }
}

function draw() {
  if (!IS_PAUSED) {
    updateSimulation();
  }

  const pal = getPal();
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawBackdrop(pal, glow);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  drawAmbientMotes(pal, glow);
  drawPipes(pal, glow);
  drawVessels(pal, glow);
  drawDropletsAndRipples(pal, glow);

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-18-siphon-light-cascade-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click vessel    : Force siphon flush",
    "Space           : Pause / resume",
    "F               : Fill speed (slow/mid/fast)",
    "B               : Glow level (low/mid/high)",
    "C               : Cycle 7 palettes",
    "I               : Invert background",
    "R               : Reset cascade",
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
  fill(14, 18, 26, 240);
  rect(boxX, boxY, boxW, boxH, 6);
  noFill();
  stroke(255, 183, 77, 215);
  strokeWeight(1.2);
  rect(boxX, boxY, boxW, boxH, 6);

  let yPos = boxY + padY;
  noStroke();
  fill(255, 183, 77);
  textSize(13);
  text("Canvas & Keyboard Controls", boxX + padX, yPos);
  yPos += titleH + 4;

  if (descLines.length > 0) {
    fill(208, 214, 224);
    textSize(10.5);
    for (let i = 0; i < descLines.length; i++) {
      text(descLines[i], boxX + padX, yPos);
      yPos += descLineH;
    }
    yPos += 6;
  }

  stroke(255, 183, 77, 80);
  strokeWeight(0.9);
  line(boxX + padX, yPos, boxX + boxW - padX, yPos);
  yPos += 10;

  noStroke();
  fill(238, 240, 244);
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
    FILL_RATE_INDEX = (FILL_RATE_INDEX + 1) % FILL_RATE_OPTIONS.length;
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    randomSeed(SEED);
    noiseSeed(SEED);
    FILL_RATE_INDEX = 1;
    GLOW_INDEX = 1;
    IS_PAUSED = false;
    initCascade();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
