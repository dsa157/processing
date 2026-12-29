/**
 * Player Piano Roll
 * Brainstorm ID: 1-2
 * Version: 2026.12.29.16.15.00
 *
 * Vertical scroll inspired by antique mechanical player-piano rolls. A
 * Markov-chain grammar generates melodic phrases, syncopated chords, and
 * contrapuntal clusters across 16 pitch lanes, rendered as subtractive
 * perforated cutouts over a shadowed cavity with outer sprocket holes.
 */

// ---------------------------------------------------------------------------
// Global Configuration & Parameters
// ---------------------------------------------------------------------------
let SEED = 20270112; // Default: 20270112
let MAX_WIDTH = 800; // Default: 800
let MAX_HEIGHT = 800; // Default: 800
let MOBILE_WIDTH = 450; // Default: 450
let MOBILE_HEIGHT = 800; // Default: 800
let PADDING = 40; // Default: 40
let INVERT_BG = false; // Default: false

let MAX_FRAMES = 900; // Default: 900 (0 = unlimited)
let SAVE_FRAMES = false; // Default: false
let ANIMATION_SPEED = 30; // Default: 30
let RECORD_VIDEO = false; // Default: false

let SHOW_GRID = false; // Default: false
let PALETTE_INDEX = 0; // Default: 0

// Piano roll geometry & Markov parameters
let PITCH_LANES = 16; // Default: 16
let ROW_HEIGHT = 22; // Default: 22
let SCROLL_SPEED = 1.65; // Default: 1.65
let STEP_PULSE_AMP = 0.72; // Default: 0.72
let MARGIN_WIDTH = 46; // Default: 46
let SPROCKET_SIZE = 7; // Default: 7
let SPROCKET_STEP = 22; // Default: 22
let CUTOUT_WIDTH_RATIO = 0.66; // Default: 0.66
let SHADOW_OFFSET_X = 2.5; // Default: 2.5
let SHADOW_OFFSET_Y = 3.0; // Default: 3.0
let TRACKER_BAR_OFFSET = 0.72; // Default: 0.72
let PAPER_SPECK_COUNT = 650; // Default: 650
let PAPER_SPECK_ALPHA = 22; // Default: 22
let MARKOV_STATES = 4; // Default: 4 (0=rest/sparse, 1=melody, 2=chord, 3=dense)

// Color Palettes: [cardstock, cavity, shadow, accent, rule]
const PALETTES = [
  // 1. Antique Welte-Mignon (Warm Buff & Espresso Cavity)
  ["#ECE2C6", "#231C16", "#0D0A08", "#A84A2D", "#CFC2A1"],
  // 2. Brass Automaton (Ivory & Prussian Slate)
  ["#E9ECE8", "#16242E", "#0A1117", "#C27D2C", "#C3CCC6"],
  // 3. Aged Sepia Scroll (Ochre & Burnt Umber)
  ["#E5D1B3", "#2A1B12", "#140B07", "#6B4E3D", "#C8B18E"],
  // 4. Botanical Parlour (Mint Paper & Deep Moss)
  ["#E3EAE1", "#1B2A22", "#0D1611", "#8C4A3E", "#C1CCC0"],
  // 5. Nocturne Organ (Charcoal Card & Amber Cavity)
  ["#242426", "#E8DEC4", "#121213", "#C85A3B", "#3B3B40"],
  // 6. Grayscale
  ["#E2E2E2", "#1C1C1C", "#050505", "#6E6E6E", "#BDBDBD"],
  // 7. Pure Black & White
  ["#FFFFFF", "#000000", "#000000", "#000000", "#000000"]
];

// Markov transition matrix (from state -> probabilities for states 0..3)
const TRANSITION_MATRIX = [
  [0.35, 0.45, 0.15, 0.05], // From sparse/rest
  [0.12, 0.56, 0.24, 0.08], // From melodic phrase
  [0.10, 0.30, 0.40, 0.20], // From syncopated chord
  [0.18, 0.22, 0.28, 0.32]  // From dense contrapuntal
];

// Internal state
let rollRows = [];
let totalRows = 0;
let markovState = 1;
let melodyLane = 7;
let scrollY = 0;
let pulsePhase = 0;
let rollX = 0;
let rollY = 0;
let rollW = 0;
let rollH = 0;
let paperSpecks = [];
let rowCounter = 0;

// ---------------------------------------------------------------------------
// Helpers & Responsive Sizing
// ---------------------------------------------------------------------------
function computeCanvasSize() {
  if (localStorage.getItem("cc_mobile_view") === "true") {
    return { w: MOBILE_WIDTH, h: MOBILE_HEIGHT };
  }
  return { w: Math.min(windowWidth, MAX_WIDTH), h: Math.min(windowHeight, MAX_HEIGHT) };
}

function getActiveColors() {
  let pal = PALETTES[PALETTE_INDEX];
  let paperHex = INVERT_BG ? pal[1] : pal[0];
  let cavityHex = INVERT_BG ? pal[0] : pal[1];
  let shadowHex = INVERT_BG ? pal[4] : pal[2];
  let accentHex = pal[3];
  let ruleHex = INVERT_BG ? pal[2] : pal[4];
  return { paperHex, cavityHex, shadowHex, accentHex, ruleHex };
}

