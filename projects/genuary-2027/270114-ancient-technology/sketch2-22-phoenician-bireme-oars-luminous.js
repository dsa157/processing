/**
 * Sketch 2-22: Luminous Phoenician Bireme Oars (Abstract)
 * Contemporary glowing abstract artwork inspired by Phoenician bireme
 * double-banked oar kinematics. Zero diagrams, labels, or frames — a sleek
 * luminous hull spine glides through abyssal bioluminescent water as two
 * staggered tiers of glowing oars sweep stern-to-bow waves, spawning
 * caustic wake ripples, Kelvin V-ribbons, and drifting plankton sparks.
 *
 * Version: 2026.12.30.14.31.30
 */

// --- Global Parameters ---
const SEED = 20270222; // default: 20270222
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
let SHOW_HELP = false; // default: false (toggle with ? or H)
const TECH_SUMMARY = "Phoenician biremes stacked two staggered banks of rowers to boost speed and thrust without lengthening the hull."; // brief explanation shown in help menu

// Luminous sculpture & rowing kinematics parameters
let FLOW_SPEED = 1.0; // default: 1.0 (positive rows forward, negative reverses)
const GLOW_LEVELS = [0.65, 1.0, 1.45]; // default: Subtle, Radiant, Supernova
let GLOW_INDEX = 1; // default: 1 (Radiant)
const OAR_COUNT_OPTIONS = [8, 12, 16]; // default: pairs per side
let PRESET_INDEX = 1; // default: 1 (12 pairs)
let PHASE_LAG = 0.44; // default: 0.44 (stern-to-bow wave offset)
let IS_PAUSED = false; // default: false (toggle with Space)
const MOTE_COUNT = 110; // default: 110
const MAX_RIPPLES = 96; // default: 96
const MAX_SPARKS = 140; // default: 140

// Snapshot initial values so reset (R) restores configured edits
const INIT_PARAMS = {
  flowSpeed: FLOW_SPEED,
  glowIndex: GLOW_INDEX,
  presetIndex: PRESET_INDEX,
  phaseLag: PHASE_LAG,
  isPaused: IS_PAUSED,
  paletteIndex: PALETTE_INDEX,
  invertBg: INVERT_BG
};

// 7 Palettes: 5 luminous contemporary Kuler-inspired, 1 Grayscale, 1 Pure B&W
// [bg, coreA, coreB, glowAccent, highlight]
const PALETTES = [
  // 0: Abyssal Sea & Bioluminescent Cyan
  ["#030912", "#38F2E6", "#16529A", "#68B5FF", "#E8FFFC"],
  // 1: Midnight Indigo & Molten Amber
  ["#050612", "#FFD15C", "#2A479C", "#52E5FF", "#FFF6DE"],
  // 2: Deep Lagoon & Electric Lime
  ["#030B0A", "#8BFF5C", "#13736D", "#38E8FF", "#ECFFE0"],
  // 3: Velvet Night & Neon Coral
  ["#08050D", "#FF6B8A", "#4A2E8A", "#5CE8D4", "#FFE9EE"],
  // 4: Obsidian Slate & Glacier Silver
  ["#06080D", "#9CD8FF", "#385278", "#E3F4FF", "#FFFFFF"],
  // 5: Grayscale
  ["#0A0A0A", "#E4E4E4", "#686868", "#FFFFFF", "#F6F6F6"],
  // 6: Pure Black & White
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]
];

// --- Runtime State ---
let strokePhase = 0;
let ripples = [];
let sparks = [];
let motes = [];
let lastDip = {};
let isDragging = false;
let dragStartY = 0;
let dragStartSpeed = 1.0;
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

function initMotes() {
  motes = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    motes.push({
      xNorm: random(0, 1),
      yNorm: random(0, 1),
      speed: random(0.45, 1.4),
      size: random(1.0, 3.6),
      phaseOff: random(TWO_PI),
      tintSlot: random() < 0.35 ? 1 : 0
    });
  }
}

function clearWake() {
  ripples = [];
  sparks = [];
  lastDip = {};
}

