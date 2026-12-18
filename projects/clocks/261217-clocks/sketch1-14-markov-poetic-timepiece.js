/**
 * 1-14. Markov-Chain Poetic Timepiece
 * Composes a fresh, grammatically coherent poetic sentence every minute via a
 * constrained Markov chain embedding the current time in words, with 60-second
 * typographic rhythm and value fading.
 * Version: 2026.12.17.19.42.00
 */

const SEED = 1414; // default: 1414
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
let PALETTE_INDEX = 0; // default: 0

const SUBJECTS = ["copper shadows", "quiet tides", "paper lanterns", "distant trains", "silver dust", "amber clouds", "iron bells"];
const VERBS = ["lengthen", "drift", "settle", "echo", "gather", "unfold", "linger"];
const CLOSERS = ["across the threshold", "beneath the eaves", "along the meridian", "beyond the glass", "through still air", "over warm stone"];
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty"];

let lastMinKey = "";
let currentLines = [];
let canvasW = 800;
let canvasH = 800;

function numWord(n) {
  if (n < 20) return ONES[n];
  const t = floor(n / 10);
  const o = n % 10;
  return o === 0 ? TENS[t] : TENS[t] + "-" + ONES[o];
}

function generatePoem(hr, mn) {
  randomSeed(SEED + hr * 60 + mn);
  const displayHr = USE_24H ? hr : (hr % 12 === 0 ? 12 : hr % 12);
  const hStr = numWord(displayHr);
  const mStr = mn === 0 ? "o'clock" : mn < 10 ? "oh-" + numWord(mn) : numWord(mn);
  const s = SUBJECTS[floor(random(SUBJECTS.length))];
  const v = VERBS[floor(random(VERBS.length))];
  const c = CLOSERS[floor(random(CLOSERS.length))];
  return [
    "At " + hStr + " " + mStr + ",",
    s + " " + v,
    c + "."
  ];
}

function setup() {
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

  const now = new Date();
  const hr = now.getHours();
  const mn = now.getMinutes();
  const sc = now.getSeconds() + now.getMilliseconds() / 1000.0;
  const minKey = hr + ":" + mn;

  if (minKey !== lastMinKey) {
    lastMinKey = minKey;
    currentLines = generatePoem(hr, mn);
  }

  const fade = sc < 55 ? 255 : map(sc, 55, 60, 255, 40);
  const fgCol = color(fgHex);
  const acCol = color(accentA);
  fgCol.setAlpha(fade);
  acCol.setAlpha(fade);

  const leftX = PADDING + 30;
  const centerY = canvasH * 0.44;
  textAlign(LEFT, CENTER);

  textStyle(BOLD);
  textSize(34);
  fill(acCol);
  text(currentLines[0], leftX, centerY - 46);

  textStyle(NORMAL);
  textSize(30);
  fill(fgCol);
  text(currentLines[1], leftX, centerY);

  textStyle(ITALIC);
  textSize(26);
  fill(fgCol);
  text(currentLines[2], leftX, centerY + 46);

  // 60-second breath rule
  if (SHOW_SECONDS) {
    const barW = canvasW - (PADDING + 30) * 2;
    stroke(fgHex + "33");
    strokeWeight(1);
    line(leftX, centerY + 100, leftX + barW, centerY + 100);
    stroke(accentB);
    strokeWeight(2.5);
    line(leftX, centerY + 100, leftX + barW * (sc / 60.0), centerY + 100);
  }

  if (SAVE_FRAMES) {
    saveCanvas("markov-poetic-clock-" + nf(frameCount, 4), "png");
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
