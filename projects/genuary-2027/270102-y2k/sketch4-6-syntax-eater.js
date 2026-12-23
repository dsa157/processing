/*
 * Sketch 4-6: Syntax Eater
 * Genuary 2027 - Day 2: Y2K Bug
 * C++ time-handling code (tm_year) renders on screen; a beetle eats
 * individual characters, cascading lines down when it eats ';' or '{' / '}'.
 * Version: 2026.12.23.16.06.00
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
let currentFontSize = 19;

function setup() {
  const isMobile = localStorage.getItem("cc_mobile_view") === "true";
  const w = isMobile ? 480 : Math.min(windowWidth, MAX_WIDTH);
  const h = isMobile ? 800 : Math.min(windowHeight, MAX_HEIGHT);
  createCanvas(w, h);
  frameRate(ANIMATION_SPEED);
  randomSeed(SEED);
  noiseSeed(SEED);
  textFont("monospace");
  textAlign(LEFT, CENTER);
  initCode();
  window.addEventListener("mobileviewchange", () => {
    initCode();
  });
}

function initCode() {
  chars = [];
  const innerW = width - PADDING * 2;
  const innerH = height - PADDING * 2;
  const maxCols = Math.max(...SRC_LINES.map((l) => l.length));
  const charStep = Math.min(20, innerW / maxCols);
  currentFontSize = Math.max(10, Math.min(19, charStep * 0.98));
  const lineH = Math.min(54, innerH / SRC_LINES.length);
  const blockW = maxCols * charStep;
  const blockH = (SRC_LINES.length - 1) * lineH;
  const startX = (width - blockW) * 0.5;
  const startY = (height - blockH) * 0.5;

  for (let r = 0; r < SRC_LINES.length; r++) {
    const lineStr = SRC_LINES[r];
    for (let c = 0; c < lineStr.length; c++) {
      chars.push({
        ch: lineStr[c],
        x: startX + c * charStep,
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

function findNearestLiveChar(x, y) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch.eaten || ch.falling || ch.ch === " ") continue;
    const d = dist(x, y, ch.x, ch.y);
    if (d < bestD) {
      bestD = d;
      best = ch;
    }
  }
  return best;
}

function draw() {
  const pal = PALETTES[PALETTE_INDEX];
  background(INVERT_BG ? pal[4] : pal[0]);

  const target = findNearestLiveChar(bx, by);
  const baseAng = target
    ? Math.atan2(target.y - by, target.x - bx)
    : noise(frameCount * 0.03) * TWO_PI * 2;
  const wobble = (noise(frameCount * 0.08) - 0.5) * 0.55;
  bx = constrain(bx + Math.cos(baseAng + wobble) * 5.2, PADDING + 16, width - PADDING - 16);
  by = constrain(by + Math.sin(baseAng + wobble) * 5.2, PADDING + 16, height - PADDING - 16);

  let remaining = 0;
  noStroke();
  textSize(currentFontSize);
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

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
}