function spawnSparks(sx, sy, count, vxBase, vyBase) {
  for (let i = 0; i < count; i++) {
    if (sparks.length >= MAX_SPARKS) sparks.shift();
    sparks.push({
      x: sx + random(-3, 3),
      y: sy + random(-3, 3),
      vx: vxBase + random(-1.2, 1.2),
      vy: vyBase + random(-1.2, 1.2),
      life: 1.0,
      decay: random(0.022, 0.048),
      size: random(1.4, 3.8)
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

  initMotes();
  startRecorder();

  window.addEventListener("mobileviewchange", function () {
    const nextSz = getTargetSize();
    resizeCanvas(nextSz.w, nextSz.h);
    clearWake();
    redraw();
  });
}

function windowResized() {
  const sz = getTargetSize();
  resizeCanvas(sz.w, sz.h);
  clearWake();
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
  dragStartSpeed = FLOW_SPEED;
  // Spawn bioluminescent ripple pulse at click
  ripples.push({ x: mouseX, y: mouseY, r: 4, life: 1.0, strength: 1.25 });
  spawnSparks(mouseX, mouseY, 12, -FLOW_SPEED * 1.4, 0);
}

function mouseDragged(event) {
  if (!isDragging || !isOnCanvas(event)) return;
  const dy = dragStartY - mouseY;
  FLOW_SPEED = constrain(dragStartSpeed + dy * 0.008, -2.5, 2.5);
}

function mouseReleased() {
  isDragging = false;
}

function mouseWheel(event) {
  if (!isOnCanvas(event)) return;
  FLOW_SPEED = constrain(FLOW_SPEED - event.delta * 0.0014, -2.5, 2.5);
  return false;
}

function getHullMetrics() {
  const minDim = min(width, height);
  const isTall = height > width * 1.25;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const halfLen = isTall ? height * 0.34 : width * 0.31;
  const halfBeam = isTall ? width * 0.095 : minDim * 0.068;
  return { cx: cx, cy: cy, halfLen: halfLen, halfBeam: halfBeam, isTall: isTall };
}

function updateSimulation(hull) {
  if (IS_PAUSED) return;

  strokePhase += 0.065 * FLOW_SPEED;
  const oarPairs = OAR_COUNT_OPTIONS[PRESET_INDEX];

  // Emit ripples & sparks whenever an oar blade enters the water
  for (let i = 0; i < oarPairs; i++) {
    const u = oarPairs > 1 ? i / (oarPairs - 1) : 0.5;
    for (let bank = 0; bank < 2; bank++) {
      const bankOffset = bank === 0 ? 0 : HALF_PI * 0.65;
      const p = strokePhase - u * oarPairs * PHASE_LAG * 0.55 + bankOffset;
      const inWater = sin(p) > 0;
      for (let side = -1; side <= 1; side += 2) {
        const keyId = i + "_" + bank + "_" + side;
        if (inWater && !lastDip[keyId]) {
          const oarReach = hull.halfBeam * (bank === 0 ? 2.5 : 3.35);
          const posAlong = lerp(-hull.halfLen * 0.72, hull.halfLen * 0.72, u);
          const bx = hull.isTall ? hull.cx + side * oarReach : hull.cx + posAlong;
          const by = hull.isTall ? hull.cy - posAlong : hull.cy + side * oarReach;
          if (ripples.length >= MAX_RIPPLES) ripples.shift();
          ripples.push({ x: bx, y: by, r: 3, life: 0.9, strength: bank === 0 ? 0.8 : 1.0 });
          if (random() < 0.55) {
            const vx = hull.isTall ? side * 0.4 : -FLOW_SPEED * 1.9;
            const vy = hull.isTall ? FLOW_SPEED * 1.9 : side * 0.4;
            spawnSparks(bx, by, 2, vx, vy);
          }
        }
        lastDip[keyId] = inWater;
      }
    }
  }

  // Advance drift & fade of bioluminescent wake ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    if (hull.isTall) {
      rp.y += 1.65 * FLOW_SPEED;
    } else {
      rp.x -= 1.85 * FLOW_SPEED;
    }
    rp.r += 0.95 * abs(FLOW_SPEED) + 0.3;
    rp.life -= 0.017;
    if (rp.life <= 0) ripples.splice(i, 1);
  }

  // Update sparks
  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.x += sp.vx;
    sp.y += sp.vy;
    sp.vx *= 0.96;
    sp.vy *= 0.96;
    sp.life -= sp.decay;
    if (sp.life <= 0) sparks.splice(i, 1);
  }
}

