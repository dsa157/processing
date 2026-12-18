/**
 * 1-25. Anamorphic Perspective Corridor
 * Scatters 3D typographic shards along a deep Z-axis corridor. As the camera orbits
 * along a Lissajous path, the shards align into legible HH:MM:SS numerals at key
 * moments each second.
 * Version: 2026.12.18.19.12.00
 */

const SEED = 2525; // default: 2525
const MAX_WIDTH = 800; // default: 800
const MAX_HEIGHT = 800; // default: 800
const PADDING = 40; // default: 40
const INVERT_BG = false; // default: false
const MAX_FRAMES = 900; // default: 900
const SAVE_FRAMES = false; // default: false
const ANIMATION_SPEED = 30; // default: 30
const SHOW_GRID = false; // default: false
const SHOW_SECONDS = true; // default: true
const USE_24H = true; // default: true

const MASK_W = 110; // default: 110
const MASK_H = 36; // default: 36
const ORBIT_SPEED = 0.012; // default: 0.012 (camera orbit speed)
const ORBIT_AMP_X = 0.28; // default: 0.28
const ORBIT_AMP_Y = 0.12; // default: 0.12
const FRONT_Z = -220; // default: -220 (front plane Z of the 3D dot cloud)
const CLOUD_LAYERS_PER_PIXEL = 2; // default: 2

// Palettes: 0: Bauhaus Warm, 1: Nordic Slate, 2: Terracotta Ink, 3: Deep Abyss, 4: Sage Brass, 5: Grayscale, 6: Pure B&W
const PALETTES = [
  ["#F4F1EA", "#1E1E24", "#D95D39", "#2B59C3", "#E6AF2E"], // Bauhaus Warm
  ["#141821", "#E5E9F0", "#88C0D0", "#5E81AC", "#EBCB8B"], // Nordic Slate
  ["#FBF7F0", "#2A1F1D", "#C84B31", "#346751", "#ECDBBA"], // Terracotta Ink
  ["#0B101B", "#DCE4F2", "#38BDF8", "#818CF8", "#F472B6"], // Deep Abyss
  ["#EFECE6", "#252A26", "#4A6B53", "#B5835A", "#8FA998"], // Sage Brass
  ["#F2F2F2", "#1A1A1A", "#555555", "#888888", "#CCCCCC"], // Grayscale
  ["#FFFFFF", "#000000", "#000000", "#000000", "#FFFFFF"]  // Pure B&W
];
let PALETTE_INDEX = 3; // default: 3

let shards = [];
let lastSecKey = "";
let maskGfx;
let canvasW = 800;
let canvasH = 800;

function rebuildShards(timeStr) {
  randomSeed(SEED);
  maskGfx.background(0);
  maskGfx.fill(255);
  maskGfx.noStroke();
  maskGfx.textAlign(CENTER, CENTER);
  maskGfx.textStyle(BOLD);
  maskGfx.textSize(22);
  maskGfx.text(timeStr, MASK_W * 0.5, MASK_H * 0.5);
  maskGfx.loadPixels();

  shards = [];
  for (let y = 1; y < MASK_H - 1; y += 2) {
    for (let x = 1; x < MASK_W - 1; x += 2) {
      if (maskGfx.pixels[(y * MASK_W + x) * 4] > 128) {
        const tx = map(x, 0, MASK_W, -230, 230);
        const ty = map(y, 0, MASK_H, -80, 80);
        // Deep 3D dot cloud behind the front plane
        for (let l = 0; l < CLOUD_LAYERS_PER_PIXEL; l++) {
          const z = random(-150, 260);
          shards.push({ tx, ty, z, isFront: false, colIdx: floor(random(3)) });
        }
        // Crisp time-in-digits layer on the front of the 3D dot cloud
        shards.push({ tx, ty, z: FRONT_Z, isFront: true, colIdx: 0 });
      }
    }
  }
  // Sort back-to-front so front digits always render on top
  shards.sort((a, b) => b.z - a.z);
}

function setup() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-host");
  frameRate(ANIMATION_SPEED);
  maskGfx = createGraphics(MASK_W, MASK_H);
  maskGfx.pixelDensity(1);
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const fgHex = INVERT_BG ? pal[0] : pal[1];

  background(bgHex);

  const now = new Date();
  const displayHr = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);
  const secKey = SHOW_SECONDS
    ? nf(displayHr, 2) + ":" + nf(now.getMinutes(), 2) + ":" + nf(now.getSeconds(), 2)
    : nf(displayHr, 2) + ":" + nf(now.getMinutes(), 2);
  if (secKey !== lastSecKey) {
    lastSecKey = secKey;
    rebuildShards(secKey);
  }

  const t = frameCount * ORBIT_SPEED;
  const camYaw = sin(t) * ORBIT_AMP_X;
  const camPitch = sin(t * 0.7) * ORBIT_AMP_Y;
  const focal = 520;
  const cx = canvasW * 0.5;
  const cy = canvasH * 0.5;

  // Perspective corridor frame
  stroke(fgHex + "22");
  strokeWeight(1);
  noFill();
  rectMode(CENTER);
  rect(cx, cy, canvasW - PADDING * 2, canvasH - PADDING * 2);
  rectMode(CORNER);

  noStroke();
  for (let i = 0; i < shards.length; i++) {
    const s = shards[i];
    const rx = s.tx + s.z * camYaw;
    const ry = s.ty + s.z * camPitch;
    const depth = focal / (focal + s.z + 280);
    const px = cx + rx * depth;
    const py = cy + ry * depth;
    const sz = (s.isFront ? 5.2 : 6.0) * depth;

    if (s.isFront) {
      fill(fgHex);
    } else {
      const c = color(s.colIdx === 0 ? pal[2] : pal[3]);
      c.setAlpha(map(s.z, -150, 260, 175, 55, true));
      fill(c);
    }
    rect(px - sz * 0.5, py - sz * 0.5, sz, sz);
  }

  if (SAVE_FRAMES) {
    saveCanvas("anamorphic-corridor-" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}

function windowResized() {
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  resizeCanvas(canvasW, canvasH);
}
