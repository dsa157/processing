/**
 * 2-27. 3D Spring-Coupled Ribbon Rings
 * Copy of 2-8 where the three graduated ruler ribbons (Hours, Minutes, Seconds)
 * wrap into 3D tilted cylindrical rings with identical spring-damper digit motion.
 * Version: 2026.12.18.19.36.00
 */

const SEED = 2827; // default: 2827
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const SHOW_GRID = false; // default: false
const SHOW_SECONDS = true; // default: true
const USE_24H = false; // default: false
const SHOW_TICKS = false; // default: false (show vertical hatches and facet seams)
const MOBILE_BREAKPOINT = 600; // default: 600
const MOBILE_HOUR_STEP = 5; // default: 5
const MOBILE_MIN_SEC_STEP = 5; // default: 5

const SPRING_K = 0.18; // default: 0.18
const DAMPING = 0.72; // default: 0.72
const RING_RADIUS = 235; // default: 235
const RING_HEIGHT = 64; // default: 64
const RING_TILT_X = 0.34; // default: 0.34 (forward 3D tilt in radians)
const RING_TILT_Z = -0.06; // default: -0.06 (base Z roll)
const RING_TILT_STEP = 0.07; // default: 0.07 (slight rotation offset per ring)
const HOUR_TILT_X = 0.34; // default: 0.34 (aligned with Y plane)
const HOUR_TILT_Z = 0.10; // default: 0.10 (hours ring Z roll)
const DRAG_SENSITIVITY = 0.008; // default: 0.008 (3D drag rotation speed)
const MIN_SEGMENTS = 60; // default: 60 (minimum ring facets for smooth curvature)
const PERSPECTIVE_FOCAL = 720; // default: 720

// Palettes: 0: Bauhaus Warm, 1: Nordic Slate, 2: Terracotta Ink, 3: Deep Abyss, 4: Sage Brass, 5: Grayscale, 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1E1E24", "#D95D39", "#2B59C3", "#E6AF2E"], // Bauhaus Warm
  ["#141821", "#E5E9F0", "#88C0D0", "#5E81AC", "#EBCB8B"], // Nordic Slate
  ["#FBF7F0", "#2A1F1D", "#C84B31", "#346751", "#9E6240"], // Terracotta Ink
  ["#0B101B", "#DCE4F2", "#38BDF8", "#818CF8", "#F472B6"], // Deep Abyss
  ["#EFECE6", "#252A26", "#4A6B53", "#B5835A", "#8FA998"], // Sage Brass
  ["#F2F2F2", "#1A1A1A", "#555555", "#888888", "#3A3A3A"], // Grayscale
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]  // Pure B&W
];
let PALETTE_INDEX = 0; // default: 0

let tapes = [
  { pos: 0, vel: 0 },
  { pos: 0, vel: 0 },
  { pos: 0, vel: 0 }
];
let ringTilts = [
  { x: HOUR_TILT_X, y: 0, z: HOUR_TILT_Z, cy: 0 },
  { x: RING_TILT_X + 0.04, y: 0, z: RING_TILT_Z, cy: 0 },
  { x: RING_TILT_X + 0.08, y: 0, z: RING_TILT_Z + RING_TILT_STEP, cy: 0 }
];
let activeDragRing = -1;
let dragMoved = false;
let lastPointerX = 0;
let lastPointerY = 0;
let canvasW = 800;
let canvasH = 800;

function projectPt(x, y, z, cx, cy, tiltX, tiltY, tiltZ) {
  // Rotate around Y
  const cyA = cos(tiltY);
  const syA = sin(tiltY);
  const x0 = x * cyA + z * syA;
  const z0 = -x * syA + z * cyA;

  // Rotate around X
  const cxA = cos(tiltX);
  const sxA = sin(tiltX);
  const y1 = y * cxA - z0 * sxA;
  const z1 = y * sxA + z0 * cxA;

  // Rotate around Z
  const czA = cos(tiltZ);
  const szA = sin(tiltZ);
  const x2 = x0 * czA - y1 * szA;
  const y2 = x0 * szA + y1 * czA;

  const depth = PERSPECTIVE_FOCAL / (PERSPECTIVE_FOCAL + (RING_RADIUS - z1));
  return {
    x: cx + x2 * depth,
    y: cy + y2 * depth,
    z: z1,
    scale: depth
  };
}