function drawAtmosphericBackdrop(pal, glow, hull) {
  const bgRgb = hexRgb(pal.bg);
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  background(bgRgb[0], bgRgb[1], bgRgb[2]);
  if (isPureBW) return;

  const ctx = drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = INVERT_BG ? "multiply" : "screen";

  const g1 = ctx.createRadialGradient(hull.cx, hull.cy, 8, hull.cx, hull.cy, max(width, height) * 0.58);
  g1.addColorStop(0, "rgba(" + bRgb[0] + "," + bRgb[1] + "," + bRgb[2] + "," + (0.3 * glow) + ")");
  g1.addColorStop(0.5, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.08 * glow) + ")");
  g1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawStreamingPlankton(pal, glow, hull) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noStroke();
  for (let i = 0; i < motes.length; i++) {
    const mt = motes[i];
    if (!IS_PAUSED) {
      if (hull.isTall) {
        mt.yNorm = (mt.yNorm + 0.0022 * FLOW_SPEED * mt.speed + 1) % 1;
      } else {
        mt.xNorm = (mt.xNorm - 0.0024 * FLOW_SPEED * mt.speed + 1) % 1;
      }
    }
    const x = mt.xNorm * width;
    const y = mt.yNorm * height;
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * sin(frameCount * 0.05 + mt.phaseOff));
    const rgb = mt.tintSlot === 0 ? aRgb : accRgb;
    fill(
      isPureBW ? 255 : rgb[0],
      isPureBW ? 255 : rgb[1],
      isPureBW ? 255 : rgb[2],
      constrain(tw * 125 * glow, 0, 255)
    );
    ellipse(x, y, mt.size, mt.size);
  }
}

function drawKelvinWake(pal, glow, hull) {
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  const dir = FLOW_SPEED >= 0 ? 1 : -1;
  noFill();
  for (let side = -1; side <= 1; side += 2) {
    for (let strand = 0; strand < 2; strand++) {
      const spread = 1.6 + strand * 0.85;
      const passes = isPureBW
        ? [{ rgb: [255, 255, 255], w: 1.2, a: 120 }]
        : [
            { rgb: bRgb, w: 7.5, a: 28 * glow },
            { rgb: aRgb, w: 1.4, a: 105 * glow }
          ];
      for (let p = 0; p < passes.length; p++) {
        const ps = passes[p];
        stroke(ps.rgb[0], ps.rgb[1], ps.rgb[2], constrain(ps.a, 0, 255));
        strokeWeight(ps.w);
        beginShape();
        for (let s = 0; s <= 18; s++) {
          const t = s / 18;
          const ripple = sin(t * 9 - strokePhase * 0.7 + strand) * 4 * t;
          if (hull.isTall) {
            const wy = lerp(hull.cy - hull.halfLen * dir, hull.cy + height * 0.55 * dir, t);
            const wx = hull.cx + side * (t * width * 0.34 * spread * 0.5 + ripple);
            vertex(wx, wy);
          } else {
            const wx = lerp(hull.cx + hull.halfLen * dir, hull.cx - width * 0.58 * dir, t);
            const wy = hull.cy + side * (t * height * 0.32 * spread * 0.5 + ripple);
            vertex(wx, wy);
          }
        }
        endShape();
      }
    }
  }
}

