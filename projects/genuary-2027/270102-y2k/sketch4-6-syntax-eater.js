/*
 * Sketch 4-6: Syntax Eater
 * Genuary 2027 - Day 2: Y2K Bug
 * C++ time-handling code (tm_year) renders on screen; a beetle eats
 * individual characters, cascading lines down when it eats ';' or '{' / '}'.
 * Version: 2026.12.22.06.22.06
 */

const SEED = 406; // Default: 406
const MAX_WIDTH = 800; // Default: 800
const MAX_HEIGHT = 800; // Default: 800
const PADDING = 40; // Default: 40
const INVERT_BG = false; // Default: false
const MAX_FRAMES = 900; // Default: 900
const SAVE_FRAMES = false; // Default: false
const ANIMATION_SPEED = 30; // Default: 30
let PALETTE_INDEX = 0; // Default: 0

const SRC_LINES = [
  "struct tm *t = localtime(&now);",
  "int year = t->tm_year + 1900;",
  "if (year == 1999) {",
  "  year = 2000;",
  "  printf(\"%02d\", year % 100);",
  "}",
  "char buf[4];",
  "sprintf(buf, \"%d\", year);",
  "while (year < 2000) {",
  "  tick_clock(&year);",
  "}"
];

// Palettes:
// 0: Turbo C++ Syntax (Kuler)
// 1: Phosphor IDE (Kuler)
// 2: Acid Compiler (Kuler)
// 3: Amber Terminal (Kuler)
// 4: Slate Code (Kuler)
// 5: Grayscale
// 6: Pure Black & White
const PALETTES = [
  ["#0B1020", "#00E5FF", "#FFE600", "#FF2A44", "#E2E8F0"],
  ["#070D09", "#00FF66", "#B8FF00", "#FF1E42", "#ECFDF5"],
  ["#0B0E09", "#CCFF00", "#00F0FF", "#FF0055", "#FFFFFF"],
  ["#100B06", "#FFB000", "#FFE600", "#FF2A2A", "#FFF3D6"],
  ["#10141C", "#38BDF8", "#FACC15", "#F43F5E", "#F8FAFC"],
  ["#111111", "#FFFFFF", "#CCCCCC", "#777777", "#EEEEEE"],
  ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#000000"]
];

let chars = [];
let bx, by;

function setup() {
  const w = Math.min(windowWidth, MAX_WIDTH);
  const h = Math.min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  noiseSeed(SEED);
  textFont("monospace");
  textAlign(LEFT, CENTER);
  initCode();
}

function initCode() {
  chars = [];
  const startY = PADDING + 70;
  const lineH = 54;
  for (let r = 0; r < SRC_LINES.length; r++) {
    const lineStr = SRC_LINES[r];
    for (let c = 0; c < lineStr.length; c++) {
      chars.push({
        ch: lineStr[c],
        x: PADDING + 28 + c * 20,
        y: startY + r * lineH,
        row: r,
        eaten: false,
        falling: false,
        vy: 0
      });
    }
  }
  bx = width * 0.5;
  by = height * 0.5;
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  background(INVERT_BG ? pal[4] : pal[0]);

  const a = noise(frameCount * 0.03) * TWO_PI * 2;
  bx = constrain(bx + Math.cos(a) * 5.2, PADDING + 20, width - PADDING - 20);
  by = constrain(by + Math.sin(a) * 5.2, PADDING + 20, height - PADDING - 20);

  let remaining = 0;
  noStroke();
  textSize(19);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch.eaten) continue;
    remaining++;

    if (dist(bx, by, ch.x, ch.y) < 22) {
      ch.eaten = true;
      if (ch.ch === ";" || ch.ch === "{" || ch.ch === "}") {
        for (let k = 0; k < chars.length; k++) {
          if (chars[k].row === ch.row && !chars[k].eaten) {
            chars[k].falling = true;
          }
        }
      }
      continue;
    }

    if (ch.falling) {
      ch.vy += 0.35;
      ch.y += ch.vy;
      if (ch.y > height - PADDING) {
        ch.eaten = true;
        continue;
      }
    }

    const isPunct = ch.ch === ";" || ch.ch === "{" || ch.ch === "}";
    fill(ch.falling ? pal[3] : isPunct ? pal[2] : pal[1]);
    text(ch.ch, ch.x, ch.y);
  }

  // Syntax-eating beetle
  fill(pal[3]);
  ellipse(bx, by, 26, 32);
  fill(pal[0]);
  rect(bx - 2, by - 10, 4, 20);

  if (remaining < 10) initCode();

  if (SAVE_FRAMES) {
    saveCanvas("sketch4-6_" + nf(frameCount, 4), "png");
    if (frameCount >= MAX_FRAMES) noLoop();
  }
}

function mousePressed() {
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}
