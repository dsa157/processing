/**
 * 2-25. Perspective Horizon Countdown Track
 * A 1-point perspective track receding to a central vanishing point; numbered
 * second markers glide forward toward the viewer beneath a bold HH:MM:SS gantry.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 22525; // default: 22525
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

const VISIBLE_TIES = 12; // default: 12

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

let canvasW = 800;
let canvasH = 800;

function setup() {
  randomSeed(SEED);
  noiseSeed(SEED);
  canvasW = min(windowWidth, MAX_WIDTH);
  canvasH = min(windowHeight, MAX_HEIGHT);
  const cnv = createCanvas(canvasW, canvasH);
  cnv.parent("canvas-host");
  frameRate(ANIMATION_SPEED);
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  const bgHex = INVERT_BG ? pal[1] : pal[0];
  const fgHex = INVERT_BG ? pal[0] : pal[1];
  const accentA = pal[2];
  const accentB = pal[3];

  background(bgHex);

  const vpX = canvasW * 0.5;
  const vpY = canvasH * 0.38;
  const botY = canvasH - PADDING;
  const halfTrackW = (canvasW - PADDING * 2) * 0.42;

  // Horizon line & rails
  stroke(fgHex + "44");
  strokeWeight(1.5);
  line(PADDING, vpY, canvasW - PADDING, vpY);
  stroke(fgHex);
  strokeWeight(2);
  line(vpX, vpY, vpX - halfTrackW, botY);
  line(vpX, vpY, vpX + halfTrackW, botY);

  const now = new Date();
  const displayHr = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);
  const sc = now.getSeconds();
  const ms = now.getMilliseconds() / 1000.0;

  // Approaching second/minute railway ties
  for (let i = 0; i < VISIBLE_TIES; i++) {
    const zProg = (i + (SHOW_SECONDS ? ms : 0)) / VISIBLE_TIES;
    const persp = pow(zProg, 2.2);
    const ty = lerp(vpY, botY, persp);
    const tw = lerp(6, halfTrackW, persp);

    stroke(i === 0 ? accentA : fgHex + "66");
    strokeWeight(lerp(0.8, 3, persp));
    line(vpX - tw, ty, vpX + tw, ty);

    if (SHOW_SECONDS && persp > 0.12) {
      const markerSec = (sc + VISIBLE_TIES - 1 - i) % 60;
      noStroke();
      fill(i === VISIBLE_TIES - 1 ? accentA : accentB);
      textAlign(CENTER, BOTTOM);
      textStyle(BOLD);
      textSize(lerp(8, 22, persp));
      text(nf(markerSec, 2), vpX, ty - 4);
    }
  }

  // Foreground gantry sign
  const gantryY = PADDING + 65;
  fill(bgHex);
  stroke(accentA);
  strokeWeight(2.5);
  rectMode(CENTER);
  rect(vpX, gantryY, 320, 84, 8);
  rectMode(CORNER);

  noStroke();
  fill(fgHex);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(44);
  const timeStr = SHOW_SECONDS
    ? nf(displayHr, 2) + ":" + nf(now.getMinutes(), 2) + ":" + nf(sc, 2)
    : nf(displayHr, 2) + ":" + nf(now.getMinutes(), 2);
  text(timeStr, vpX, gantryY + 2);

  if (SAVE_FRAMES) {
    saveCanvas("perspective-track-" + nf(frameCount, 4), "png");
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