function nextMarkovState(current) {
  let probs = TRANSITION_MATRIX[current % MARKOV_STATES];
  let r = random();
  let acc = 0;
  for (let i = 0; i < probs.length; i++) {
    acc += probs[i];
    if (r <= acc) return i;
  }
  return 1;
}

function generateRowData(rowIdx) {
  markovState = nextMarkovState(markovState);
  let events = [];

  if (markovState === 0) {
    // Sparse breath with occasional single sustained note
    if (random() < 0.35) {
      melodyLane = constrain(melodyLane + floor(random(-2, 3)), 0, PITCH_LANES - 1);
      events.push({ lane: melodyLane, lenRows: floor(random(2, 5)) });
    }
  } else if (markovState === 1) {
    // Flowing stepwise melodic line
    let step = random() < 0.25 ? floor(random(-3, 4)) : floor(random(-1, 2));
    melodyLane = constrain(melodyLane + step, 0, PITCH_LANES - 1);
    events.push({ lane: melodyLane, lenRows: floor(random(1, 4)) });
    if (random() < 0.3) {
      let bassLane = floor(random(0, 4));
      events.push({ lane: bassLane, lenRows: floor(random(2, 5)) });
    }
  } else if (markovState === 2) {
    // Syncopated chord triad
    let root = floor(random(0, PITCH_LANES - 7));
    let intervals = random() < 0.5 ? [0, 3, 7] : [0, 4, 7];
    let chordLen = floor(random(2, 4));
    for (let k = 0; k < intervals.length; k++) {
      let ln = root + intervals[k];
      if (ln < PITCH_LANES) {
        events.push({ lane: ln, lenRows: chordLen });
      }
    }
  } else {
    // Dense contrapuntal cluster
    let count = floor(random(3, 6));
    let used = {};
    for (let c = 0; c < count; c++) {
      let ln = floor(random(0, PITCH_LANES));
      if (!used[ln]) {
        used[ln] = true;
        events.push({ lane: ln, lenRows: floor(random(1, 3)) });
      }
    }
  }

  return {
    id: rowIdx,
    state: markovState,
    events: events,
    isMeasure: rowIdx % 8 === 0
  };
}

function buildPaperSpecks() {
  paperSpecks = [];
  for (let i = 0; i < PAPER_SPECK_COUNT; i++) {
    paperSpecks.push({
      x: random(rollW),
      y: random(rollH),
      s: random(0.8, 2.2),
      a: random(PAPER_SPECK_ALPHA * 0.4, PAPER_SPECK_ALPHA)
    });
  }
}

function initSketch() {
  randomSeed(SEED);
  noiseSeed(SEED);

  rollX = PADDING;
  rollY = PADDING;
  rollW = max(240, width - PADDING * 2);
  rollH = max(240, height - PADDING * 2);

  totalRows = ceil(rollH / ROW_HEIGHT) + 12;
  rollRows = [];
  rowCounter = 0;
  markovState = 1;
  melodyLane = floor(PITCH_LANES * 0.5);
  scrollY = 0;
  pulsePhase = 0;

  for (let i = 0; i < totalRows; i++) {
    rollRows.push(generateRowData(rowCounter++));
  }

  buildPaperSpecks();
}

function onPaletteChange() {
  buildPaperSpecks();
}

// ---------------------------------------------------------------------------
// p5.js Lifecycle
// ---------------------------------------------------------------------------
function setup() {
  let sz = computeCanvasSize();
  createCanvas(sz.w, sz.h);
  pixelDensity(1);
  frameRate(ANIMATION_SPEED);

  window.__CC_MAX_FRAMES = MAX_FRAMES;
  window.__CC_RECORD_VIDEO = RECORD_VIDEO;

  if (!window.__CC_MOBILE_LISTENER) {
    window.__CC_MOBILE_LISTENER = true;
    window.addEventListener("mobileviewchange", () => {
      const nsz = computeCanvasSize();
      resizeCanvas(nsz.w, nsz.h);
      initSketch();
    });
  }

  initSketch();
}

function windowResized() {
  const sz = computeCanvasSize();
  resizeCanvas(sz.w, sz.h);
  initSketch();
}

