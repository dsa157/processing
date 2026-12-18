/**
 * 2-16. Braille & Morse Dual-Code Strip
 * Pairs large 2x3 Braille dot cells for HH:MM:SS with Morse-code dot/dash bars
 * beneath each digit and clean verification numerals at the base.
 * Version: 2026.12.18.19.22.00
 */

const SEED = 21616; // default: 21616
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
const FONT_FAMILY = "Arial Black"; // default: "Arial Black"

const BOUNCE_K = 0.24; // default: 0.24 (spring stiffness for dot/bar transitions)
const BRAILLE_DAMPING = 0.56; // default: 0.56 (higher attenuation for Braille dots)
const MORSE_DAMPING = 0.72; // default: 0.72 (spring damping for Morse bars)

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

// Braille 2x3 dot patterns [tl, tr, ml, mr, bl, br] for 0..9 (using # + a..j)
const BRAILLE = [
  [0, 1, 1, 1, 0, 0], // 0 (j)
  [1, 0, 0, 0, 0, 0], // 1 (a)
  [1, 0, 1, 0, 0, 0], // 2 (b)
  [1, 1, 0, 0, 0, 0], // 3 (c)
  [1, 1, 0, 1, 0, 0], // 4 (d)
  [1, 0, 0, 1, 0, 0], // 5 (e)
  [1, 1, 1, 0, 0, 0], // 6 (f)
  [1, 1, 1, 1, 0, 0], // 7 (g)
  [1, 0, 1, 1, 0, 0], // 8 (h)
  [0, 1, 1, 0, 0, 0]  // 9 (i)
];

const MORSE = [
  "-----", ".----", "..---", "...--", "....-",
  ".....", "-....", "--...", "---..", "----."
];

let brailleStates = Array.from({ length: 6 }, () =>
  Array.from({ length: 6 }, () => ({ pos: 0, vel: 0 }))
);
let morseStates = Array.from({ length: 6 }, () =>
  Array.from({ length: 5 }, () => ({ w: 7, vel: 0 }))
);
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

  const now = new Date();
  const displayHr = USE_24H ? now.getHours() : (now.getHours() % 12 === 0 ? 12 : now.getHours() % 12);
  const digits = SHOW_SECONDS
    ? [
        floor(displayHr / 10), displayHr % 10,
        floor(now.getMinutes() / 10), now.getMinutes() % 10,
        floor(now.getSeconds() / 10), now.getSeconds() % 10
      ]
    : [
        floor(displayHr / 10), displayHr % 10,
        floor(now.getMinutes() / 10), now.getMinutes() % 10
      ];

  const count = digits.length;
  const totalW = canvasW - PADDING * 2;
  const colW = totalW / count;
  const cy = canvasH * 0.42;
  const dotR = min(18, colW * 0.16);

  for (let i = 0; i < count; i++) {
    const d = digits[i];
    const cx = PADDING + (i + 0.5) * colW;
    const pat = BRAILLE[d];

    // 2x3 Braille cell with bouncy spring physics
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const px = cx + (c === 0 ? -dotR * 1.2 : dotR * 1.2);
        const py = cy + (r - 1) * dotR * 2.4;
        const idx = r * 2 + c;
        const tgt = pat[idx] === 1 ? 1 : 0;
        const st = brailleStates[i][idx];
        if (tgt === 0) {
          st.pos = 0;
          st.vel = 0;
        } else {
          st.vel = (st.vel + (tgt - st.pos) * BOUNCE_K) * BRAILLE_DAMPING;
          st.pos += st.vel;
        }

        stroke(accentB);
        strokeWeight(1.5);
        fill(bgHex);
        ellipse(px, py, dotR * 1.4, dotR * 1.4);

        const s = max(0, st.pos);
        if (s > 0.04) {
          noStroke();
          fill(accentB);
          ellipse(px, py, dotR * 1.4 * s, dotR * 1.4 * s);
        }
      }
    }

    // Morse code bars below with bouncy width transitions
    const mCode = MORSE[d];
    const morseY = cy + dotR * 5.2;
    noStroke();
    rectMode(CENTER);
    for (let m = 0; m < 5; m++) {
      const py = morseY + m * 14;
      const targetW = mCode[m] === "." ? 7 : 24;
      const ms = morseStates[i][m];
      ms.vel = (ms.vel + (targetW - ms.w) * BOUNCE_K) * MORSE_DAMPING;
      ms.w += ms.vel;
      const drawW = max(5, ms.w);
      fill(accentB);
      rect(cx, py, drawW, drawW <= 8 ? 7 : 5, drawW <= 8 ? 3.5 : 2);
    }
    rectMode(CORNER);

    // Verification numeral
    fill(fgHex);
    textAlign(CENTER, TOP);
    textFont(FONT_FAMILY);
    textStyle(BOLD);
    textSize(22);
    text(d, cx, morseY + 86);
  }

  if (SAVE_FRAMES) {
    saveCanvas("braille-morse-" + nf(frameCount, 4), "png");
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