function drawRipplesAndSparks(pal, glow) {
  const aRgb = hexRgb(pal.a);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  noFill();
  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i];
    const rgb = mixRgb(accRgb, aRgb, rp.life);
    stroke(
      isPureBW ? 255 : rgb[0],
      isPureBW ? 255 : rgb[1],
      isPureBW ? 255 : rgb[2],
      constrain(rp.life * 145 * rp.strength * glow, 0, 255)
    );
    strokeWeight(1.2 * rp.life + 0.4);
    ellipse(rp.x, rp.y, rp.r * 2.1, rp.r * 2.1);
  }

  noStroke();
  for (let i = 0; i < sparks.length; i++) {
    const sp = sparks[i];
    fill(
      isPureBW ? 255 : hiRgb[0],
      isPureBW ? 255 : hiRgb[1],
      isPureBW ? 255 : hiRgb[2],
      constrain(sp.life * 225 * glow, 0, 255)
    );
    ellipse(sp.x, sp.y, sp.size * sp.life, sp.size * sp.life);
  }
}

function drawBiremeAndOars(pal, glow, hull) {
  const aRgb = hexRgb(pal.a);
  const bRgb = hexRgb(pal.b);
  const accRgb = hexRgb(pal.acc);
  const hiRgb = hexRgb(pal.hi);
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;
  const oarPairs = OAR_COUNT_OPTIONS[PRESET_INDEX];

  push();
  translate(hull.cx, hull.cy);
  if (hull.isTall) rotate(-HALF_PI);

  // Two staggered tiers of glowing oars sweeping elliptically
  for (let i = 0; i < oarPairs; i++) {
    const u = oarPairs > 1 ? i / (oarPairs - 1) : 0.5;
    const ox = lerp(-hull.halfLen * 0.72, hull.halfLen * 0.72, u);
    const localW = hull.halfBeam * (0.55 + 0.45 * sin(u * PI));

    for (let bank = 0; bank < 2; bank++) {
      const bankOffset = bank === 0 ? 0 : HALF_PI * 0.65;
      const p = strokePhase - u * oarPairs * PHASE_LAG * 0.55 + bankOffset;
      const sweep = cos(p) * 18;
      const lift = sin(p);
      const reach = hull.halfBeam * (bank === 0 ? 2.5 : 3.35) + lift * 10;
      const isActive = lift > 0;
      const rgb = bank === 0 ? accRgb : aRgb;

      for (let side = -1; side <= 1; side += 2) {
        const y0 = side * localW * 0.75;
        const x1 = ox + sweep;
        const y1 = side * reach;

        if (!isPureBW) {
          stroke(rgb[0], rgb[1], rgb[2], constrain((isActive ? 45 : 18) * glow, 0, 255));
          strokeWeight(bank === 0 ? 5.5 : 7.0);
          line(ox, y0, x1, y1);
        }
        stroke(
          isPureBW ? 255 : (isActive ? hiRgb[0] : rgb[0]),
          isPureBW ? 255 : (isActive ? hiRgb[1] : rgb[1]),
          isPureBW ? 255 : (isActive ? hiRgb[2] : rgb[2]),
          constrain((isActive ? 225 : 95) * glow, 0, 255)
        );
        strokeWeight(isActive ? 1.8 : 0.9);
        line(ox, y0, x1, y1);

        if (isActive) {
          noStroke();
          fill(isPureBW ? 255 : hiRgb[0], isPureBW ? 255 : hiRgb[1], isPureBW ? 255 : hiRgb[2], constrain(210 * glow, 0, 255));
          ellipse(x1, y1, 4.5, 4.5);
        }
      }
    }
  }

  // Sculpted 3-pass glowing hull outline
  const hullPasses = isPureBW
    ? [{ rgb: [255, 255, 255], w: 2.0, a: 255 }]
    : [
        { rgb: bRgb, w: 13.0, a: 45 * glow },
        { rgb: aRgb, w: 4.5, a: 145 * glow },
        { rgb: hiRgb, w: 1.6, a: 245 * glow }
      ];
  noFill();
  for (let p = 0; p < hullPasses.length; p++) {
    const ps = hullPasses[p];
    stroke(ps.rgb[0], ps.rgb[1], ps.rgb[2], constrain(ps.a, 0, 255));
    strokeWeight(ps.w);
    beginShape();
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const hx = lerp(-hull.halfLen, hull.halfLen, t);
      const hy = -hull.halfBeam * sin(t * PI);
      vertex(hx, hy);
    }
    for (let s = 24; s >= 0; s--) {
      const t = s / 24;
      const hx = lerp(-hull.halfLen, hull.halfLen, t);
      const hy = hull.halfBeam * sin(t * PI);
      vertex(hx, hy);
    }
    endShape(CLOSE);
  }

  // Glowing keel spine filament
  stroke(isPureBW ? 255 : accRgb[0], isPureBW ? 255 : accRgb[1], isPureBW ? 255 : accRgb[2], constrain(170 * glow, 0, 255));
  strokeWeight(1.4);
  line(-hull.halfLen * 0.92, 0, hull.halfLen * 0.96, 0);

  // Bright prow light bloom
  if (!isPureBW) {
    const prowX = FLOW_SPEED >= 0 ? hull.halfLen : -hull.halfLen;
    const ctx = drawingContext;
    const pg = ctx.createRadialGradient(prowX, 0, 0, prowX, 0, 34);
    pg.addColorStop(0, "rgba(" + hiRgb[0] + "," + hiRgb[1] + "," + hiRgb[2] + "," + (0.9 * glow) + ")");
    pg.addColorStop(0.35, "rgba(" + aRgb[0] + "," + aRgb[1] + "," + aRgb[2] + "," + (0.45 * glow) + ")");
    pg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(prowX, 0, 34, 0, TWO_PI);
    ctx.fill();
  }

  pop();
}