function drawRing(cy, maxVal, curVal, tapeObj, tilt, bgHex, fgHex, accentHex, minVal) {
  tilt.cy = cy;
  const tiltX = tilt.x;
  const tiltY = tilt.y;
  const tiltZ = tilt.z;
  const span = maxVal - minVal + 1;
  let diff = curVal - tapeObj.pos;
  if (diff < -span * 0.5) tapeObj.pos -= span;
  if (diff > span * 0.5) tapeObj.pos += span;
  diff = curVal - tapeObj.pos;

  tapeObj.vel = (tapeObj.vel + diff * SPRING_K) * DAMPING;
  tapeObj.pos += tapeObj.vel;

  const cx = canvasW * 0.5;
  const isMobile = canvasW < MOBILE_BREAKPOINT;
  const r = min(RING_RADIUS, (canvasW - PADDING * 2) * 0.42);
  const hh = (isMobile ? RING_HEIGHT * 0.78 : RING_HEIGHT) * 0.5;
  const mobileStep = span > 24 ? MOBILE_MIN_SEC_STEP : MOBILE_HOUR_STEP;
  const activeHex = accentHex.toLowerCase() === bgHex.toLowerCase() ? fgHex : accentHex;
  const subdivs = max(1, ceil(MIN_SEGMENTS / span));
  const totalFacets = span * subdivs;
  const facetAng = TWO_PI / totalFacets;
  const stepAng = TWO_PI / span;

  const facets = [];
  for (let f = 0; f < totalFacets; f++) {
    const slotF = f / subdivs;
    const rel = slotF - tapeObj.pos;
    const t0 = rel * stepAng - facetAng * 0.5;
    const t1 = rel * stepAng + facetAng * 0.5;
    const tMid = (t0 + t1) * 0.5;

    const p00 = projectPt(r * sin(t0), -hh, r * cos(t0), cx, cy, tiltX, tiltY, tiltZ);
    const p10 = projectPt(r * sin(t1), -hh, r * cos(t1), cx, cy, tiltX, tiltY, tiltZ);
    const p11 = projectPt(r * sin(t1), hh, r * cos(t1), cx, cy, tiltX, tiltY, tiltZ);
    const p01 = projectPt(r * sin(t0), hh, r * cos(t0), cx, cy, tiltX, tiltY, tiltZ);
    const mid = projectPt(r * sin(tMid), 0, r * cos(tMid), cx, cy, tiltX, tiltY, tiltZ);
    const midL = projectPt(r * sin(t0), 0, r * cos(t0), cx, cy, tiltX, tiltY, tiltZ);
    const midR = projectPt(r * sin(t1), 0, r * cos(t1), cx, cy, tiltX, tiltY, tiltZ);
    const midT = projectPt(r * sin(tMid), -hh, r * cos(tMid), cx, cy, tiltX, tiltY, tiltZ);
    const midB = projectPt(r * sin(tMid), hh, r * cos(tMid), cx, cy, tiltX, tiltY, tiltZ);

    const isSlotCenter = f % subdivs === 0;
    const slotIdx = floor(f / subdivs);
    const val = minVal + slotIdx;
    const wrappedDist = abs(((rel % span) + span + span * 0.5) % span - span * 0.5);
    facets.push({ val, isSlotCenter, p00, p10, p11, p01, mid, midL, midR, midT, midB, wrappedDist });
  }

  // Sort back-to-front by rotated Z
  facets.sort((a, b) => a.mid.z - b.mid.z);

  const bgCol = color(bgHex);
  const fgCol = color(fgHex);
  const accCol = color(activeHex);

  for (let i = 0; i < facets.length; i++) {
    const s = facets[i];
    const isFront = s.mid.z >= 0;
    const alpha = map(s.mid.z, -r, r, 40, 235, true);
    const isCenter = s.isSlotCenter && s.wrappedDist < 0.42;

    // Smooth ribbon facet
    const fillC = isFront ? lerpColor(bgCol, fgCol, 0.06) : lerpColor(bgCol, fgCol, 0.14);
    fillC.setAlpha(isFront ? 225 : 95);
    fill(fillC);
    if (SHOW_TICKS) {
      stroke(red(fgCol), green(fgCol), blue(fgCol), isFront ? (s.isSlotCenter ? 80 : 24) : 20);
      strokeWeight(0.8);
    } else {
      noStroke();
    }
    quad(s.p00.x, s.p00.y, s.p10.x, s.p10.y, s.p11.x, s.p11.y, s.p01.x, s.p01.y);

    // Top and bottom rim edges
    stroke(red(fgCol), green(fgCol), blue(fgCol), isFront ? 90 : 30);
    strokeWeight(1);
    line(s.p00.x, s.p00.y, s.p10.x, s.p10.y);
    line(s.p01.x, s.p01.y, s.p11.x, s.p11.y);

    if (s.isSlotCenter) {
      // Tick marks at top and bottom edge
      if (SHOW_TICKS) {
        const tmX = (s.p00.x + s.p10.x) * 0.5;
        const tmY = (s.p00.y + s.p10.y) * 0.5;
        const bmX = (s.p01.x + s.p11.x) * 0.5;
        const bmY = (s.p01.y + s.p11.y) * 0.5;
        stroke(red(fgCol), green(fgCol), blue(fgCol), alpha * 0.6);
        strokeWeight(isCenter ? 2 : 1);
        line(tmX, tmY, lerp(tmX, s.mid.x, 0.25), lerp(tmY, s.mid.y, 0.25));
        line(bmX, bmY, lerp(bmX, s.mid.x, 0.25), lerp(bmY, s.mid.y, 0.25));
      }

      // Digit label projected onto the 3D ring surface tangent plane
      const nearSelected = !isCenter && s.wrappedDist <= 1.4;
      const showLabel = isFront && !nearSelected && (!isMobile || isCenter || s.val % mobileStep === 0);
      if (showLabel) {
        const surfW = max(1, r * facetAng);
        const surfH = max(1, hh * 2);
        const ux = (s.midR.x - s.midL.x) / surfW;
        const uy = (s.midR.y - s.midL.y) / surfW;
        const vx = (s.midB.x - s.midT.x) / surfH;
        const vy = (s.midB.y - s.midT.y) / surfH;

        push();
        translate(s.mid.x, s.mid.y);
        drawingContext.transform(ux, uy, vx, vy, 0, 0);
        noStroke();
        const txtC = isCenter ? accCol : fgCol;
        txtC.setAlpha(alpha);
        fill(txtC);
        textAlign(CENTER, CENTER);
        textStyle(BOLD);
        textSize(isCenter ? 24 : 12);
        text(nf(s.val, 2), 0, 0);
        pop();
      }
    }
  }

  // Front center index bracket
  const frontTop = projectPt(0, -hh - 8, r, cx, cy, tiltX, tiltY, tiltZ);
  const frontBot = projectPt(0, hh + 8, r, cx, cy, tiltX, tiltY, tiltZ);
  stroke(activeHex);
  strokeWeight(1.5);
  line(frontTop.x, frontTop.y - 6, frontTop.x, frontTop.y + 4);
  line(frontBot.x, frontBot.y - 4, frontBot.x, frontBot.y + 6);
}

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-host");
  cnv.style("touch-action", "none");
  frameRate(ANIMATION_SPEED);
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const fgHex = INVERT_BG ? pal[0] : pal[1];
  const accentA = pal[2];
  const accentB = pal[3];
  const accentC = pal[4];

  background(bgHex);

  const now = new Date();
  const hrMin = USE_24H ? 0 : 1;
  const hrMax = USE_24H ? 23 : 12;
  const hrVal = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);
  const mnVal = now.getMinutes();
  const scVal = now.getSeconds();

  if (SHOW_SECONDS) {
    drawRing(canvasH * 0.24, hrMax, hrVal, tapes[0], ringTilts[0], bgHex, fgHex, accentB, hrMin);
    drawRing(canvasH * 0.50, 59, mnVal, tapes[1], ringTilts[1], bgHex, fgHex, accentC, 0);
    drawRing(canvasH * 0.76, 59, scVal, tapes[2], ringTilts[2], bgHex, fgHex, accentA, 0);
  } else {
    drawRing(canvasH * 0.36, hrMax, hrVal, tapes[0], ringTilts[0], bgHex, fgHex, accentB, hrMin);
    drawRing(canvasH * 0.64, 59, mnVal, tapes[1], ringTilts[1], bgHex, fgHex, accentC, 0);
  }

  if (SAVE_FRAMES) {
    saveCanvas("ribbon-ring-scale-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function beginRingDrag(px, py) {
  dragMoved = false;
  activeDragRing = -1;
  lastPointerX = px;
  lastPointerY = py;
  const activeCount = SHOW_SECONDS ? 3 : 2;
  let bestDist = Infinity;
  for (let i = 0; i < activeCount; i++) {
    const d = abs(py - ringTilts[i].cy);
    if (d < bestDist && d < 120) {
      bestDist = d;
      activeDragRing = i;
    }
  }
}

function updateRingDrag(px, py) {
  if (activeDragRing >= 0) {
    const cx = canvasW * 0.5;
    const cy = ringTilts[activeDragRing].cy;
    const r = min(RING_RADIUS, (canvasW - PADDING * 2) * 0.42);
    const dx = px - lastPointerX;
    const dy = py - lastPointerY;
    if (abs(dx) > 0.5 || abs(dy) > 0.5) dragMoved = true;

    const isZRoll = keyIsDown(SHIFT) || abs(px - cx) > r * 0.55;
    if (isZRoll) {
      const a0 = atan2(lastPointerY - cy, lastPointerX - cx);
      const a1 = atan2(py - cy, px - cx);
      let da = a1 - a0;
      if (da > PI) da -= TWO_PI;
      if (da < -PI) da += TWO_PI;
      ringTilts[activeDragRing].z += da;
    } else {
      ringTilts[activeDragRing].y += dx * DRAG_SENSITIVITY;
      ringTilts[activeDragRing].x += dy * DRAG_SENSITIVITY;
    }
  }
  lastPointerX = px;
  lastPointerY = py;
}

function endRingDrag(px, py) {
  if (!dragMoved && px >= 0 && px <= width && py >= 0 && py <= height) {
    PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  }
  activeDragRing = -1;
}

function mousePressed() {
  beginRingDrag(mouseX, mouseY);
}

function mouseDragged() {
  updateRingDrag(mouseX, mouseY);
}

function mouseReleased() {
  endRingDrag(mouseX, mouseY);
}

function touchStarted() {
  const px = touches.length > 0 ? touches[0].x : mouseX;
  const py = touches.length > 0 ? touches[0].y : mouseY;
  if (px >= 0 && px <= width && py >= 0 && py <= height) {
    beginRingDrag(px, py);
    return false;
  }
}

function touchMoved() {
  if (activeDragRing >= 0) {
    const px = touches.length > 0 ? touches[0].x : mouseX;
    const py = touches.length > 0 ? touches[0].y : mouseY;
    updateRingDrag(px, py);
    return false;
  }
}

function touchEnded() {
  if (activeDragRing >= 0) {
    endRingDrag(lastPointerX, lastPointerY);
    return false;
  }
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
}