function draw() {
  let cols = getActiveColors();
  let isBW = PALETTE_INDEX === PALETTES.length - 1;

  // Background represents the dark interior cavity behind the roll
  background(cols.cavityHex);

  // Subtle mechanical staccato step modulation
  pulsePhase += 0.28;
  let steppedAdvance = SCROLL_SPEED + sin(pulsePhase) * STEP_PULSE_AMP;
  scrollY += max(0.35, steppedAdvance);

  while (scrollY >= ROW_HEIGHT) {
    scrollY -= ROW_HEIGHT;
    rollRows.shift();
    rollRows.push(generateRowData(rowCounter++));
  }

  // Outer roll framing shadow
  push();
  noStroke();
  fill(cols.shadowHex);
  rect(rollX + 6, rollY + 6, rollW, rollH);
  pop();

  // Clip drawing to the piano roll paper sheet
  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(rollX, rollY, rollW, rollH);
  drawingContext.clip();

  // Cardstock surface
  noStroke();
  fill(cols.paperHex);
  rect(rollX, rollY, rollW, rollH);

  // Paper fiber specks
  if (!isBW) {
    let spCol = color(cols.ruleHex);
    let sr = red(spCol);
    let sg = green(spCol);
    let sb = blue(spCol);
    for (let i = 0; i < paperSpecks.length; i++) {
      let sp = paperSpecks[i];
      let sy = (sp.y + scrollY + rowCounter * 0.15) % rollH;
      fill(sr, sg, sb, sp.a);
      rect(rollX + sp.x, rollY + sy, sp.s, sp.s * 0.8);
    }
  }

  // Compute lane grid geometry
  let innerX = rollX + MARGIN_WIDTH;
  let innerW = rollW - MARGIN_WIDTH * 2;
  let laneW = innerW / PITCH_LANES;
  let cutW = laneW * CUTOUT_WIDTH_RATIO;

  // Optional hidden pitch lane grid
  if (SHOW_GRID) {
    stroke(cols.ruleHex);
    strokeWeight(0.8);
    for (let l = 0; l <= PITCH_LANES; l++) {
      let lx = innerX + l * laneW;
      line(lx, rollY, lx, rollY + rollH);
    }
  }

  // Outer margin divider lines
  stroke(cols.ruleHex);
  strokeWeight(1);
  line(innerX, rollY, innerX, rollY + rollH);
  line(innerX + innerW, rollY, innerX + innerW, rollY + rollH);

  // Tracker bar vertical position for active note highlight
  let trackerY = rollY + rollH * TRACKER_BAR_OFFSET;

  // Draw scrolling rows top-to-bottom
  for (let i = 0; i < rollRows.length; i++) {
    let row = rollRows[i];
    let ry = rollY + (i - 5) * ROW_HEIGHT + scrollY;

    // Subtle horizontal measure line
    if (row.isMeasure) {
      stroke(cols.ruleHex);
      strokeWeight(0.9);
      line(innerX, ry, innerX + innerW, ry);
    }

    // Left & right sprocket alignment holes
    let spY = ry + ROW_HEIGHT * 0.5;
    noStroke();
    fill(cols.cavityHex);
    ellipse(rollX + MARGIN_WIDTH * 0.5, spY, SPROCKET_SIZE, SPROCKET_SIZE);
    ellipse(rollX + rollW - MARGIN_WIDTH * 0.5, spY, SPROCKET_SIZE, SPROCKET_SIZE);

    // Draw note perforation cutouts
    for (let e = 0; e < row.events.length; e++) {
      let ev = row.events[e];
      let cx = innerX + ev.lane * laneW + (laneW - cutW) * 0.5;
      let ch = ev.lenRows * ROW_HEIGHT - 6;
      let cy = ry + 3;
      let rad = cutW * 0.48;

      let isActive = cy <= trackerY && cy + ch >= trackerY;

      // Inner dark cavity perforation
      noStroke();
      fill(isActive ? cols.accentHex : cols.cavityHex);
      rect(cx, cy, cutW, ch, rad);

      // Subtle inner cutout rim shadow (top-left bevel)
      if (!isBW) {
        noFill();
        stroke(cols.shadowHex);
        strokeWeight(1.4);
        arc(cx + rad, cy + rad, rad * 2 - 1, rad * 2 - 1, PI, TWO_PI);
        line(cx + 0.7, cy + rad, cx + 0.7, cy + ch - rad);
      }
    }
  }

  // Brass tracker bar overlay across the active reading line
  stroke(cols.accentHex);
  strokeWeight(1.5);
  line(rollX, trackerY, rollX + rollW, trackerY);
  noStroke();
  fill(cols.accentHex);
  triangle(rollX, trackerY - 5, rollX, trackerY + 5, rollX + 8, trackerY);
  triangle(rollX + rollW, trackerY - 5, rollX + rollW, trackerY + 5, rollX + rollW - 8, trackerY);

  drawingContext.restore();
  pop();

  // Crisp paper roll border
  noFill();
  stroke(cols.ruleHex);
  strokeWeight(1.2);
  rect(rollX, rollY, rollW, rollH);

  // Caption
  noStroke();
  fill(cols.paperHex);
  textFont("monospace");
  textSize(10);
  textAlign(LEFT, BOTTOM);
  text("PLAYER PIANO ROLL // 1-2", rollX, rollY - 10);
  textAlign(RIGHT, BOTTOM);
  text("ROW " + nf(rowCounter, 5), rollX + rollW, rollY - 10);

  if (SAVE_FRAMES) {
    saveCanvas("frames/" + nf(frameCount, 4), "png");
    if (MAX_FRAMES > 0 && frameCount >= MAX_FRAMES) {
      noLoop();
    }
  }
}

function mousePressed(event) {
  if (event && event.target && event.target.tagName !== "CANVAS") return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  PALETTE_INDEX = (PALETTE_INDEX + 1) % PALETTES.length;
  if (typeof onPaletteChange === "function") onPaletteChange();
}