function draw() {
  const hull = getHullMetrics();
  updateSimulation(hull);

  const pal = getPal();
  const glow = GLOW_LEVELS[GLOW_INDEX];
  const isPureBW = PALETTE_INDEX % PALETTES.length === 6;

  drawAtmosphericBackdrop(pal, glow, hull);

  if (!isPureBW && !INVERT_BG) {
    blendMode(ADD);
  }

  drawStreamingPlankton(pal, glow, hull);
  drawKelvinWake(pal, glow, hull);
  drawRipplesAndSparks(pal, glow);
  drawBiremeAndOars(pal, glow, hull);

  blendMode(BLEND);

  drawHelpOverlay();

  if (SAVE_FRAMES) {
    saveCanvas("sketch2-22-luminous-bireme-" + nf(frameCount, 4), "png");
  }
  if (SAVE_FRAMES && MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
    noLoop();
  }
}

// --- Self-Contained State-Isolated Canvas/Keyboard Help Menu ---
function drawHelpOverlay() {
  if (!SHOW_HELP) return;
  const ctrlLines = [
    "Click canvas : Bioluminescent ripple burst",
    "Drag vert/wh : Speed & reverse rowing",
    "Space        : Pause / resume",
    "P            : Oar density (8/12/16 pairs)",
    "B            : Glow level (low/mid/high)",
    "C            : Cycle 7 palettes",
    "I            : Invert background",
    "R            : Reset defaults",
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
    PRESET_INDEX = (PRESET_INDEX + 1) % OAR_COUNT_OPTIONS.length;
    clearWake();
  } else if (key === "b" || key === "B") {
    GLOW_INDEX = (GLOW_INDEX + 1) % GLOW_LEVELS.length;
  } else if (key === "c" || key === "C") {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  } else if (key === "i" || key === "I") {
    INVERT_BG = !INVERT_BG;
  } else if (key === "r" || key === "R") {
    FLOW_SPEED = INIT_PARAMS.flowSpeed;
    GLOW_INDEX = INIT_PARAMS.glowIndex;
    PRESET_INDEX = INIT_PARAMS.presetIndex;
    PHASE_LAG = INIT_PARAMS.phaseLag;
    IS_PAUSED = INIT_PARAMS.isPaused;
    PALETTE_INDEX = INIT_PARAMS.paletteIndex;
    INVERT_BG = INIT_PARAMS.invertBg;
    clearWake();
  }

  if (typeof redraw === "function" && !isLooping()) redraw();
}
