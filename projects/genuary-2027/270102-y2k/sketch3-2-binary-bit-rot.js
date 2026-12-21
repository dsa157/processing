/*
 * Sketch 3-2: Binary Bit-Rot
 * Genuary 2027 - Day 2: Y2K Bug
 * A swarm of pixel beetles chews through an isometric 3D voxel matrix of binary,
 * leaving hollow wireframed voids that collapse under gravity.
 * Version: 2026.12.22.05.34.00
 */

const SEED = 302; // Default: 302
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
const SHOW_GRID = false; // Default: false
let PALETTE_INDEX = 0; // Default: 0

const VOX_DIM = 25; // Default: 6
const VOXEL_SIZE = 16; // Default: 16
const BEETLE_COUNT = 8; // Default: 8
const MOUSE_IDLE_FRAMES = 30; // Default: 30
const MOUSE_SWARM_RADIUS = 55; // Default: 55
const SWARM_LERP = 0.14; // Default: 0.14

// Palettes:
// 0: Voxel Cyan & Red (Kuler)
// 1: Phosphor Matrix (Kuler)
// 2: Acid Bit-Rot (Kuler)
// 3: Amber Voxels (Kuler)
// 4: Slate Wireframe (Kuler)
// 5: Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#090C12", "#00E5FF", "#FF2A44", "#E2E8F0", "#16202E"],
  ["#070D09", "#00FF66", "#FF1E42", "#ECFDF5", "#14261A"],
  ["#0B0E09", "#CCFF00", "#FF0055", "#FFFFFF", "#1C2418"],
  ["#100C06", "#FFB000", "#FF2A2A", "#FFF3D6", "#261E12"],
  ["#10141C", "#38BDF8", "#F43F5E", "#F8FAFC", "#1E293B"],
  ["#111111", "#FFFFFF", "#888888", "#CCCCCC", "#2A2A2A"],
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

let voxels = [];
let beetles = [];
let lastMouseMoveFrame = -999;

function setup() {
  const w = Math.min(windowWidth, MAX_WIDTH);
  const h = Math.min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  noiseSeed(SEED);
  textFont("monospace");
  initVoxels();
}

function initVoxels() {
  voxels = [];
  for (let z = 0; z < VOX_DIM; z++) {
    for (let y = 0; y < VOX_DIM; y++) {
      for (let x = 0; x < VOX_DIM; x++) {
        voxels.push({ x, y, z, hollow: false, drop: 0, bit: random() < 0.5 ? "1" : "0" });
      }
    }
  }
  beetles = [];
  for (let i = 0; i < BEETLE_COUNT; i++) {
    const ang = random(TWO_PI);
    const rad = random(40, 150);
    beetles.push({
      ang,
      speed: random(0.03, 0.06),
      rad,
      mouseRad: random(18, MOUSE_SWARM_RADIUS),
      mousePhase: random(TWO_PI),
      x: width * 0.5 + Math.cos(ang) * rad,
      y: height * 0.5 + Math.sin(ang * 1.3) * (rad * 0.6),
      targetVox: null
    });
  }
}

function findNearestLiveVoxel(bx, by, cx, cy, dx, dy, s) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < voxels.length; i++) {
    const v = voxels[i];
    if (v.hollow) continue;
    const vx = cx + (v.x - v.z) * dx;
    const vy = cy + (v.x + v.z) * dy + (VOX_DIM - 1 - v.y) * s * 0.72;
    const d = dist(bx, by, vx, vy);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  }
  return best;
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  background(INVERT_BG ? pal[3] : pal[0]);

  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const s = Math.min(VOXEL_SIZE, innerW / (2 * VOX_DIM * 0.866), innerH / (VOX_DIM * 1.72 + 1));
  const dx = s * 0.866;
  const dy = s * 0.5;
  const cx = width * 0.5;
  const cy = height * 0.5 - (VOX_DIM - 1) * (dy + s * 0.36);

  const mouseActive = frameCount - lastMouseMoveFrame < MOUSE_IDLE_FRAMES;

  // Update pixel beetles (swarm around mouse while moving, otherwise drift toward live voxels)
  const bPos = beetles.map((b) => {
    b.ang += b.speed;
    let targetX, targetY;
    if (mouseActive) {
      targetX = mouseX + Math.cos(b.ang * 1.8 + b.mousePhase) * b.mouseRad;
      targetY = mouseY + Math.sin(b.ang * 2.1 + b.mousePhase) * b.mouseRad;
    } else {
      if (!b.targetVox || b.targetVox.hollow) {
        b.targetVox = findNearestLiveVoxel(b.x, b.y, cx, cy, dx, dy, s);
      }
      if (b.targetVox) {
        const vx = cx + (b.targetVox.x - b.targetVox.z) * dx;
        const vy = cy + (b.targetVox.x + b.targetVox.z) * dy + (VOX_DIM - 1 - b.targetVox.y) * s * 0.72;
        targetX = vx + Math.cos(b.ang * 2.0 + b.mousePhase) * 8;
        targetY = vy + Math.sin(b.ang * 2.3 + b.mousePhase) * 8;
      } else {
        targetX = cx + Math.cos(b.ang) * b.rad;
        targetY = height * 0.5 + Math.sin(b.ang * 1.3) * (b.rad * 0.6);
      }
    }
    b.x = lerp(b.x, targetX, SWARM_LERP);
    b.y = lerp(b.y, targetY, SWARM_LERP);
    return { x: b.x, y: b.y };
  });

  // Render isometric voxel matrix
  for (let i = 0; i < voxels.length; i++) {
    const v = voxels[i];
    const ix = cx + (v.x - v.z) * dx;
    const iy = cy + (v.x + v.z) * dy + (VOX_DIM - 1 - v.y) * s * 0.72 + v.drop;

    const hitRadius = Math.max(14, s * 1.2);
    for (let b = 0; b < bPos.length; b++) {
      if (dist(ix, iy, bPos[b].x, bPos[b].y) < hitRadius) {
        v.hollow = true;
      }
    }
    if (v.hollow) {
      v.drop = Math.min(90, v.drop + 1.8);
    }

    if (v.hollow) {
      stroke(pal[2]);
      strokeWeight(0.9);
      noFill();
      quad(ix, iy - dy, ix + dx, iy, ix, iy + dy, ix - dx, iy);
    } else {
      stroke(pal[1]);
      strokeWeight(1);
      fill(pal[4]);
      quad(ix, iy - dy, ix + dx, iy, ix, iy + dy, ix - dx, iy);
      noStroke();
      fill(pal[1]);
      textAlign(CENTER, CENTER);
      textSize(Math.max(7, s * 0.48));
      text(v.bit, ix, iy);
    }

    if (SHOW_GRID) {
      stroke(pal[3]);
      point(ix, iy);
    }
  }

  // Pixel beetles
  noStroke();
  fill(pal[2]);
  for (let i = 0; i < bPos.length; i++) {
    rect(bPos[i].x - 6, bPos[i].y - 6, 12, 12);
    fill(pal[3]);
    rect(bPos[i].x - 2, bPos[i].y - 2, 4, 4);
    fill(pal[2]);
  }

  if (voxels.every((v) => v.hollow && v.drop >= 90)) initVoxels();

  if (SAVE_FRAMES) {
    saveCanvas("sketch3-2_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mouseMoved() {
  if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
    lastMouseMoveFrame = frameCount;
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}
